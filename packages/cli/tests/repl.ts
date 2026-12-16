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
