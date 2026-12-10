/* Plus Plus: router, lesson pages, live code cells, quizzes and progress.
   C++ runs in the browser: JSCPP interprets each program inside a background worker (runner.js). */
(() => {
'use strict';

const SITE = {
  name: 'Plus Plus',
  v: 2,
};

/* ---------- helpers ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const md = s => String(s).split(/(`[^`]+`)/).map(p =>
  p.length > 1 && p[0] === '`' && p.endsWith('`')
    ? `<code>${esc(p.slice(1, -1))}</code>`
    : esc(p).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
).join('');
const slugify = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const PRACTICE = /try-it-out|practice|exercise|quiz/i;

/* ---------- saved progress ---------- */
const KEY = 'plusplus-v1';
const S = (() => {
  const base = { done: {}, quiz: {}, task: {}, theme: 'auto', pg: '', pgIn: '' };
  try { return Object.assign(base, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { return base; }
})();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode */ } };

/* ---------- lessons = written content + code from build.py ---------- */
const CODE = window.CODE || { topics: {}, built: '' };
const L = (window.LESSONS || []).map(l => ({ ...l }));
for (const [n, t] of Object.entries(CODE.topics)) {
  if (!L.some(l => l.n === n)) {
    L.push({ n, slug: slugify(t.title), title: t.title, group: 'More topics', short: 'Your code for this topic.', lede: 'There are no written notes for this topic yet, but all of your code is here to read and run.', sections: [], terms: [], quiz: [], tasks: [], inputs: {}, fileNotes: {} });
  }
}
L.sort((a, b) => a.n.localeCompare(b.n));
L.forEach((l, i) => {
  const t = CODE.topics[l.n] || {};
  Object.assign(l, { i, files: t.files || [], folder: t.folder || '' });
  l.terms = l.terms || []; l.quiz = l.quiz || []; l.tasks = l.tasks || []; l.sections = l.sections || []; l.inputs = l.inputs || {}; l.fileNotes = l.fileNotes || {};
});
const bySlug = Object.fromEntries(L.map(l => [l.slug, l]));
const GROUPS = [...new Set(L.map(l => l.group))];
const quizRight = l => l.quiz.filter((q, i) => S.quiz[`${l.slug}.${i}`] === q.a).length;
const tasksDone = l => l.tasks.filter((t, i) => S.task[`${l.slug}.${i}`]).length;
const nextLesson = () => L.find(l => !S.done[l.slug]) || L[L.length - 1];

/* ---------- C++ syntax highlighting ---------- */
const KW = new Set('auto break case char const continue default do double else enum extern float for goto if inline int long register return short signed sizeof static struct switch typedef union unsigned void volatile while bool true false NULL nullptr class namespace using public private protected new delete this template typename try catch throw virtual friend operator string'.split(' '));
const BI = new Set('main printf scanf getline setprecision setw setfill strlen strcpy strcat strcmp sqrt pow abs fabs ceil floor round rand srand time toupper tolower isdigit isalpha isupper islower exit'.split(' '));
const STD = new Set('cout cin endl fixed std'.split(' '));
const TOK = /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$(?![\s\S])))|(^[ \t]*#[ \t]*include[ \t]*<[^>\n]*>?|^[ \t]*#[ \t]*\w+)|("(?:[^"\\\n]|\\.)*(?:"|$)|'(?:[^'\\\n]|\\.)*(?:'|$))|(\b0[xX][\da-fA-F]+[uUlL]*\b|(?:\b\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?[fFuUlL]*\b)|([A-Za-z_]\w*)/gm;
const strHL = s => s.split(/(\\.)/)
  .map((p, i) => i % 2 ? `<span class="t-e">${esc(p)}</span>` : esc(p)).join('');
function hl(src) {
  let out = '', last = 0, m;
  TOK.lastIndex = 0;
  while ((m = TOK.exec(src))) {
    if (!m[0]) { TOK.lastIndex++; continue; }
    out += esc(src.slice(last, m.index));
    if (m[1]) out += `<span class="t-c">${esc(m[1])}</span>`;
    else if (m[2]) out += `<span class="t-p">${esc(m[2])}</span>`;
    else if (m[3]) out += `<span class="t-s">${strHL(m[3])}</span>`;
    else if (m[4]) out += `<span class="t-n">${esc(m[4])}</span>`;
    else {
      const w = m[5];
      out += KW.has(w) ? `<span class="t-k">${w}</span>` : STD.has(w) ? `<span class="t-b">${w}</span>` : (BI.has(w) && /^\s*\(/.test(src.slice(TOK.lastIndex, TOK.lastIndex + 4))) ? `<span class="t-b">${w}</span>` : w;
    }
    last = TOK.lastIndex;
  }
  return out + esc(src.slice(last));
}

/* ---------- the C++ runner (a background worker, see runner.js) ---------- */
const READS = /\bcin\b|\b(scanf|getchar|getline)\s*\(/;
// Does the program read input? Comments don't count: old, commented-out versions often use cin.
const reads = code => READS.test(code.replace(/\/\*[\s\S]*?(?:\*\/|$)|\/\/[^\n]*/g, ''));
let worker = null, workerOK = true, jobSeq = 0;
const jobs = new Map();
function startWorker() {
  try {
    worker = new Worker('assets/runner.js?v=' + SITE.v);
  } catch (err) {
    workerOK = false;
    return null;
  }
  worker.onmessage = e => {
    const r = e.data;
    if (r.ready) return;
    const job = jobs.get(r.id);
    if (!job) return;
    clearTimeout(job.timer);
    jobs.delete(r.id);
    job.resolve(r);
  };
  worker.onerror = e => {
    e.preventDefault();
    for (const [id, job] of jobs) { clearTimeout(job.timer); job.reject(new Error(e.message || 'The C++ runner failed to load.')); jobs.delete(id); }
    worker = null;
  };
  return worker;
}
function runCpp(code, input) {
  if (!worker && !startWorker()) {
    return Promise.reject(new Error(location.protocol === 'file:'
      ? 'Browsers block the C++ runner on pages opened straight from a file. Start a local server instead (see README.md), then open http://localhost:8765.'
      : 'Your browser could not start the C++ runner.'));
  }
  const id = ++jobSeq;
  return new Promise((resolve, reject) => {
    // Hard stop: the runner checks its own 5 s limit, this catches anything that gets past it.
    const timer = setTimeout(() => {
      jobs.delete(id);
      worker.terminate(); worker = null;
      resolve({ id, out: '', ms: 8000, error: { line: 0, title: 'Stopped after 8 seconds', detail: 'The program didn\'t finish. Look for a loop whose condition never becomes false.', raw: '' } });
    }, 8000);
    jobs.set(id, { resolve, reject, timer });
    worker.postMessage({ id, code, input });
  });
}

/* ---------- code cells ---------- */
const CELLS = new Map();
let cellSeq = 0;
function cell({ code, input = '', label = '<b>Example</b>', aria = 'Example', task = null, outside = false, extra = '' }) {
  const id = 'c' + (++cellSeq);
  CELLS.set(id, { orig: code, origIn: input, task, label: aria });
  return `<div class="cell" data-cell="${id}">
  <div class="cell-h"><span class="nm">${label}</span>${extra}
    <button class="tb opt-hide" data-act="pg" title="Open this code in the playground">Playground ↗</button>
    <button class="tb" data-act="reset" title="Put the original code back">Reset</button>
    <button class="run" data-act="run" title="Run (Ctrl + Enter)">Run</button></div>
  <div class="ed"><pre aria-hidden="true"><code></code></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="${esc(aria)}: editable C++ code. Ctrl + Enter runs it, Escape leaves the editor.">${esc(code)}</textarea></div>
  <div class="stdin"${reads(code) ? '' : ' hidden'}><label for="${id}-in">Input<small>what cin reads, separated by spaces or new lines</small></label><textarea id="${id}-in" rows="1" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="for example: 12 7">${esc(input)}</textarea></div>
  ${outside ? '' : '<div class="out" hidden aria-live="polite"></div>'}${task ? '<div class="verdict" hidden aria-live="polite"></div>' : ''}</div>`;
}
function insertText(ta, text) {
  ta.focus();
  const ok = text === '' ? document.execCommand('delete') : document.execCommand('insertText', false, text);
  if (!ok) { ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); }
}
function onKey(e, ta) {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runCell(ta.closest('.cell')); return; }
  if (e.key === 'Escape') { ta.blur(); return; }
  const v = ta.value, s = ta.selectionStart, en = ta.selectionEnd;
  const lineStart = v.lastIndexOf('\n', s - 1) + 1;
  if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    if (!e.shiftKey && s === en) { insertText(ta, '    '); return; }
    let lineEnd = v.indexOf('\n', en > s && v[en - 1] === '\n' ? en - 1 : en);
    if (lineEnd < 0) lineEnd = v.length;
    const block = v.slice(lineStart, lineEnd).split('\n').map(l => e.shiftKey ? l.replace(/^ {1,4}/, '') : '    ' + l).join('\n');
    ta.setSelectionRange(lineStart, lineEnd);
    insertText(ta, block);
    ta.setSelectionRange(lineStart, lineStart + block.length);
    return;
  }
  if (e.key === 'Enter' && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey) {
    const line = v.slice(lineStart, s);
    let indent = line.match(/^[ \t]*/)[0];
    e.preventDefault();
    if (/\{\s*(\/\/.*)?$/.test(line)) {
      // Between { and }: open an indented line and put the } on the line after it.
      if (v[en] === '}') { insertText(ta, '\n' + indent + '    \n' + indent); ta.setSelectionRange(s + indent.length + 5, s + indent.length + 5); return; }
      indent += '    ';
    }
    insertText(ta, '\n' + indent);
    return;
  }
  if (e.key === '}' && s === en && /^ +$/.test(v.slice(lineStart, s)) && s - lineStart >= 4) {
    e.preventDefault();
    ta.setSelectionRange(s - 4, s);
    insertText(ta, '}');
    return;
  }
  if (e.key === 'Backspace' && s === en) {
    const before = v.slice(lineStart, s);
    if (before.length >= 4 && /^ +$/.test(before)) {
      e.preventDefault();
      ta.setSelectionRange(s - (before.length % 4 || 4), s);
      insertText(ta, '');
    }
  }
}
function initEditors(root) {
  $$('.ed', root).forEach(ed => {
    if (ed.dataset.ready) return;
    ed.dataset.ready = '1';
    const ta = $('textarea', ed), codeEl = $('code', ed);
    const box = $('.stdin', ed.closest('.cell'));
    const sync = () => {
      codeEl.innerHTML = hl(ta.value) + '\n';
      if (box) box.hidden = !reads(ta.value);
    };
    ta.addEventListener('input', sync);
    ta.addEventListener('keydown', e => onKey(e, ta));
    sync();
  });
}
const outHead = (left, right) => `<div class="out-h"><span>${left}</span><span>${right}</span></div>`;
function showOut(out, r) {
  const e = r.error;
  const right = e
    ? `<span class="bad">${e.line > 0 ? 'Error on line ' + e.line : 'Error'}</span>`
    : `<span>exit code ${r.exit}</span>`;
  const chunks = r.chunks || [['o', r.out || '']];
  const text = chunks.map(x => x[1]).join('');
  let body = chunks.map(([k, t]) => k === 'i' ? `<span class="typed" title="Input read by cin">${esc(t)}</span>` : esc(t)).join('');
  if (e) {
    body += `${text && !text.endsWith('\n') ? '\n' : ''}<span class="err">${esc(e.title)}${e.line > 0 ? ` (line ${e.line})` : ''}${e.raw ? ': ' + esc(e.raw) : ''}</span>`;
    if (e.detail) body += `<span class="hint">${md(e.detail)}</span>`;
  }
  else if (r.bad) body += `<span class="hint">cin couldn't read <code>${esc(r.bad.word)}</code> as ${/^[aeiou]/.test(r.bad.type) ? 'an' : 'a'} <code>${esc(r.bad.type)}</code>, so it stored 0 and stopped reading, just as a compiled program would. Check what you typed in the Input box.</span>`;
  else if (r.ranOut) body += `<span class="hint">cin reached the end of the Input box before it got every value, so the rest were read as 0. Add more input if that wasn't on purpose.</span>`;
  out.innerHTML = outHead('Output', right) + `<pre>${body || '<span class="mute">Nothing was printed.</span>'}</pre>`;
}
const norm = s => s.replace(/\r/g, '').split('\n').map(l => l.trimEnd()).join('\n').replace(/\n+$/, '');
function verdict(c, task, r) {
  const v = $('.verdict', c);
  const got = r.out || '';
  const pass = !r.error && norm(got) === norm(task.expect);
  v.hidden = false;
  v.className = 'verdict ' + (pass ? 'pass' : 'fail');
  if (pass) {
    S.task[task.key] = true; save();
    v.innerHTML = '<b>Correct.</b> Your output matches exactly. Saved to your progress.';
    const ok = c.closest('.task') && $('.ok', c.closest('.task'));
    if (ok) ok.textContent = 'Passed';
    renderSide();
  } else if (r.error) {
    v.innerHTML = '<b>Not yet.</b> Your program stopped with an error. Fix it, then run again.';
  } else {
    v.innerHTML = `<b>Not yet.</b> The output doesn't match.${task.hint ? ' ' + md(task.hint) : ''}
      <div class="cmp"><div><small>Expected</small><pre>${esc(task.expect)}</pre></div><div><small>Your output</small><pre>${got ? esc(got) : '(nothing)'}</pre></div></div>`;
  }
}
async function runCell(c) {
  if (!c) return;
  const meta = CELLS.get(c.dataset.cell) || {};
  const ta = $('.ed textarea', c), btn = $('.run', c);
  const box = $('.stdin', c), input = box && !box.hidden ? $('textarea', box).value : '';
  const out = $('.out', c) || document.getElementById(c.dataset.cell + '-out');
  if (btn.disabled) return;
  btn.disabled = true;
  btn.textContent = 'Running';
  out.hidden = false;
  const slow = setTimeout(() => { out.innerHTML = outHead('Output', 'Running…') + '<pre class="mute">Still running. Programs are stopped after 5 seconds.</pre>'; }, 600);
  try {
    const r = await runCpp(ta.value, input);
    showOut(out, r);
    if (meta.task) verdict(c, meta.task, r);
  } catch (err) {
    out.innerHTML = outHead('Output', '<span class="bad">The C++ runner didn\'t start</span>') + `<pre class="err">${esc(err && err.message || err)}</pre>`;
  } finally {
    clearTimeout(slow);
    btn.disabled = false;
    btn.textContent = 'Run';
  }
}
function setCode(c, code, input) {
  const ta = $('.ed textarea', c);
  ta.value = code;
  const box = $('.stdin', c);
  if (box) { $('textarea', box).value = input || ''; box.hidden = !reads(code); }
  ta.dispatchEvent(new Event('input'));
}

/* ---------- quizzes ---------- */
const QUIZ = new Map(); // key -> { q, store, num }
let MIX = {};
function order(n, seed) {
  let h = 2166136261;
  for (const ch of seed) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  const idx = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    const j = h % (i + 1);
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx;
}
const whyHTML = (q, c) => (c === q.a
  ? '<b class="y">Correct.</b> '
  : `<b class="n">Not quite.</b> The answer is <code>${esc(q.o[q.a])}</code>. `) + (q.why ? md(q.why) : '');
function qHTML(key) {
  const { q, store, num, tag } = QUIZ.get(key);
  const chosen = store[key];
  const answered = chosen != null;
  return `<fieldset class="q" data-q="${esc(key)}"><legend>${md(q.q)}${tag ? ` <span class="small">· ${tag}</span>` : ''}</legend>
    ${q.code ? `<pre class="code">${hl(q.code)}</pre>` : ''}
    <div class="opts">${order(q.o.length, key).map((oi, pos) => `<button class="opt${answered ? (oi === q.a ? ' right' : oi === chosen ? ' wrong' : '') : ''}" data-o="${oi}"${answered ? ' disabled' : ''}>${esc(q.o[oi])}</button>`).join('')}</div>
    <p class="why"${answered ? '' : ' hidden'} aria-live="polite">${answered ? whyHTML(q, chosen) : ''}</p></fieldset>`;
}
function quizBlock(items, store, scoreId) {
  // items: [{ key, q, tag? }]
  items.forEach((it, i) => QUIZ.set(it.key, { q: it.q, store, num: i + 1, tag: it.tag, score: scoreId }));
  return `<div class="qs">${items.map(it => qHTML(it.key)).join('')}</div>`;
}
function scoreText(keys, store) {
  const answered = keys.filter(k => store[k] != null).length;
  const right = keys.filter(k => store[k] === QUIZ.get(k).q.a).length;
  return { answered, right, total: keys.length };
}
function updateScore(scoreId) {
  const el = document.getElementById(scoreId);
  if (!el) return;
  const keys = JSON.parse(el.dataset.keys);
  const store = QUIZ.get(keys[0]).store;
  const { answered, right, total } = scoreText(keys, store);
  $('.big', el).textContent = `${right} of ${total} correct`;
  $('.msg', el).textContent = answered < total
    ? `${plural(total - answered, 'question')} to go.`
    : right === total ? 'Full marks.' : 'Read the explanations, then reset and try again.';
}

/* ---------- sidebar ---------- */
let findVal = '';
function renderSide() {
  const side = $('#side');
  const done = L.filter(l => S.done[l.slug]).length;
  const cur = location.hash;
  let html = `<input class="find" id="find" type="search" placeholder="Search lessons and terms" aria-label="Search lessons and terms" value="${esc(findVal)}">
    <div class="sprog"><span>${done} of ${L.length} lessons done</span><div class="bar"><i style="width:${(done / L.length * 100).toFixed(1)}%"></i></div></div>`;
  for (const g of GROUPS) {
    html += `<div class="grp">${esc(g)}</div>`;
    html += L.filter(l => l.group === g).map(l => {
      const text = [l.title, l.short, ...l.terms.map(t => t[0] + ' ' + t[1]), ...l.files.map(f => f.name)].join(' ').toLowerCase();
      const here = cur.startsWith(`#/lesson/${l.slug}`);
      return `<a class="li${S.done[l.slug] ? ' done' : ''}" href="#/lesson/${l.slug}" data-text="${esc(text)}"${here ? ' aria-current="page"' : ''}><span>${esc(l.title)}</span>${S.done[l.slug] ? '<svg class="ck" viewBox="0 0 16 16" aria-label="done"><path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" stroke-width="2"/></svg>' : ''}</a>`;
    }).join('');
  }
  html += `<p class="nohit" hidden>No lessons match. Try a shorter word.</p>
    <div class="side-extra"><a href="#/"${cur === '' || cur === '#/' ? ' aria-current="page"' : ''}>Home</a><a href="#/playground"${cur.startsWith('#/playground') ? ' aria-current="page"' : ''}>Playground</a><a href="#/revise"${cur.startsWith('#/revise') ? ' aria-current="page"' : ''}>Revise</a></div>`;
  side.innerHTML = html;
  filterSide();
}
function filterSide() {
  const q = findVal.trim().toLowerCase();
  let any = false;
  $$('.li', $('#side')).forEach(a => { const show = !q || a.dataset.text.includes(q); a.hidden = !show; any = any || show; });
  $$('.grp', $('#side')).forEach(g => {
    let n = g.nextElementSibling, vis = false;
    while (n && n.classList.contains('li')) { if (!n.hidden) vis = true; n = n.nextElementSibling; }
    g.hidden = !vis;
  });
  $('.nohit', $('#side')).hidden = any;
}

/* ---------- pages ---------- */
function tableHTML(t) {
  return `<div class="tbl"><table><thead><tr>${t.head.map(h => `<th>${md(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map(c => `<td>${md(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function itemHTML(it) {
  if (typeof it === 'string') return `<p>${md(it)}</p>`;
  if (it.code != null) return cell({ code: it.code, input: it.input || '', label: `<b>${esc(it.label || 'Example')}</b>`, aria: it.label || 'Example' });
  if (it.table) return tableHTML(it.table);
  if (it.note) return `<div class="note"><b>${esc(it.title || 'Note')}</b>${md(it.note)}</div>`;
  return '';
}
function pager(l, top) {
  const p = L[l.i - 1], n = L[l.i + 1];
  if (top) return `<nav class="pager head" aria-label="Lesson">${p ? `<a href="#/lesson/${p.slug}">← ${esc(p.title)}</a>` : '<span></span>'}${n ? `<a href="#/lesson/${n.slug}">${esc(n.title)} →</a>` : ''}</nav>`;
  return `<nav class="pager" aria-label="Previous and next lesson">${p ? `<a href="#/lesson/${p.slug}"><small>Previous</small><b>${esc(p.title)}</b></a>` : ''}${n ? `<a class="nx" href="#/lesson/${n.slug}"><small>Next</small><b>${esc(n.title)}</b></a>` : `<a class="nx" href="#/revise"><small>Finished the course</small><b>Revise everything</b></a>`}</nav>`;
}
function finishHTML(l) {
  const d = S.done[l.slug];
  return `<p>${d ? '<strong>Done.</strong> This lesson counts towards your progress.' : 'Worked through the quiz and the exercises? Mark the lesson as done to track your progress.'}</p>
    <button class="btn${d ? ' ghost' : ''}" data-act="done" data-slug="${l.slug}">${d ? 'Mark as not done' : 'Mark lesson as done'}</button>`;
}
function lessonPage(l) {
  const secs = l.sections.map(s => ({ ...s, id: slugify(s.h) }));
  const toc = [
    ...secs.map(s => [s.id, s.h]),
    l.terms.length && ['definitions', 'Definitions'],
    l.files.length && ['your-code', 'Your code'],
    l.quiz.length && ['check', 'Check yourself'],
    l.tasks.length && ['practise', 'Practise'],
  ].filter(Boolean);
  const qkeys = l.quiz.map((q, i) => `${l.slug}.${i}`);
  return `<div class="doc">
  <article class="lesson">
    <div class="crumb">${esc(l.group)}</div>
    <h1>${esc(l.title)}</h1>
    <p class="lede">${md(l.lede)}</p>
    ${secs.map((s, k) => `<section id="${s.id}"><h2>${esc(s.h)}</h2>${s.items.map(itemHTML).join('')}</section>`).join('')}
    ${l.terms.length ? `<section id="definitions"><h2>Definitions</h2><dl class="defs">${l.terms.map(t => `<div><dt>${esc(t[0])}</dt><dd>${md(t[1])}</dd></div>`).join('')}</dl></section>` : ''}
    ${l.files.length ? `<section id="your-code"><h2>Your code</h2>
      <p class="small">The ${plural(l.files.length, 'file')} in <code>${esc(l.folder)}</code>, exactly as written. Programs that use <code>cin</code> come with sample input you can change. Edit and run them freely: <b>Reset</b> puts the original back.</p>
      ${l.files.map((f, i) => `<details class="file"${i === 0 ? ' open' : ''}><summary>${esc(f.name)}${PRACTICE.test(f.name) ? ' <i class="quizbadge">Try it</i>' : ''}${l.fileNotes[f.name] ? ' <i class="lookbadge">Look closer</i>' : ''}</summary>${l.fileNotes[f.name] ? `<div class="note look"><b>Look closer</b>${md(l.fileNotes[f.name])}</div>` : ''}${cell({ code: f.code, input: l.inputs[f.name] || '', label: `<b>${esc(f.name)}</b>`, aria: f.name })}</details>`).join('')}
    </section>` : ''}
    ${l.quiz.length ? `<section id="check"><h2>Check yourself</h2>
      <p class="small">Answer before you run anything. Each answer shows the reason. Your answers are saved in this browser.</p>
      ${quizBlock(l.quiz.map((q, i) => ({ key: qkeys[i], q })), S.quiz, 'score-' + l.slug)}
      <div class="score" id="score-${l.slug}" data-keys='${JSON.stringify(qkeys)}'><span class="big"></span><span class="msg small"></span><button class="btn ghost sm" data-act="qreset" data-slug="${l.slug}">Reset answers</button></div>
    </section>` : ''}
    ${l.tasks.length ? `<section id="practise"><h2>Practise</h2>
      <p class="small">Write a program that prints exactly the expected output, then press Run to check it. <kbd>Tab</kbd> indents, <kbd>Ctrl</kbd> + <kbd>Enter</kbd> runs.</p>
      ${l.tasks.map((t, i) => { const key = `${l.slug}.${i}`; return `<div class="task"><h3><span class="tn">Exercise ${i + 1}</span><span class="ok">${S.task[key] ? 'Passed' : ''}</span></h3>
        <p class="tt">${md(t.t)}</p>
        <div class="expect">Expected output<pre>${esc(t.expect)}</pre></div>
        ${t.input ? `<div class="expect">Input<pre>${esc(t.input)}</pre></div>` : ''}
        ${cell({ code: t.start, input: t.input || '', label: '<b>Your answer</b>', aria: `Exercise ${i + 1}`, task: { ...t, key } })}
        <details class="solution"><summary>Show a solution</summary>${cell({ code: t.sol, input: t.input || '', label: '<b>A solution</b>', aria: 'Solution' })}</details></div>`; }).join('')}
    </section>` : ''}
    ${!secs.length && !l.files.length ? '<p class="empty">Nothing here yet.</p>' : ''}
    <div class="finish" id="finish">${finishHTML(l)}</div>
    ${pager(l, false)}
  </article>
  <aside class="toc" aria-label="On this page"><div class="lbl">On this page</div>${toc.map(([id, h]) => `<a href="#/lesson/${l.slug}/${id}" data-sec="${id}">${esc(h)}</a>`).join('')}</aside>
</div>`;
}
const HERO_CODE = String.raw`// Edit me, then press Run.
#include <iostream>
#include <iomanip>
using namespace std;

int main() {
    string site = "Plus Plus";
    int lessons = 5;
    float pi = 3.1415161718;

    cout << "Welcome to " << site << "." << endl;
    cout << "Lessons to revise: " << lessons << endl;
    cout << "pi as a float: " << pi << endl;
    cout << fixed << setprecision(2) << "pi to 2 places: " << pi << endl;
    return 0;
}
`;
function playgroundGrid(code, label, aria, input = '') {
  const html = cell({ code, input, label, aria, outside: true });
  const id = 'c' + cellSeq;
  return `<div class="pg">${html}<div class="side-out"><div class="out" id="${id}-out" aria-live="polite">${outHead('Output', '')}<pre class="mute">Your output appears here.</pre></div></div></div>`;
}
function homePage() {
  const next = nextLesson();
  const doneN = L.filter(l => S.done[l.slug]).length;
  return `<section class="band hero"><div class="wrap">
  <div class="herorow">
    <h1>Plus<em>Plus</em></h1>
    <div>
      <p class="lede">${L.length} lessons built from the code I wrote while learning C++. Read the idea, run the example, change it, break it, then check yourself. Your C++ programs run right here in the browser, one step at a time.</p>
      <div class="acts"><a class="btn" href="#/lesson/${next.slug}">${doneN ? 'Continue with' : 'Start with'} ${esc(next.title)}</a><a class="btn ghost" href="#/revise">Revise everything</a></div>
    </div>
  </div>
  <div class="lab"><div class="lbl"><span>Try it: edit the code and press Run</span></div>
  ${playgroundGrid(HERO_CODE, '<b>main.cpp</b>', 'Try it')}</div>
</div></section>
<section class="band" id="course"><div class="wrap">
  <div class="shead"><h2>The course</h2><p class="lede">${L.length} lessons in ${GROUPS.length} parts, in the order I learned them. Each one has definitions, live examples, my own code, a quiz and exercises that check your output. Progress is saved in this browser.</p></div>
  <div class="course">${GROUPS.map(g => { const ls = L.filter(l => l.group === g); return `<div><h3>${esc(g)}</h3>${ls.map(l => {
    const st = S.done[l.slug] ? '<span class="st">Done</span>' : '';
    return `<a class="row" href="#/lesson/${l.slug}"><span><b>${esc(l.title)}</b><span class="s">${md(l.short || '')}</span></span>${st}</a>`; }).join('')}</div>`; }).join('')}</div>
</div></section>
<footer class="site-foot"><div class="wrap">
  <div class="foot">
    <div class="fbrand">
      <a class="logo" href="#/"><img src="assets/logo-128.png?v=3" alt="" width="34" height="34"><span>${esc(SITE.name)}</span></a>
      <p>Notes and code from my C++ programming practice, turned into lessons you can run, change and test yourself on.</p>
    </div>
    <nav class="fcol" aria-label="Learn"><h4>Learn</h4><a href="#/lesson/${L[0].slug}">Lessons</a><a href="#/playground">Playground</a><a href="#/revise">Revise</a></nav>
    <nav class="fcol" aria-label="Course parts"><h4>Parts</h4>${GROUPS.map(g => `<a href="#/lesson/${L.find(l => l.group === g).slug}">${esc(g)}</a>`).join('')}</nav>
    <nav class="fcol" aria-label="Project"><h4>Project</h4><a href="https://github.com/felixhao28/JSCPP">JSCPP, the C++ runner</a></nav>
  </div>
  <div class="fbase"><span>© ${new Date().getFullYear()} ${esc(SITE.name)}</span><span>C++ runs in your browser. Nothing you type is sent anywhere.</span></div>
</div></footer>`;
}
function playgroundPage(query) {
  let code = S.pg || HERO_CODE, input = S.pgIn || '', label = 'main.cpp';
  const handoff = sessionStorage.getItem('plusplus-open');
  if (handoff) { try { const h = JSON.parse(handoff); code = h.code; input = h.input || ''; label = h.label || label; } catch (e) { /* ignore */ } sessionStorage.removeItem('plusplus-open'); }
  const params = new URLSearchParams(query), c = params.get('c');
  if (c) { try { code = decode(c); input = params.get('i') ? decode(params.get('i')) : ''; label = 'shared code'; } catch (e) { /* bad link */ } }
  S.pg = code; S.pgIn = input; save();
  const opts = L.filter(l => l.files.length).map(l => `<optgroup label="${esc(l.title)}">${l.files.map((f, i) => `<option value="${l.n}|${i}">${esc(f.name)}</option>`).join('')}</optgroup>`).join('');
  return `<div class="doc solo"><div>
  <h1>Playground</h1>
  <p class="lede">Write any C++ program here. Your code is kept in this browser between visits. Load one of your files to start from it, or copy a link that opens this exact code.</p>
  <div class="pgbar">
    <select id="pgload" aria-label="Load one of your files"><option value="">Load one of your files…</option><option value="new">A blank file</option>${opts}</select>
    <button class="btn ghost sm" data-act="copylink">Copy link to this code</button>
    <span class="small" id="pgmsg" aria-live="polite"></span>
  </div>
  <div id="pgwrap">${playgroundGrid(code, `<b>${esc(label)}</b>`, 'Playground', input)}</div>
  <p class="small" style="margin-top:12px"><kbd>Ctrl</kbd> + <kbd>Enter</kbd> runs · <kbd>Tab</kbd> indents, <kbd>Shift</kbd> + <kbd>Tab</kbd> removes indentation · <kbd>Esc</kbd> then <kbd>Tab</kbd> leaves the editor · When your code uses <code>cin</code>, an Input box appears: type everything the program reads there before you press Run. Programs stop after 5 seconds.</p>
  <p class="small">The runner interprets C++ in the browser rather than compiling it with g++. It handles <code>cout</code>, <code>cin</code>, <code>iomanip</code>, variables, constants and the basic types the way g++ does. A <code>string</code> holds up to 255 characters and supports <code>=</code>, <code>==</code>, <code>.length()</code>, <code>cin</code> and <code>getline</code>, but not joining with <code>+</code>. Classes, vectors and templates aren't supported.</p>
</div></div>`;
}
function newMix(onlyDone) {
  MIX = {};
  let pool = [];
  for (const l of L) {
    if (onlyDone && !S.done[l.slug]) continue;
    l.quiz.forEach((q, i) => pool.push({ key: `mix.${l.slug}.${i}`, q, tag: esc(l.title) }));
  }
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool.slice(0, 10);
}
let mixOnlyDone = false;
function mixHTML() {
  const items = newMix(mixOnlyDone);
  if (!items.length) return '<p class="empty">You haven\'t marked any lessons as done yet. Switch to all lessons, or finish a lesson first.</p>';
  const keys = items.map(i => i.key);
  return quizBlock(items, MIX, 'score-mix') + `<div class="score" id="score-mix" data-keys='${JSON.stringify(keys)}'><span class="big"></span><span class="msg small"></span><button class="btn sm" data-act="newset">New set of ${keys.length}</button></div>`;
}
function revisePage() {
  const sheets = [];
  L.forEach(l => l.sections.forEach(s => s.items.forEach(it => { if (it && it.sheet) sheets.push({ l, s, it }); })));
  const terms = L.filter(l => l.terms.length);
  return `<div class="doc solo"><div>
  <h1>Revise</h1>
  <p class="lede">Ten mixed questions from across the course, every cheat sheet in one place, and every definition, searchable.</p>
  <section id="mixed"><h2>Mixed quiz</h2>
    <div class="chips" role="group" aria-label="Questions from" style="margin-bottom:18px"><button class="chip" data-mix="all" aria-pressed="${!mixOnlyDone}">From all lessons</button><button class="chip" data-mix="done" aria-pressed="${mixOnlyDone}">Only lessons I've marked done</button></div>
    <div id="mixbox">${mixHTML()}</div>
  </section>
  <section id="sheets"><h2>Cheat sheets</h2>
    <div class="sheets">${sheets.map(({ l, s, it }) => `<div><h3>${esc(it.sheet)} <a class="small" href="#/lesson/${l.slug}/${slugify(s.h)}">${esc(l.title)}</a></h3>${tableHTML(it.table)}</div>`).join('')}</div>
  </section>
  <section id="glossary"><h2>Every definition</h2>
    <input class="find" id="gfind" type="search" placeholder="Search ${terms.reduce((n, l) => n + l.terms.length, 0)} definitions" aria-label="Search definitions" style="max-width:420px">
    <div class="gloss">${terms.map(l => `<div class="gl"><h3><a href="#/lesson/${l.slug}/definitions">${esc(l.title)}</a></h3><dl class="defs">${l.terms.map(t => `<div data-text="${esc((t[0] + ' ' + t[1]).toLowerCase())}"><dt>${esc(t[0])}</dt><dd>${md(t[1])}</dd></div>`).join('')}</dl></div>`).join('')}</div>
    <p class="empty" id="gnone" hidden>No definitions match.</p>
  </section>
</div></div>`;
}

/* ---------- share links ---------- */
function encode(s) {
  let bin = '';
  new TextEncoder().encode(s).forEach(b => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function decode(s) {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(bin, ch => ch.charCodeAt(0)));
}

/* ---------- router ---------- */
let current = '';
let spy = null;
function route() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, query = ''] = raw.split('?');
  const parts = path.split('/').filter(Boolean);
  const main = $('#main');
  document.body.classList.remove('side-open');
  $('#scrim').hidden = true;
  $('#menu').setAttribute('aria-expanded', 'false');

  let key, html, title, nav;
  if (parts[0] === 'lesson' && bySlug[parts[1]]) {
    const l = bySlug[parts[1]];
    key = 'lesson/' + l.slug;
    if (key === current) { renderSide(); scrollToSec(parts[2]); return; }
    html = () => lessonPage(l); title = l.title; nav = 'lesson';
  } else if (parts[0] === 'playground') {
    key = 'playground?' + query; html = () => playgroundPage(query); title = 'Playground'; nav = 'playground';
  } else if (parts[0] === 'revise') {
    key = 'revise'; html = revisePage; title = 'Revise'; nav = 'revise';
  } else {
    key = 'home'; html = homePage; title = ''; nav = 'home';
  }
  const first = !current;
  current = key;
  CELLS.clear(); QUIZ.clear();
  document.body.classList.toggle('home', nav === 'home');
  main.innerHTML = html();
  initEditors(main);
  $$('.score', main).forEach(el => updateScore(el.id));
  document.title = title ? `${title} · ${SITE.name}` : SITE.name;
  $$('[data-nav]').forEach(a => { if (a.dataset.nav === nav) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  renderSide();
  const activeLi = $('.li[aria-current=page]'), side = $('#side');
  if (activeLi && (activeLi.offsetTop < side.scrollTop || activeLi.offsetTop + activeLi.offsetHeight > side.scrollTop + side.clientHeight)) {
    side.scrollTop = activeLi.offsetTop - side.clientHeight / 3;
  }
  if (parts[2]) {
    if (first) document.fonts.ready.then(() => scrollToSec(parts[2], true));
    else scrollToSec(parts[2]);
  } else { window.scrollTo({ top: 0, behavior: 'instant' }); if (!first) main.focus({ preventScroll: true }); }
  watchToc();
}
function scrollToSec(id, instant) {
  if (!id) return;
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: instant || RM.matches ? 'instant' : 'smooth', block: 'start' });
}
function watchToc() {
  if (spy) spy.disconnect();
  const links = $$('.toc a');
  if (!links.length) return;
  const set = id => links.forEach(a => a.classList.toggle('on', a.dataset.sec === id));
  spy = new IntersectionObserver(entries => {
    const vis = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
    if (vis[0]) set(vis[0].target.id);
  }, { rootMargin: '-80px 0px -65% 0px' });
  links.forEach(a => { const s = document.getElementById(a.dataset.sec); if (s) spy.observe(s); });
}

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const t = e.target;
  const act = t.closest('[data-act]');
  if (act) {
    const c = act.closest('.cell');
    switch (act.dataset.act) {
      case 'run': runCell(c); break;
      case 'reset': {
        const meta = CELLS.get(c.dataset.cell);
        setCode(c, meta.orig, meta.origIn);
        const out = $('.out', c); if (out) out.hidden = true;
        const v = $('.verdict', c); if (v) v.hidden = true;
        break;
      }
      case 'pg': {
        const meta = CELLS.get(c.dataset.cell);
        const box = $('.stdin', c);
        sessionStorage.setItem('plusplus-open', JSON.stringify({ code: $('.ed textarea', c).value, input: box ? $('textarea', box).value : '', label: meta.label }));
        location.hash = '#/playground';
        break;
      }
      case 'done': {
        const slug = act.dataset.slug;
        if (S.done[slug]) delete S.done[slug]; else S.done[slug] = true;
        save();
        $('#finish').innerHTML = finishHTML(bySlug[slug]);
        renderSide();
        break;
      }
      case 'qreset': {
        const slug = act.dataset.slug;
        Object.keys(S.quiz).forEach(k => { if (k.startsWith(slug + '.')) delete S.quiz[k]; });
        save();
        $$('fieldset.q', $('#check')).forEach(f => { f.outerHTML = qHTML(f.dataset.q); });
        updateScore('score-' + slug);
        break;
      }
      case 'newset': $('#mixbox').innerHTML = mixHTML(); $$('.score', $('#mixbox')).forEach(el => updateScore(el.id)); break;
      case 'copylink': {
        const ta = $('#pgwrap .ed textarea'), inp = $('#pgwrap .stdin textarea').value;
        const url = location.href.split('#')[0] + '#/playground?c=' + encode(ta.value) + (inp && reads(ta.value) ? '&i=' + encode(inp) : '');
        const msg = $('#pgmsg');
        const done = ok => { msg.textContent = ok ? 'Link copied.' : 'Copy failed: the link is in the address bar instead.'; if (!ok) history.replaceState(null, '', url); };
        if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => done(true), () => done(false)); else done(false);
        break;
      }
    }
    return;
  }
  const opt = t.closest('.opt');
  if (opt && !opt.disabled) {
    const f = opt.closest('fieldset.q'), key = f.dataset.q, info = QUIZ.get(key);
    info.store[key] = +opt.dataset.o;
    if (info.store === S.quiz) save();
    f.outerHTML = qHTML(key);
    updateScore(info.score);
    if (info.store === S.quiz) renderSide();
    return;
  }
  const mix = t.closest('[data-mix]');
  if (mix) {
    mixOnlyDone = mix.dataset.mix === 'done';
    $$('[data-mix]').forEach(b => b.setAttribute('aria-pressed', b === mix));
    $('#mixbox').innerHTML = mixHTML();
    $$('.score', $('#mixbox')).forEach(el => updateScore(el.id));
    return;
  }
  if (t.closest('#menu')) {
    const open = !document.body.classList.contains('side-open');
    document.body.classList.toggle('side-open', open);
    $('#scrim').hidden = !open;
    $('#menu').setAttribute('aria-expanded', String(open));
    if (open) $('#find')?.focus();
    return;
  }
  if (t.closest('#scrim')) { document.body.classList.remove('side-open'); $('#scrim').hidden = true; $('#menu').setAttribute('aria-expanded', 'false'); return; }
  if (t.closest('#theme')) {
    S.theme = { auto: 'light', light: 'dark', dark: 'auto' }[S.theme] || 'auto';
    save(); applyTheme();
  }
});
document.addEventListener('input', e => {
  if (e.target.id === 'find') { findVal = e.target.value; filterSide(); }
  if (e.target.id === 'gfind') {
    const q = e.target.value.trim().toLowerCase();
    let any = false;
    $$('.gl').forEach(g => {
      let vis = false;
      $$('[data-text]', g).forEach(d => { const show = !q || d.dataset.text.includes(q); d.hidden = !show; vis = vis || show; });
      g.hidden = !vis; any = any || vis;
    });
    $('#gnone').hidden = any;
  }
  if (e.target.matches('#pgwrap .ed textarea')) { S.pg = e.target.value; clearTimeout(window.__pgT); window.__pgT = setTimeout(save, 300); }
  if (e.target.matches('#pgwrap .stdin textarea')) { S.pgIn = e.target.value; clearTimeout(window.__pgT); window.__pgT = setTimeout(save, 300); }
});
document.addEventListener('change', e => {
  if (e.target.id !== 'pgload' || !e.target.value) return;
  const c = $('#pgwrap .cell');
  let code = '#include <iostream>\nusing namespace std;\n\nint main() {\n    \n    return 0;\n}\n', input = '', label = 'main.cpp';
  if (e.target.value !== 'new') {
    const [n, i] = e.target.value.split('|');
    const f = CODE.topics[n].files[+i];
    const l = L.find(x => x.n === n);
    code = f.code; label = f.name; input = (l && l.inputs[f.name]) || '';
  }
  setCode(c, code, input);
  S.pg = code; S.pgIn = input; save();
  Object.assign(CELLS.get(c.dataset.cell), { orig: code, origIn: input });
  $('.nm', c).innerHTML = `<b>${esc(label)}</b>`;
  e.target.value = '';
  $('.ed textarea', c).focus();
});
document.addEventListener('focusin', e => { if (e.target.matches('.ed textarea') && !worker && workerOK) startWorker(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && document.body.classList.contains('side-open')) { document.body.classList.remove('side-open'); $('#scrim').hidden = true; $('#menu').setAttribute('aria-expanded', 'false'); $('#menu').focus(); }
});
function applyTheme() {
  const root = document.documentElement;
  if (S.theme === 'auto') root.removeAttribute('data-theme'); else root.dataset.theme = S.theme;
  $('#theme').setAttribute('aria-label', `Colour theme: ${S.theme === 'auto' ? 'automatic' : S.theme}. Click to change.`);
  $('#theme').title = `Theme: ${S.theme === 'auto' ? 'automatic' : S.theme}`;
}
applyTheme();
window.addEventListener('hashchange', route);
route();
})();
