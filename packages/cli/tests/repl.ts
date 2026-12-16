import { stripVTControlCharacters } from 'node:util';
import test from 'ava';
import { createTestDirectory, run } from './_run.ts';

test('REPL keeps bindings and the last result until the session is cleared', async (t) => {
    const result = await run(['repl'], {
        home: await createTestDirectory(t),
        lines: ['let x = 40', 'x + 2', '$ + 1', '.clear', '$', 'x'],
    });
    t.is(result.code, 0);
    t.is(result.stderr, '');
    const output = stripVTControlCharacters(result.stdout);
    t.regex(output, /> 40\n> 42\n> 43\n/u);
    t.regex(output, /> nil\n> .*Global variable 'x' is not defined/u);
});

test('REPL resumes an incomplete expression and makes declared modules available', async (t) => {
    const result = await run(['repl'], {
        home: await createTestDirectory(t),
        lines: ['[1,', '2]', 'mod m { pub let x = 9; }', 'm.x'],
    });
    t.is(result.code, 0);
    t.is(result.stderr, '');
    const output = stripVTControlCharacters(result.stdout);
    t.regex(output, /\[1, 2\]\n/u);
    t.regex(output, /<module m> \(x: 9\)\n> 9\n/u);
});

test('the default REPL keeps named functions and echoes the last result including declarations', async (t) => {
    const result = await run([], {
        home: await createTestDirectory(t),
        lines: [
            'let a = 12',
            'fn x {',
            'it is 12',
            '}',
            'x(a)',
            'x(13)',
            'let b = 7',
            '$',
            'fn twice(n) { n * 2 }',
            '$(b)',
        ],
    });
    t.is(result.code, 0);
    t.is(result.stderr, '');
    const output = stripVTControlCharacters(result.stdout);
    t.regex(output, /> 12\n> (?:\| |\.\.\. ){2}<function x>\n> true\n> false\n> 7\n> 7\n> <function twice>\n> 14\n/u);
});

test('printing a module does not call exported functions or fail on uninitialized fields', async (t) => {
    const result = await run(['repl'], {
        home: await createTestDirectory(t),
        lines: [
            'let mut n = 0',
            'mod m { pub fn valueOf() { n += 1; n } }',
            'm',
            'n',
            'm.valueOf()',
            'mod q { pub let x = { return 2; }; }',
            'q',
            'n',
        ],
    });
    t.is(result.code, 0);
    t.is(result.stderr, '');
    const output = stripVTControlCharacters(result.stdout);
    t.regex(output, /(?:> <module m> \(valueOf: <function valueOf>\)\n){2}> 0\n> 1\n/u);
    t.regex(output, /> 2\n> <module q> \(x: <uninitialized>\)\n> 1\n/u);
});

test('REPL retains executed writes but discards failed declarations and keeps the previous echo', async (t) => {
    const result = await run(['repl'], {
        home: await createTestDirectory(t),
        lines: [
            'let mut n = 0',
            'fn inc() { n += 1; n }',
            'inc()',
            'n += 10',
            '$',
            'n += 1; let lost = 2; missing()',
            '$',
            'n',
            'lost',
            'inc()',
            '.clear',
            '$',
            'inc()',
        ],
    });
    t.is(result.code, 0);
    t.is(result.stderr, '');
    const output = stripVTControlCharacters(result.stdout);
    t.regex(output, /> 1\n> 11\n> 11\n> .*Global variable 'missing' is not defined\.\n> 11\n> 12\n/u);
    t.regex(output, /Global variable 'lost' is not defined\.\n> 13\n/u);
    t.regex(output, /> nil\n> .*Global variable 'inc' is not defined/u);
});

test('REPL distinguishes incomplete input from syntax errors, and .break cancels only pending input', async (t) => {
    const result = await run(['repl'], {
        home: await createTestDirectory(t),
        lines: [
            'let n =',
            '40 // comment',
            'n +',
            '2',
            'let broken = ;',
            '$',
            'fn unfinished {',
            '.break',
            'n',
            '/* comment',
            '*/',
            '"sum=$(n +',
            '3)"',
        ],
    });
    t.is(result.code, 0);
    t.is(result.stderr, '');
    const output = stripVTControlCharacters(result.stdout);
    t.regex(output, /40\n> (?:\| |\.\.\. )42\n> .*CompileError/u);
    t.regex(output, /ExpressionExpected\(REPL\d+:1:13\).*\n> 42\n/u);
    t.regex(output, /> 40\n> (?:\| |\.\.\. )> (?:\| |\.\.\. )'sum=43'\n/u);
});
