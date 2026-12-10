/* Plus Plus: runs one C++ program in a background worker, so a loop that never ends
   can't freeze the page. Uses JSCPP (assets/vendor/jscpp.js), a C/C++ interpreter
   written in JavaScript. The page sends { id, code, input } and gets back
   { id, out, chunks, exit, error }: out is everything the program printed, chunks interleaves it
   with the input cin read (["o", text] or ["i", text]), and error = { line, title, detail, raw }.

   JSCPP has no std::string, so before running, prepare() rewrites the C++ a beginner writes
   into what JSCPP understands, without moving any line (error line numbers stay right):
     std::cout             -> cout
     string name = "Ana";  -> char name[256] = "Ana";
     name = "Bo";          -> strcpy(name, "Bo");
     name.length()         -> strlen(name)
     a == "Bo"             -> strcmp(a, "Bo") == 0
     getline(cin, name)    -> cin.getline(name, 256)
   It also reports what a compiler would refuse but JSCPP lets through: changing a const. */
'use strict';
importScripts('vendor/jscpp.js');

const TIME_LIMIT = 5000;     // ms, checked inside the interpreter
const OUTPUT_LIMIT = 100000; // characters
const STR_SIZE = 256;        // room in each string variable

/* ---------- masks: blank out comments and literals, keeping every newline and the length ---------- */
function mask(src) {
  return src.replace(/\/\*[\s\S]*?(?:\*\/|$)|\/\/[^\n]*|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g,
    m => m.replace(/[^\n]/g, ' '));
}
// Like mask, but keeps the quote marks of string literals, so "..." still shows where a literal is.
function maskKeepQuotes(src) {
  return src.replace(/\/\*[\s\S]*?(?:\*\/|$)|\/\/[^\n]*|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g,
    m => m[0] === '"' ? '"' + m.slice(1, -1).replace(/[^\n]/g, ' ') + '"' : m.replace(/[^\n]/g, ' '));
}
const lineOf = (src, pos) => src.slice(0, pos).split('\n').length;
class Refusal extends Error {
  constructor(line, title, detail) { super(title); this.info = { line, title, detail, raw: '' }; }
}

