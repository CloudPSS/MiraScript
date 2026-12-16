import { stripVTControlCharacters } from 'node:util';
import test from 'ava';
import { run } from './_run.ts';

test('shows help for language and standard library topics', async (t) => {
    const keyword = await run(['man', 'if']);
    t.is(keyword.code, 0);
    t.snapshot(keyword.stdout);
    t.is(keyword.stderr, '');

    const library = await run(['man', 'matrix.add']);
    t.is(library.code, 0);
    t.snapshot(library.stdout);
    t.is(library.stderr, '');
    t.deepEqual(await run(['man', 'lib.matrix.add']), library);
});

test.serial('lists operators and describes an individual operator with examples', async (t) => {
    const index = await run(['man', 'operators']);
    t.is(index.code, 0);
    t.regex(stripVTControlCharacters(index.stdout), /^ +&& +`&&`/m);
    t.is(index.stderr, '');

    const topic = await run(['man', '&&']);
    t.is(topic.code, 0);
    t.regex(topic.stdout, /^`&&`/);
    t.regex(topic.stdout, /false && /);
    t.is(topic.stderr, '');
});

test.serial('distinguishes modules and constants in the library index and their help pages', async (t) => {
    const index = await run(['man', 'libraries']);
    t.is(index.code, 0);
    const text = stripVTControlCharacters(index.stdout);
    t.regex(text, /^ +PI +圆周率/m);
    t.regex(text, /^ +matrix +模块 matrix/m);
    t.is(index.stderr, '');

    const matrix = await run(['man', 'matrix']);
    t.is(matrix.code, 0);
    const members = stripVTControlCharacters(matrix.stdout);
    t.regex(members, /^mod matrix \{/);
    t.regex(members, /^ +invert +矩阵求逆/m);
    t.is(matrix.stderr, '');

    const constant = await run(['man', 'lib.PI']);
    t.is(constant.code, 0);
    t.regex(stripVTControlCharacters(constant.stdout), /^let PI = 3\.141592653589793;$/m);
    t.is(constant.stderr, '');
});

test('shows help for meta topics', async (t) => {
    const result = await run(['man', 'keywords']);
    t.is(result.code, 0);
    t.snapshot(result.stdout);
    t.is(result.stderr, '');
});

test('rejects an unknown topic', async (t) => {
    const result = await run(['man', 'definitely-not-a-topic']);
    t.not(result.code, 0);
    t.snapshot(result.stderr);
    t.is(result.stdout, '');
});
