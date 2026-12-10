/* Lesson content. One object per lesson, matched to the code from build.py by its two-digit number.

   Text fields use a tiny markdown: `code` and **bold**.
   Code and expected output use c`...`, which keeps backslashes exactly as typed,
   so c`cout << "hi\n";` is the C++ source you'd type.

   section.items can hold:
     "a paragraph"
     { code: c`...`, label: "Example", input: "12 7" }   // input: what cin reads
     { table: { head: [...], rows: [[...]] }, sheet: "Name" }   // sheet: also shown on the Revise page
     { note: "text", title: "Good to know" }
   quiz:  { q, code?, o: [options], a: index of the right option, why? }
   tasks: { t, start, expect, sol, hint?, input? }   // expect is compared with the printed output
   inputs:    { "file.cpp": "sample input" }   // pre-filled input for your own files that use cin
   fileNotes: { "file.cpp": "text" }           // a "Look closer" note shown above one of your files */

const c = (s, ...v) => String.raw(s, ...v).replace(/^\n/, '');

window.LESSONS = [
/* ------------------------------------------------------------------ 01 */
{
  n: '01', slug: 'introduction', title: 'Introduction', group: 'Getting started',
  short: 'What C++ is, where it came from, and your first program.',
  lede: 'C++ is C with more built in. It keeps C\'s speed and closeness to the machine, and adds tools for organising big programs, which is why games, browsers and databases are written in it.',
  sections: [
    { h: 'Facts about C++', items: [
      'C++ was created by **Bjarne Stroustrup** at Bell Labs. He started in 1979 with "C with Classes", renamed it C++ in 1983, and the first commercial version came out in **1985**.',
      { table: { head: ['Fact', 'What it means'], rows: [
        ['An extension of C', 'Almost every C program is also valid C++. The syntax is nearly the same.'],
        ['A mid-level language', 'It can work close to the hardware, like assembly, and also at a high level, like Python.'],
        ['Object-oriented', 'You can bundle data and the code that works on it into **classes**. That comes later in the course.'],
        ['Compiled', 'A compiler such as g++ turns the whole file into machine code before it runs, so C++ programs are fast.'],
        ['Used for games', 'Engines such as Unreal are written in C++, along with browsers, databases and operating systems.'],
      ]}},
      { sheet: 'Language levels', table: { head: ['Level', 'Close to', 'Examples'], rows: [
        ['Low level', 'Binary, the machine itself', 'Machine code, Assembly'],
        ['Mid level', 'Both: hardware control and readable code', 'C, C++'],
        ['High level', 'English, easy for people to read', 'Python, Java, JavaScript'],
      ]}},
    ]},
    { h: 'Your first program', items: [
      'Every program in this course starts from the same skeleton. Run it, then change the text between the quotes.',
      { code: c`
#include <iostream>
using namespace std;

int main() {
    cout << "Hello World!";
    return 0;
}`, label: 'hello-world.cpp' },
      { sheet: 'Program skeleton', table: { head: ['Line', 'What it does'], rows: [
        ['`#include <iostream>`', 'Brings in the **i**nput/**o**utput **stream** library, which is where `cout` and `cin` live. `<>` are angle brackets.'],
        ['`using namespace std;`', 'Lets you write `cout` instead of `std::cout`. Everything in the standard library lives in the `std` namespace.'],
        ['`int main() {`', 'The function where every C++ program starts. `int` means it hands back a whole number when it finishes.'],
        ['`cout << "...";`', 'Prints text. **c**haracter **out**put. Every statement ends with a semicolon.'],
        ['`return 0;`', 'Ends `main` and tells the system the program finished without problems.'],
        ['`}`', 'Closes the body of `main`.'],
      ]}},
      { title: 'Good to know', note: 'A **function** is a block of code that takes input, does some work and gives back a result. The compiler always starts running your program at `main`.' },
    ]},
    { h: 'How a C++ program runs', items: [
      'You write **source code** in a `.cpp` file. A **compiler** (g++, clang or MSVC) checks it and translates the whole file into machine code, an `.exe` on Windows. Then you run that file. If there is a mistake, the compiler stops and tells you the line, and nothing runs.',
      { table: { head: ['Step', 'You have', 'Tool'], rows: [
        ['1. Write', '`hello-world.cpp`', 'An editor such as VS Code'],
        ['2. Compile', '`hello-world.exe`', '`g++ hello-world.cpp -o hello-world`'],
        ['3. Run', 'The output', '`./hello-world`'],
      ]}},
      { title: 'On this site', note: 'There is no compiler in a browser, so an **interpreter** reads your C++ and runs it line by line instead. The results are the same for everything in this course.' },
    ]},
  ],
  terms: [
    ['C++', 'A compiled, mid-level, object-oriented language created by Bjarne Stroustrup, released in 1985 as an extension of C.'],
    ['Compiler', 'A program that translates the whole source file into machine code before it runs. g++ is a common C++ compiler.'],
    ['Header file', 'A library such as `iostream` that declares ready-made tools. `#include` brings it into your program.'],
    ['main()', 'The function where every C++ program starts running.'],
    ['Function', 'A named block of code that takes input, does some work and gives back a result.'],
    ['Statement', 'One instruction. In C++ most statements end with a semicolon `;`.'],
    ['cout', 'Character output: sends text to the screen, used with `<<`.'],
    ['Mid-level language', 'A language that can control hardware closely but is still readable, sitting between assembly and languages like Python.'],
  ],
  quiz: [
    { q: 'Who created C++?', o: ['Bjarne Stroustrup', 'Dennis Ritchie', 'Guido van Rossum', 'James Gosling'], a: 0, why: 'Ritchie created C, van Rossum Python and Gosling Java.' },
    { q: 'Where does every C++ program start running?', o: ['main()', 'The first line of the file', '#include <iostream>', 'cout'], a: 0 },
    { q: 'Which header gives you `cout`?', o: ['iostream', 'iomanip', 'string', 'stdio'], a: 0 },
    { q: 'What does this print?', code: c`
cout << "Hello";
cout << "World";`, o: ['HelloWorld', 'Hello World', 'Hello, then World on the next line', 'Nothing, it is an error'], a: 0, why: '`cout` prints exactly what you give it. It adds no space and no new line on its own.' },
    { q: 'What kind of language is C++?', o: ['Mid level', 'Low level', 'High level', 'Machine code'], a: 0, why: 'It can work close to the hardware like a low-level language, but reads like a high-level one.' },
    { q: 'What does `return 0;` at the end of `main` mean?', o: ['The program finished without problems', 'Print 0', 'Start the program again', 'The program crashed'], a: 0 },
  ],
  tasks: [
    { t: 'Print exactly `Hello, C++!`', start: c`
#include <iostream>
using namespace std;

int main() {
    // write your code here
    return 0;
}`, expect: 'Hello, C++!', sol: c`
#include <iostream>
using namespace std;

int main() {
    cout << "Hello, C++!";
    return 0;
}` },
    { t: 'Print these two lines with two `cout` statements. Put `<< endl` at the end of the first one so the second starts on a new line.', start: c`
#include <iostream>
using namespace std;

int main() {

    return 0;
}`, expect: c`
I am learning C++.
It is fun.`, hint: 'Without `endl` (or `\\n`), both sentences end up on one line.', sol: c`
#include <iostream>
using namespace std;

int main() {
    cout << "I am learning C++." << endl;
    cout << "It is fun.";
    return 0;
}` },
  ],
  fileNotes: {
    'facts-about-cpp.cpp': 'This file is all notes inside one `/* ... */` comment and has no `main()`, so there is nothing to run. Pressing Run says so.',
  },
},

/* ------------------------------------------------------------------ 02 */
{
  n: '02', slug: 'comments', title: 'Comments', group: 'Getting started',
  short: 'Single-line and multi-line comments, and what using namespace std does.',
  lede: 'Comments are notes for people. The compiler ignores them completely, so you can explain your code, or switch a line off without deleting it.',
  sections: [
    { h: 'Single-line comments', items: [
      '`//` turns the rest of the line into a comment. It can start a line or follow code.',
      { code: c`
#include <iostream> // the input/output library
using namespace std;

int main() {
    // this whole line is a comment
    cout << "This line runs." << endl;
    // cout << "This line is switched off." << endl;
    cout << "So does this one." << endl;
    return 0;
}` },
      { title: 'Shortcut', note: 'In VS Code, **Ctrl + /** turns the selected lines into comments, or back again.' },
    ]},
    { h: 'Multi-line comments', items: [
      '`/*` starts a comment and `*/` ends it, however many lines are in between.',
      { code: c`
#include <iostream>
using namespace std;

int main() {
    cout << "I am writing a multi-line comment in this program";
    /*
    This is how
    you write a
    multi-line comment.
    */
    return 0;
}` },
      { title: 'Comments don\'t nest', note: 'A `/*` inside a multi-line comment is ignored, and the **first** `*/` ends the whole comment. Anything after it is code again, so a second `*/` would be an error.' },
    ]},
    { h: 'Keeping old versions of main', items: [
      'A program can have only **one** `main`. To keep an earlier version for your notes, comment it out, then write the new one below it.',
      { code: c`
#include <iostream>
using namespace std;

// int main() {
//     cout << "First try";
//     return 0;
// }

int main() {
    cout << "Second try";
    return 0;
}` },
      'Remove the `//` from the first version and run again: the program stops with "main() is written more than once".',
    ]},
    { h: 'Do you need using namespace std?', items: [
      'Everything in the standard library, such as `cout`, `cin` and `endl`, lives in a **namespace** called `std`. `using namespace std;` lets you leave the `std::` off. Without that line, you write the full name with `::`, the **scope resolution operator**.',
      { code: c`
#include <iostream>

int main() {
    std::cout << "Hello World" << std::endl;
    return 0;
}`, label: 'Without using namespace std' },
      { table: { head: ['With `using namespace std;`', 'Without it'], rows: [
        ['`cout << "Hi";`', '`std::cout << "Hi";`'],
        ['`cin >> age;`', '`std::cin >> age;`'],
        ['`endl`', '`std::endl`'],
      ]}},
      { title: 'So is it mandatory?', note: 'No, but if you leave it out you must write `std::` before every standard name. A real compiler rejects plain `cout` without it: "cout was not declared in this scope". Small programs use `using namespace std;` to keep things short.' },
    ]},
  ],
  terms: [
    ['Comment', 'A note for people that the compiler ignores.'],
    ['Single-line comment', '`// ...` comments out the rest of one line.'],
    ['Multi-line comment', '`/* ... */` comments out everything between the markers, across any number of lines.'],
    ['Namespace', 'A named group of names, so two libraries can each have a `print` without clashing.'],
    ['std', 'The namespace that holds the C++ standard library, including `cout`, `cin` and `endl`.'],
    ['Scope resolution operator', '`::`, as in `std::cout`: "the `cout` that belongs to `std`".'],
  ],
  quiz: [
    { q: 'What does the compiler do with a comment?', o: ['Ignores it', 'Prints it', 'Runs it last', 'Reports it as a warning'], a: 0 },
    { q: 'Which is a single-line comment?', o: ['// note', '/* note', '# note', '<!-- note -->'], a: 0, why: '`/*` needs a closing `*/`. `#` starts a preprocessor line such as `#include`.' },
    { q: 'What does this print?', code: c`
cout << "A";
// cout << "B";
/* cout << "C"; */
cout << "D";`, o: ['AD', 'ABCD', 'ABD', 'A'], a: 0 },
    { q: 'Without `using namespace std;`, how do you print?', o: ['std::cout << "Hi";', 'std.cout << "Hi";', 'cout::std << "Hi";', 'You can\'t print'], a: 0 },
    { q: 'How many `main` functions can one program have?', o: ['One', 'Two', 'As many as you like', 'None'], a: 0 },
  ],
  tasks: [
    { t: 'This program prints three lines. Comment out **one line** so it prints only lines one and three. Don\'t delete anything.', start: c`
#include <iostream>
using namespace std;

int main() {
    cout << "Line one" << endl;
    cout << "Line two" << endl;
    cout << "Line three" << endl;
    return 0;
}`, expect: c`
Line one
Line three`, hint: 'Put `//` at the start of the line that prints "Line two".', sol: c`
#include <iostream>
using namespace std;

int main() {
    cout << "Line one" << endl;
    // cout << "Line two" << endl;
    cout << "Line three" << endl;
    return 0;
}` },
    { t: 'Without adding `using namespace std;`, print `No shortcut needed.` and end the line.', start: c`
#include <iostream>

int main() {

    return 0;
}`, expect: 'No shortcut needed.', hint: 'Use `std::cout` and `std::endl`.', sol: c`
#include <iostream>

int main() {
    std::cout << "No shortcut needed." << std::endl;
    return 0;
}` },
  ],
  fileNotes: {
    'comments-in-cpp.cpp': 'Near the bottom, a `/*` comment contains a second `/*`. Comments don\'t nest: the inner `/*` is ignored and the first `*/` closes the whole comment, so the lines after it are back to `//` comments. It works here, but only because each of those lines starts with `//`.',
  },
},

/* ------------------------------------------------------------------ 03 */
{
  n: '03', slug: 'output-with-cout', title: 'Output with cout', group: 'Getting started',
  short: 'The << operator, new lines with \\n and endl, escape sequences and sums inside cout.',
  lede: '`cout` is how a C++ program talks to you. You push values into it with `<<`, one after another, and it prints them exactly as given.',
  sections: [
    { h: 'cout and the insertion operator', items: [
      '`<<` is the **insertion operator**: it inserts the value on its right into the output stream. The arrows point **towards** `cout`, the way the data flows. You can chain as many `<<` as you like in one statement.',
      { code: c`
#include <iostream>
using namespace std;

int main() {
    cout << "I am Thoufic.";
    cout << "I am 22 years old.";
    cout << "If you learn C++ from my repo, " << "leave a star.";
    return 0;
}` },
      'Run it: all three statements land on one line. `cout` never adds a new line by itself.',
      { title: 'Common mistake', note: '`cout >> "text";` is wrong: `>>` is the **extraction** operator, and it belongs to `cin`. Output flows into `cout`, so use `<<`.' },
    ]},
    { h: 'New lines: \\n and endl', items: [
      'There are two ways to end a line. `\\n` goes inside the quotes; `endl` is chained on with `<<`.',
      { code: c`
#include <iostream>
using namespace std;

int main() {
    cout << "Myself Thoufic.\nI am 22 years old.\n";
    cout << "This line ends with endl." << endl;
    cout << "So does this one." << endl;
    return 0;
}` },
      { table: { head: ['', '`\\n`', '`endl`'], rows: [
        ['Written', 'Inside a string: `"Hi\\n"`', 'After `<<`: `<< endl`'],
        ['Does', 'Starts a new line', 'Starts a new line **and** flushes the output straight to the screen'],
        ['Use it', 'Most of the time, especially in the middle of text', 'When you want a line shown right away, or for readability at the end of a statement'],
      ]}},
    ]},
    { h: 'Escape sequences', items: [
      'Some characters can\'t be typed straight into a string. A backslash starts an **escape sequence**: two characters that stand for one special character.',
      { sheet: 'Escape sequences', table: { head: ['Sequence', 'Means', 'Example', 'Prints'], rows: [
        ['`\\n`', 'New line', '`"a\\nb"`', 'a, then b on the next line'],
        ['`\\t`', 'Tab', '`"a\\tb"`', 'a, a tab gap, b'],
        ['`\\"`', 'Double quote', '`"say \\"hi\\""`', 'say "hi"'],
        ['`\\\'`', 'Single quote', '`\'\\\'\'`', '\''],
        ['`\\\\`', 'Backslash', '`"C:\\\\temp"`', 'C:\\temp'],
        ['`\\a`', 'Alert (bell)', '`"\\a"`', 'a beep on a real terminal, nothing here'],
      ]}},
      { code: c`
#include <iostream>
using namespace std;

int main() {
    cout << "I\tam\tThoufic.\n";
    cout << "\"This is how you print the double quotes\".\n";
    cout << "To print a backslash, write two: \\" << endl;
    cout << "This shows \\n instead of starting a new line." << endl;
    return 0;
}` },
    ]},
    { h: 'Maths inside cout', items: [
      'Anything in double quotes is printed as text. Leave the quotes off a calculation and C++ works it out first, then prints the answer.',
      { code: c`
#include <iostream>
using namespace std;

int main() {
    cout << "2026 - 2004" << endl;   // text
    cout << 2026 - 2004 << endl;     // a number: 22
    cout << "I am " << 2026 - 2004 << " years old." << endl;
    cout << "7 x 8 = " << 7 * 8 << endl;
    return 0;
}` },
      { title: 'Spaces', note: 'Spaces inside the quotes are printed. Spaces around `<<` are not, so `"I am" << 22` prints `I am22`. Put the space inside the string: `"I am "`.' },
    ]},
  ],
  terms: [
    ['Insertion operator', '`<<`: sends the value on its right into an output stream such as `cout`.'],
    ['Chaining', 'Using several `<<` in one statement: `cout << "a" << 1 << endl;`.'],
    ['endl', 'End line: starts a new line and flushes the output to the screen.'],
    ['Escape sequence', 'A backslash and a character that together stand for one special character, such as `\\n` or `\\t`.'],
    ['String literal', 'Text in double quotes, printed exactly as written.'],
    ['Flush', 'Push any waiting output to the screen right away.'],
  ],
  quiz: [
    { q: 'What does this print?', code: c`cout << "5 + 3";`, o: ['5 + 3', '8', '53', 'An error'], a: 0, why: 'In quotes it is text, printed as written.' },
    { q: 'What does this print?', code: c`cout << 5 + 3;`, o: ['8', '5 + 3', '53', 'An error'], a: 0, why: 'Without quotes it is a calculation.' },
    { q: 'Which statement is wrong?', o: ['cout >> "Hi";', 'cout << "Hi";', 'cout << "Hi" << endl;', 'cout << "Hi\\n";'], a: 0, why: '`>>` is for reading with `cin`. `cout` takes `<<`.' },
    { q: 'Which escape sequence prints a tab?', o: ['\\t', '\\n', '/t', '\\tab'], a: 0 },
    { q: 'How many lines does this print?', code: c`cout << "a" << endl << "b\n" << "c";`, o: ['3', '1', '2', '4'], a: 0, why: '`endl` ends line one, `\\n` ends line two, and `c` sits on line three.' },
    { q: 'How do you print a double quote inside a string?', o: ['\\"', '""', '\'"\'', '\\q'], a: 0 },
  ],
  tasks: [
    { t: 'Print the two lines below. Each gap is a tab: use `\\t`.', start: c`
#include <iostream>
using namespace std;

int main() {

    return 0;
}`, expect: c`
Name:	Thoufic
Course:	C++`, hint: 'Write `\\t` after each colon and `\\n` or `endl` between the lines.', sol: c`
#include <iostream>
using namespace std;

int main() {
    cout << "Name:\tThoufic\nCourse:\tC++";
    return 0;
}` },
    { t: 'Print exactly `He said, "C++ is fast."` including the double quotes.', start: c`
#include <iostream>
using namespace std;

int main() {

    return 0;
}`, expect: 'He said, "C++ is fast."', hint: 'Each `"` inside the text needs a backslash before it: `\\"`.', sol: c`
#include <iostream>
using namespace std;

int main() {
    cout << "He said, \"C++ is fast.\"";
    return 0;
}` },
    { t: 'Print `12 x 12 = 144`. Let C++ do the multiplication: write `12 * 12` outside the quotes.', start: c`
#include <iostream>
using namespace std;

int main() {

    return 0;
}`, expect: '12 x 12 = 144', sol: c`
#include <iostream>
using namespace std;

int main() {
    cout << "12 x 12 = " << 12 * 12;
    return 0;
}` },
  ],
  fileNotes: {
    'output-format.cpp': 'The first, commented-out `main` uses `cout >> "I am Thoufic.";`. That is the classic mix-up: `>>` belongs to `cin`. Further down, `\\a` rings the terminal bell on a real computer; a browser has no bell, so here it prints nothing.',
  },
},

/* ------------------------------------------------------------------ 04 */
{
  n: '04', slug: 'variables-and-constants', title: 'Variables and constants', group: 'Storing data',
  short: 'Declaring, initialising and updating variables, naming rules, and const.',
  lede: 'A variable is a labelled container for data. In C++ you decide what kind of data each container holds when you create it, and that type never changes.',
  sections: [
    { h: 'What a variable is', items: [
      'Every variable has three parts: a **data type** (what kind of data it holds), an **identifier** (its name, the label on the container) and a **value**.',
      { table: { head: ['In `int age = 22;`', 'Part'], rows: [
        ['`int`', 'Data type: a whole number'],
        ['`age`', 'Identifier: the name you use to reach it'],
        ['`22`', 'Value: what is stored inside'],
      ]}},
    ]},
    { h: 'Declare, initialise, update', items: [
      'A **declaration** creates the variable. **Initialisation** gives it its first value. Assigning again later **updates** it: the old value is gone.',
      { code: c`
#include <iostream>
using namespace std;

int main() {
    int age;      // declaration
    age = 22;     // initialisation
    age = 21;     // update: 22 is replaced
    cout << "age : " << age << endl;

    int year = 2004;   // declaration and initialisation in one line
    cout << "My birth year is " << year << endl;
    return 0;
}` },
      'You can declare several variables of the same type in one line, separated by commas, and even use earlier ones to set later ones.',
      { code: c`
#include <iostream>
using namespace std;

int main() {
    int num1 = 1, num2 = 2, sum = num1 + num2;
    cout << "sum : " << sum << endl;
    return 0;
}` },
      { title: 'Give it a value first', note: 'A declared but unset variable holds whatever happened to be in that memory, called a **garbage value**. Always initialise before you read it.' },
    ]},
    { h: 'Naming rules', items: [
      'An **identifier** is a name you choose for a variable or function.',
      { sheet: 'Identifier rules', table: { head: ['Rule', 'Valid', 'Not valid'], rows: [
        ['Letters, digits and underscores only', '`abc123_`', '`my-age`, `price$`, `a*b`'],
        ['Must not start with a digit', '`_age`, `age2`', '`2age`'],
        ['No spaces: use an underscore', '`birth_year`', '`birth year`'],
        ['Can\'t be a keyword', '`total`', '`int`, `return`, `class`'],
        ['Case sensitive', '`abc123` and `ABC123` are two variables', ''],
      ]}},
      '**Keywords** are reserved words with a special meaning to the compiler, such as `int`, `float`, `return`, `const` and `using`. Choose **meaningful** names: `price` beats `p`, and `total_marks` beats `x`.',
      { code: c`
#include <iostream>
using namespace std;

int main() {
    int age = 22, Age = 45, _age = 67;
    cout << "age : " << age << endl;
    cout << "Age : " << Age << endl;
    cout << "_age : " << _age << endl;
    return 0;
}` },
    ]},
    { h: 'Constants', items: [
      'Put `const` in front of a declaration and the value can never change. Use it for values that are fixed by nature: a date of birth, the pull of gravity, the speed of light, the mass of an electron. Constant names are often written in capitals.',
      { code: c`
#include <iostream>
using namespace std;

int main() {
    const int dob = 2004;
    const float GRAVITY = 9.81;
    cout << "Born in " << dob << endl;
    cout << "Gravity is " << GRAVITY << " m/s squared" << endl;
    // dob = 2005;   // remove the // and run: dob is read-only
    return 0;
}` },
      { title: 'Two rules', note: 'A constant must get its value **on the line that declares it**: `const int dob;` followed by `dob = 2004;` is an error. And any later line that changes it, such as `dob = 2005;`, stops the compiler with "assignment of read-only variable".' },
    ]},
  ],
  terms: [
    ['Variable', 'A named container in memory that holds one value of a fixed type.'],
    ['Data type', 'The kind of data a variable holds, such as `int` or `float`.'],
    ['Identifier', 'The name you give a variable or function.'],
    ['Declaration', 'Creating a variable: `int age;`.'],
    ['Initialisation', 'Giving a variable its first value: `age = 22;` or `int age = 22;`.'],
    ['Garbage value', 'The leftover, unpredictable content of a variable that was declared but never given a value.'],
    ['Keyword', 'A reserved word with a special meaning, such as `int` or `return`. It can\'t be used as a name.'],
    ['Constant', 'A variable declared with `const`: it must be initialised at once and can never change.'],
    ['Case sensitive', 'Upper and lower case letters count as different: `age` and `Age` are two names.'],
  ],
  quiz: [
    { q: 'Which is a valid identifier?', o: ['birth_year', '2year', 'birth year', 'float'], a: 0, why: 'Names can\'t start with a digit, contain spaces, or be a keyword.' },
    { q: 'What does this print?', code: c`
int age;
age = 22;
age = 21;
cout << age;`, o: ['21', '22', '2221', '43'], a: 0, why: 'Assigning again replaces the old value.' },
    { q: 'What happens here?', code: c`
const int dob = 2004;
dob = 2005;`, o: ['The compiler stops with an error', 'dob becomes 2005', 'dob stays 2004 silently', 'It prints a warning and continues'], a: 0 },
    { q: 'Are `total` and `Total` the same variable?', o: ['No, C++ is case sensitive', 'Yes', 'Only for int variables', 'Only inside main'], a: 0 },
    { q: 'Which line is an error?', o: ['const int max;', 'const int max = 10;', 'int max;', 'int max = 10;'], a: 0, why: 'A constant has to get its value where it is declared.' },
    { q: 'What does this print?', code: c`
int a = 4, b = a * 2, c = a + b;
cout << c;`, o: ['12', '8', '4', '6'], a: 0, why: '`b` is 8, so `c` is 4 + 8.' },
  ],
  tasks: [
    { t: 'Declare `num1` as 15 and `num2` as 27, store their sum in `sum`, and print `sum : 42`.', start: c`
#include <iostream>
using namespace std;

int main() {

    return 0;
}`, expect: 'sum : 42', sol: c`
#include <iostream>
using namespace std;

int main() {
    int num1 = 15, num2 = 27;
    int sum = num1 + num2;
    cout << "sum : " << sum;
    return 0;
}` },
    { t: 'Make `year` a constant set to 2026 and `birth` a normal variable set to 2004. Print `Age : 22` by subtracting them.', start: c`
#include <iostream>
using namespace std;

int main() {

    return 0;
}`, expect: 'Age : 22', sol: c`
#include <iostream>
using namespace std;

int main() {
    const int year = 2026;
    int birth = 2004;
    cout << "Age : " << year - birth;
    return 0;
}` },
    { t: 'This program won\'t run. Fix it **without** changing the first line inside `main`, so it prints `Score : 100`.', start: c`
#include <iostream>
using namespace std;

int main() {
    const int score = 90;
    score = 100;
    cout << "Score : " << score;
    return 0;
}`, expect: 'Score : 100', hint: 'A `const` can\'t change. Use a second, normal variable for the new score.', sol: c`
#include <iostream>
using namespace std;

int main() {
    const int score = 90;
    int newScore = 100;
    cout << "Score : " << newScore;
    return 0;
}` },
  ],
  fileNotes: {
    'variables.cpp': 'The active `main` has no `return 0;`. That is allowed for `main` only: if it reaches the closing `}`, C++ returns 0 for you. Every other function that promises a value must `return` one.',
  },
},

/* ------------------------------------------------------------------ 05 */
{
  n: '05', slug: 'data-types-and-input', title: 'Data types and input', group: 'Storing data',
  short: 'int, float, double, char, bool and string, precision with iomanip, typecasting, and cin.',
  lede: 'The data type decides what a variable can hold and how much memory it takes. Pick the type that fits the data: whole numbers, decimals, single characters, true or false, or text.',
  sections: [
    { h: 'The basic types', items: [
      { sheet: 'Data types', table: { head: ['Type', 'Holds', 'Example', 'Size'], rows: [
        ['`int`', 'Whole numbers: positive, negative or 0', '`24`, `-56`, `0`', '4 bytes'],
        ['`float`', 'Decimals, about 7 digits of precision', '`3.14`, `9.81`', '4 bytes'],
        ['`double`', 'Decimals, about 15 digits of precision', '`3.1415161718`', '8 bytes'],
        ['`char`', 'One character, in single quotes', '`\'M\'`, `\'7\'`, `\'@\'`', '1 byte'],
        ['`bool`', '`true` or `false`, printed as 1 or 0', '`true`', '1 byte'],
        ['`string`', 'Text, in double quotes. Needs `#include <string>`', '`"Hi Hi Hi"`', 'varies'],
      ]}},
      { code: c`
#include <iostream>
#include <string>
using namespace std;

int main() {
    int age = 22;
    float cgpa = 8.75;
    double pi = 3.1415161718;
    char gender = 'M';
    bool isAdult = true;
    string greeting = "Hi Hi Hi";

    cout << "age : " << age << endl;
    cout << "cgpa : " << cgpa << endl;
    cout << "pi : " << pi << endl;
    cout << "gender : " << gender << endl;
    cout << "isAdult : " << isAdult << endl;
    cout << greeting << endl;
    return 0;
}` },
      'Notice two things in the output: `pi` prints as `3.14152`, and `isAdult` prints as `1`. The next sections explain both.',
    ]},
    { h: 'float, double and precision', items: [
      'By default, `cout` shows a decimal with **6 significant digits**, whether it is a `float` or a `double`. So `3.1415161718` prints as `3.14152` either way.',
      'To see more, use `fixed` and `setprecision(n)` from the `<iomanip>` (input/output manipulation) header. `fixed` means "n digits after the decimal point". Now the difference shows: a `float` only stored about 7 correct digits, and the rest is noise.',
      { code: c`
#include <iostream>
#include <iomanip>
using namespace std;

int main() {
    float  pf = 3.1415161718;
    double pd = 3.1415161718;

    cout << "default  float : " << pf << endl;
    cout << "default  double: " << pd << endl;

    cout << fixed << setprecision(10);
    cout << "10 places float : " << pf << endl;
    cout << "10 places double: " << pd << endl;
    return 0;
}` },
      { title: 'Which one?', note: 'Use `double` for long or precise decimal numbers, such as scientific values. `float` is fine for something like a CGPA. Once set, `fixed` and `setprecision` stay in effect for every later number.' },
    ]},
    { h: 'Typecasting', items: [
      'If you store a value in a variable of a different type, C++ converts it. Putting a decimal into an `int` **drops** everything after the point. It doesn\'t round.',
      { code: c`
#include <iostream>
using namespace std;

int main() {
    int age = 24.5;
    int marks = 99.99;
    double half = 7 / 2;     // int / int is still a whole number
    double exact = 7 / 2.0;  // one decimal makes the result decimal
    cout << "age : " << age << endl;
    cout << "marks : " << marks << endl;
    cout << "half : " << half << endl;
    cout << "exact : " << exact << endl;
    return 0;
}` },
    ]},
    { h: 'bool and char', items: [
      'A `bool` holds `true` or `false`, and `cout` prints them as `1` and `0`. A `char` holds a single character in **single quotes**. Behind the scenes each character is stored as a number, its **ASCII** code: `A` is 65 and `a` is 97.',
      { code: c`
#include <iostream>
using namespace std;

int main() {
    bool isAdult = true, isMinor = false;
    cout << isAdult << " " << isMinor << endl;

    char upper = 'A', lower = 'a', symbol = '#';
    cout << upper << " is " << (int)upper << endl;
    cout << lower << " is " << (int)lower << endl;
    cout << symbol << " is " << (int)symbol << endl;
    return 0;
}` },
      { sheet: 'ASCII codes to know', table: { head: ['Characters', 'Codes'], rows: [
        ['`\'0\'` to `\'9\'`', '48 to 57'],
        ['`\'A\'` to `\'Z\'`', '65 to 90'],
        ['`\'a\'` to `\'z\'`', '97 to 122'],
        ['space', '32'],
      ]}},
      { title: 'Quotes matter', note: '`\'M\'` in single quotes is one `char`. `"M"` in double quotes is a string. `(int)upper` is a typecast: it shows the number stored for the character.' },
    ]},
    { h: 'string', items: [
      'A `string` holds text. It isn\'t one of the built-in primary types: it comes from the standard library, so add `#include <string>`.',
      { code: c`
#include <iostream>
#include <string>
using namespace std;

int main() {
    string name = "Thoufic";
    string city = "Chennai";
    cout << name << " lives in " << city << "." << endl;
    cout << "The name has " << name.length() << " letters." << endl;
    return 0;
}` },
    ]},
    { h: 'Input with cin', items: [
      '`cin` (**c**haracter **in**put) reads what the user types. It uses `>>`, the **extraction operator**: the arrows point from `cin` into your variable. `cin` reads the right kind of value for the variable: a whole number for an `int`, a decimal for a `float`, one word for a `string`.',
      { code: c`
#include <iostream>
using namespace std;

int main() {
    int age;
    float cgpa;
    cout << "Enter your age : ";
    cin >> age;
    cout << "Enter your CGPA : ";
    cin >> cgpa;
    cout << "Age : " << age << ", CGPA : " << cgpa << endl;
    return 0;
}`, input: '22 8.75' },
      'On this site, type everything the program reads into the **Input** box before you press Run, separated by spaces or new lines. Change `22 8.75` and run it again.',
      { sheet: 'cout and cin', table: { head: ['', 'Output', 'Input'], rows: [
        ['Object', '`cout`', '`cin`'],
        ['Operator', '`<<` insertion', '`>>` extraction'],
        ['Example', '`cout << age;`', '`cin >> age;`'],
        ['Chained', '`cout << a << b;`', '`cin >> a >> b;`'],
      ]}},
      { title: 'Good to know', note: '`cin >>` stops at the first space, so it reads one word. To read a whole line with spaces, use `getline(cin, name);`.' },
    ]},
  ],
  terms: [
    ['int', 'A whole number: positive, negative or zero. 4 bytes.'],
    ['float', 'A decimal number with about 7 digits of precision. 4 bytes.'],
    ['double', 'A decimal number with about 15 digits of precision. 8 bytes.'],
    ['char', 'A single character in single quotes, stored as its ASCII code. 1 byte.'],
    ['bool', '`true` or `false`, printed as 1 or 0.'],
    ['string', 'Text in double quotes, from the `<string>` library.'],
    ['ASCII', 'The table of numbers computers use for characters: `A` is 65, `a` is 97.'],
    ['Precision', 'How many digits of a decimal number are stored or shown.'],
    ['iomanip', 'Input/output manipulation header: `fixed`, `setprecision`, `setw`.'],
    ['Typecasting', 'Converting a value from one type to another, such as a `float` into an `int`, which drops the decimal part.'],
    ['cin', 'Character input: reads what the user types, used with `>>`.'],
    ['Extraction operator', '`>>`: takes a value out of an input stream such as `cin` and stores it in a variable.'],
  ],
  quiz: [
    { q: 'What does this print?', code: c`
float pi = 3.1415161718;
cout << pi;`, o: ['3.14152', '3.1415161718', '3.14', '3'], a: 0, why: '`cout` shows 6 significant digits by default.' },
    { q: 'What is stored in `x`?', code: c`int x = 9.99;`, o: ['9', '10', '9.99', 'An error'], a: 0, why: 'Converting to `int` drops the decimal part. It doesn\'t round.' },
    { q: 'What does `cout << true;` print?', o: ['1', 'true', 'True', '0'], a: 0 },
    { q: 'What is the ASCII code of `\'a\'`?', o: ['97', '65', '1', '32'], a: 0 },
    { q: 'Which header gives you `setprecision`?', o: ['iomanip', 'iostream', 'string', 'cmath'], a: 0 },
    { q: 'Which line reads a number into `age`?', o: ['cin >> age;', 'cin << age;', 'cout >> age;', 'cin(age);'], a: 0, why: 'Data flows out of `cin` into the variable, so the arrows point at `age`.' },
    { q: 'Which type would you choose for a very precise scientific value?', o: ['double', 'float', 'int', 'char'], a: 0 },
    { q: 'Which is a valid char?', o: ['\'M\'', '"M"', '\'Male\'', 'M'], a: 0, why: 'A `char` is exactly one character in single quotes.' },
  ],
  tasks: [
    { t: 'Read a CGPA into a `float` and print `Your CGPA is : ` followed by it. The Input box already holds `8.75`.', input: '8.75', start: c`
#include <iostream>
using namespace std;

int main() {
    float cgpa;

    return 0;
}`, expect: 'Your CGPA is : 8.75', hint: 'Read with `cin >> cgpa;`, then print. Don\'t print a prompt, or it becomes part of the output.', sol: c`
#include <iostream>
using namespace std;

int main() {
    float cgpa;
    cin >> cgpa;
    cout << "Your CGPA is : " << cgpa;
    return 0;
}` },
    { t: 'Read two whole numbers and print their sum in the form `12 + 30 = 42`.', input: '12 30', start: c`
#include <iostream>
using namespace std;

int main() {

    return 0;
}`, expect: '12 + 30 = 42', sol: c`
#include <iostream>
using namespace std;

int main() {
    int a, b;
    cin >> a >> b;
    cout << a << " + " << b << " = " << a + b;
    return 0;
}` },
    { t: 'Store `3.14159265358979` in a `double` and print it with exactly 3 digits after the decimal point: `3.142`.', start: c`
#include <iostream>
#include <iomanip>
using namespace std;

int main() {

    return 0;
}`, expect: '3.142', hint: 'Use `cout << fixed << setprecision(3)` before printing the number.', sol: c`
#include <iostream>
#include <iomanip>
using namespace std;

int main() {
    double pi = 3.14159265358979;
    cout << fixed << setprecision(3) << pi;
    return 0;
}` },
    { t: 'Store the character `Z` in a `char` and print `Z = 90`, getting 90 from the character itself.', start: c`
#include <iostream>
using namespace std;

int main() {

    return 0;
}`, expect: 'Z = 90', hint: '`(int)letter` gives the ASCII code of `letter`.', sol: c`
#include <iostream>
using namespace std;

int main() {
    char letter = 'Z';
    cout << letter << " = " << (int)letter;
    return 0;
}` },
  ],
  inputs: {
    'exercise-float-cgpa.cpp': '8.75',
  },
  fileNotes: {
    'data-types.cpp': 'Two things in the commented-out experiments. The `bool` example has a typo, `cout<<isAdult,,endl;`: it should be `<<` twice, and `,,` is a syntax error. And the note under the `double` example says both types show five digits; it is actually 6 **significant** digits (`3.14152`) for both, and the difference only shows once you add `fixed << setprecision(10)`.',
  },
},
];