/* ---------- #define, done here because JSCPP's own version swallows the next line ---------- */
function splitArgs(s) {
  const args = []; let depth = 0, cur = '', q = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) { cur += ch; if (ch === '\\') { cur += s[++i] || ''; } else if (ch === q) q = ''; continue; }
    if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; }
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) { args.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim() || args.length) args.push(cur.trim());
  return args;
}
function expand(src, macros, depth = 0) {
  if (!macros.size || depth > 8) return src;
  const m = mask(src);
  let out = '', last = 0, changed = false;
  const re = /[A-Za-z_]\w*/g;
  let t;
  while ((t = re.exec(m))) {
    const def = macros.get(t[0]);
    if (!def) continue;
    let end = re.lastIndex, body = def.body;
    if (def.params) {
      let j = end;
      while (j < src.length && /[ \t]/.test(src[j])) j++;
      if (src[j] !== '(') continue;
      let d = 0, k = j;
      for (; k < src.length; k++) { if (m[k] === '(') d++; else if (m[k] === ')' && --d === 0) break; }
      if (k >= src.length) continue;
      const args = splitArgs(src.slice(j + 1, k));
      body = body.replace(/[A-Za-z_]\w*/g, w => { const p = def.params.indexOf(w); return p >= 0 ? (args[p] ?? '') : w; });
      end = k + 1;
      re.lastIndex = end;
    }
    out += src.slice(last, t.index) + body;
    last = end; changed = true;
  }
  out += src.slice(last);
  return changed ? expand(out, macros, depth + 1) : out;
}
function stripComments(s) {
  return s.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\/\*[\s\S]*?\*\/|\/\/.*$/g, x => (x[0] === '/' ? ' ' : x));
}
function defines(src) {
  const m = mask(src);
  const lines = src.split('\n'), mlines = m.split('\n');
  const macros = new Map();
  for (let i = 0; i < lines.length; i++) {
    const d = mlines[i].match(/^\s*#\s*(define|undef)\s+([A-Za-z_]\w*)(\([^)]*\))?/);
    if (!d) continue;
    if (d[1] === 'undef') { macros.delete(d[2]); lines[i] = ''; continue; }
    let rest = lines[i].slice(d[0].length), mrest = mlines[i].slice(d[0].length), n = i;
    while (/\\\s*$/.test(mrest) && n + 1 < lines.length) {
      rest = rest.replace(/\\\s*$/, ' ') + lines[n + 1]; mrest = mrest.replace(/\\\s*$/, ' ') + mlines[n + 1];
      lines[++n] = '';
    }
    const body = stripComments(rest).trim();
    const params = d[3] ? d[3].slice(1, -1).split(',').map(s => s.trim()).filter(Boolean) : null;
    macros.set(d[2], { params, body });
    lines[i] = '';
  }
  return expand(lines.join('\n'), macros);
}

/* ---------- C++ the interpreter doesn't know, rewritten in place ---------- */
// Apply [start, end, text] edits from the back so earlier positions stay valid.
function applyEdits(src, edits) {
  edits.sort((a, b) => b[0] - a[0]);
  for (const [s, e, t] of edits) src = src.slice(0, s) + t + src.slice(e);
  return src;
}
// End of an expression that starts at i: the first , ; or ) at bracket depth 0.
function exprEnd(m, i) {
  let d = 0;
  for (; i < m.length; i++) {
    const ch = m[i];
    if (ch === '(' || ch === '[' || ch === '{') d++;
    else if (ch === ')' || ch === ']' || ch === '}') { if (d === 0) return i; d--; }
    else if ((ch === ',' || ch === ';') && d === 0) return i;
  }
  return i;
}
function cppToJscpp(src) {
  // std:: and bits/stdc++.h
  let m = mask(src);
  const edits = [];
  for (const x of m.matchAll(/\bstd\s*::\s*/g)) edits.push([x.index, x.index + x[0].length, '']);
  const bits = /^[ \t]*#[ \t]*include[ \t]*<bits\/stdc\+\+\.h>/m.exec(src);
  if (bits) edits.push([bits.index, bits.index + bits[0].length, '#include <iostream>']);
  src = applyEdits(src, edits);
  if (bits) src += '\n#include <iomanip>\n#include <cmath>\n#include <cstring>\n';

  // string declarations -> char arrays
  m = mask(src);
  const strVars = new Set();
  const decl = [];
  for (const x of m.matchAll(/\bstring\b/g)) {
    if (/^[ \t]*#/.test(m.slice(m.lastIndexOf('\n', x.index) + 1))) continue; // #include <string>
    let i = x.index + x[0].length;
    const after = m.slice(i);
    // "string name(" is a function that returns a string
    if (/^\s+[A-Za-z_]\w*\s*\(/.test(after)) {
      throw new Refusal(lineOf(src, x.index), 'Functions that return a string aren\'t supported here',
        'The in-browser runner keeps each `string` in a fixed-size character array, and a function can\'t hand one back. Print the text inside the function instead, or return an `int`.');
    }
    if (!/^\s+[A-Za-z_&]/.test(after)) {
      throw new Refusal(lineOf(src, x.index), 'This use of string isn\'t supported here',
        'The in-browser runner supports `string` variables (declare, assign, print, `cin`, `getline`, `.length()`, `==`), but not `string` as a type in other places.');
    }
    decl.push([x.index, x.index + 6, 'char']);
    // walk the declarators: name [= value] {, name [= value]}
    for (;;) {
      const id = /^\s*&?\s*([A-Za-z_]\w*)/.exec(m.slice(i));
      if (!id) break;
      const amp = id[0].indexOf('&');
      if (amp >= 0) decl.push([i + amp, i + amp + 1, ' ']);
      i += id[0].length;
      strVars.add(id[1]);
      decl.push([i, i, `[${STR_SIZE}]`]);
      i = exprEnd(m, i);
      if (m[i] !== ',') break;
      // a comma in a parameter list starts another parameter, with its own type
      if (/^,\s*[A-Za-z_]\w*\s+[A-Za-z_&*]/.test(m.slice(i))) break;
      i++;
    }
  }
  src = applyEdits(src, decl);
  if (!strVars.size) return src;

  // uses of string variables
  m = maskKeepQuotes(src);
  const names = [...strVars].join('|');
  const use = [];
  const operand = `("[^"\\n]*"|[A-Za-z_]\\w*)`;
  for (const x of m.matchAll(new RegExp(`\\b(${names})\\s*\\.\\s*(length|size)\\s*\\(\\s*\\)`, 'g')))
    use.push([x.index, x.index + x[0].length, `strlen(${x[1]})`]);
  for (const x of m.matchAll(/\bgetline\s*\(\s*cin\s*,\s*([A-Za-z_]\w*)\s*\)/g))
    use.push([x.index, x.index + x[0].length, `cin.getline(${x[1]}, ${STR_SIZE})`]);
  // name = value;   (only as a whole statement, not inside a declaration)
  for (const x of m.matchAll(new RegExp(`(^|[;{}]|\\)[ \\t]*)(\\s*)\\b(${names})\\s*=(?!=)`, 'gm'))) {
    const start = x.index + x[1].length + x[2].length;
    const end = exprEnd(m, x.index + x[0].length);
    if (m[end] !== ';') continue;
    use.push([start, end, `strcpy(${x[3]}, ${src.slice(x.index + x[0].length, end).trim()})`]);
  }
  // a == b, a != b, where either side is a string variable
  const cmp = new RegExp(`${operand}\\s*(==|!=)\\s*${operand}`, 'g');
  for (const x of m.matchAll(cmp)) {
    if (!strVars.has(x[1]) && !strVars.has(x[3])) continue;
    const a = src.slice(x.index, x.index + x[1].length);
    const bStart = x.index + x[0].length - x[3].length;
    const b = src.slice(bStart, x.index + x[0].length);
    use.push([x.index, x.index + x[0].length, `strcmp(${a}, ${b}) ${x[2]} 0`]);
  }
  // + with a string isn't something a char array can do
  const plus = new RegExp(`\\b(${names})\\s*\\+(?![+])|[^+]\\+=?\\s*(${names})\\b`);
  const p = plus.exec(m);
  if (p) {
    throw new Refusal(lineOf(src, p.index + 1), 'Joining strings with + isn\'t supported here',
      'The in-browser runner keeps each `string` in a character array, which can\'t be joined with `+` or `+=`. Print the parts one after another instead: `cout << first << " " << last;`');
  }
  src = applyEdits(src, use);
  if (!/^[ \t]*#[ \t]*include[ \t]*<(cstring|string\.h)>/m.test(src)) src += '\n#include <cstring>\n';
  return src;
}

/* ---------- what a compiler refuses but the interpreter allows ---------- */
function checkConst(src) {
  const m = mask(src);
  for (const x of m.matchAll(/\bconst\s+(?:unsigned\s+|signed\s+|long\s+|short\s+)*(?:int|float|double|char|bool|long|short|auto|string)\s+([A-Za-z_]\w*)\s*(=|;|,|\[)/g)) {
    const name = x[1], line = lineOf(src, x.index);
    if (x[2] === ';' || x[2] === ',') {
      throw new Refusal(line, `The constant ${name} has no value`,
        `A \`const\` must get its value on the line that declares it, because it can never be changed later. Write it as \`const int ${name} = ...;\``);
    }
    const rest = m.slice(x.index + x[0].length);
    const w = new RegExp(`(?:\\b${name}\\s*(?:[-+*/%]?=(?!=)|\\+\\+|--))|(?:(?:\\+\\+|--)\\s*${name}\\b)|(?:>>\\s*${name}\\b)`).exec(rest);
    if (w) {
      throw new Refusal(lineOf(src, x.index + x[0].length + w.index), `${name} is a constant, so it can't change`,
        `\`${name}\` was declared with \`const\` on line ${line}. A real compiler stops here with "assignment of read-only variable '${name}'". Remove the line that changes it, or drop the \`const\`.`);
    }
  }
}

// JSCPP prints \a as a plain "a"; on a real terminal it rings a bell and prints nothing.
function dropBell(src) {
  return src.replace(/\/\*[\s\S]*?(?:\*\/|$)|\/\/[^\n]*|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g,
    m => m[0] === '/' ? m : m.replace(/\\(.)/g, (e, ch) => (ch === 'a' ? '' : e)));
}
function prepare(code) {
  let src = dropBell(code.replace(/\r\n?/g, '\n'));
  if (!src.endsWith('\n')) src += '\n';
  src = defines(src);
  const hasMain = /\bmain\s*\(/.test(mask(src));
  if (!hasMain) return { src, hasMain };
  checkConst(src);
  return { src: cppToJscpp(src), hasMain };
}

/* ---------- turning interpreter errors into plain advice ---------- */
const ADVICE = [
  [/method main with parameters \(\) is already defined/, 'main() is written more than once',
    'A C++ program can have only one main function. Comment out or delete the extra one (wrap the old version in /* and */).'],
  [/o\(>>\) is not defined in ostream/, 'cout uses <<, not >>',
    'Output flows **into** `cout`, so the arrows point at it: `cout << "text";`. The `>>` arrows belong to `cin`.'],
  [/o\(<<\) is not defined in istream/, 'cin uses >>, not <<',
    'Input flows **out of** `cin` into your variable: `cin >> age;`.'],
  [/is already defined|redefinition|already declared/i, 'Something is defined twice',
    'The same name is declared twice in one place. Rename it or remove one of them.'],
  [/overflow of NaN|uninitialized value/i, 'A variable is used before it has a value',
    'A new variable holds garbage until you give it a value. Start it off, for example int sum = 0;'],
  [/you must return a value/, 'A function ends without return',
    'This function promises a value (it isn\'t void), so every path through it must end with return.'],
  [/Memory overflow|Not enough memory/i, 'Memory error',
    'Often this is a loop that never ends, or a string longer than 255 characters.'],
  [/Time limit exceeded/, 'Stopped after 5 seconds',
    'The program was still running after 5 seconds. Look for a loop whose condition never becomes false.'],
  [/cannot find library: (\S+)/, 'This header isn\'t available here',
    'The in-browser runner has iostream, iomanip, string, cmath, cstring, cstdlib, cctype and ctime.'],
  [/target string buffer is/, 'Too much text for one string',
    'Each `string` here holds up to 255 characters.'],
  [/overflow of/, 'A number is too big for its type',
    'The value doesn\'t fit in this type. An int holds about ±2 billion; use a smaller number or a wider type such as long long.'],
  [/divided by zero|division by zero/i, 'Division by zero', 'Dividing a whole number by 0 crashes a C++ program. Check the divisor first.'],
  [/variable (\w+) does not exist|(\w+) is not defined|cannot find function|not defined/i, 'A name isn\'t declared',
    'Check the spelling (C++ is case sensitive), and that the variable is declared before the line that uses it.'],
  [/Parsing Failure/i, 'Syntax error',
    'This line doesn\'t follow C++\'s grammar. Look for a missing ; at the end of this line or the one before, an unmatched ( or {, or a doubled symbol such as ,,'],
];
function explain(err, ranOut) {
  const raw = String(err && err.message || err);
  let line = 0;
  const lc = raw.match(/^(\d+):(\d+)\s/) || raw.match(/line (\d+) \(column (\d+)\)/);
  if (lc) line = +lc[1];
  let title = 'Error', detail = '', matched = null;
  for (const [re, t, d] of ADVICE) if (re.test(raw)) { title = t; detail = d; matched = re; break; }
  if (ranOut && /NaN|uninitialized|Time limit|mismatch/.test(raw)) {
    title = 'The program ran out of input';
    detail = '`cin` wanted another value, but the Input box had nothing left. Type every value the program reads into the Input box, separated by spaces or new lines, then run it again.';
  }
  const short = raw.replace(/^ERROR: (Parsing|Preprocessing) Failure:\n?/, '').split('\n')[0].replace(/^\d+:\d+\s*/, '');
  // The interpreter's own words only help when they name something, such as a missing variable.
  const keepRaw = !matched || /not defined|cannot find|does not exist/.test(raw);
  return { line, title, detail, raw: keepRaw && !/Parsing Failure|Preprocessing Failure/.test(raw) ? short.replace(/^variable (\w+) does not exist$/, '$1 is not declared') : '' };
}

self.onmessage = e => {
  const { id, code, input } = e.data;
  let out = '', ranOut = false, bad = null;
  const chunks = [];
  const push = (k, t) => { const last = chunks[chunks.length - 1]; if (last && last[0] === k) last[1] += t; else chunks.push([k, t]); };
  const t0 = performance.now();
  const stdio = {
    onEOF() { ranOut = true; },
    onBad(word, type) { if (!bad) bad = { word, type }; },
    echo(s) { push('i', s); },
    write(s) {
      s = s.replace(/\x07/g, ''); // \a rings a bell on a real terminal and shows nothing
      out += s;
      push('o', s);
      if (out.length > OUTPUT_LIMIT) throw new Error('Output limit: the program printed more than 100,000 characters.');
    },
  };
  try {
    const { src, hasMain } = prepare(code);
    if (!hasMain) {
      self.postMessage({ id, out: '', ms: 0, error: { line: 0, title: 'There is no main() to run', detail: 'Every C++ program starts at int main(). Everything in this file is commented out, or main is missing.', raw: '' } });
      return;
    }
    const exit = self.JSCPP.run(src, String(input || '').replace(/\r\n?/g, '\n') + '\n', { stdio, maxTimeout: TIME_LIMIT });
    self.postMessage({ id, out, chunks, ranOut, bad, exit: typeof exit === 'number' ? exit : 0, ms: performance.now() - t0 });
  } catch (err) {
    const raw = String(err && err.message || err);
    const error = err instanceof Refusal ? err.info
      : /^Output limit/.test(raw)
        ? { line: 0, title: 'Too much output', detail: 'The program printed more than 100,000 characters and was stopped. Is a loop running forever?', raw: '' }
        : explain(err, ranOut);
    self.postMessage({ id, out, chunks, ranOut, bad, ms: performance.now() - t0, error });
  }
};
self.postMessage({ ready: true });
