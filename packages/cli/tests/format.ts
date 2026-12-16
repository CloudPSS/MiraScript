import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'ava';
import { createTestDirectory, run } from './_run.ts';

test('includes the source text in diagnostic messages', async (t) => {
    const result = await run(['format', '-'], 'let s = "中文";\r\n"🌍" + a.01');
    t.is(result.code, 1);
    t.regex(result.stderr, /\[01\]/);
});

test('formats stdin with width options and reports syntax errors', async (t) => {
    const formatted = await run(['format', '--line-width', '12', '-'], 'let x=[1,2,3,4];');
    t.is(formatted.code, 0);
    t.regex(formatted.stdout, /let x = \[\n {2}1,/);

    const invalid = await run(['format', '-'], 'let x=[1,2,;');
    t.is(invalid.code, 1);
    t.regex(invalid.stderr, /格式化失败/);

    const empty = await run(['format', '-']);
    t.is(empty.code, 0);
    t.is(empty.stdout, '\n');

    const singleLine = await run(['format', '-'], '  \n  \n[1,2]\n  \n');
    t.is(singleLine.code, 0);
    t.is(singleLine.stdout, '[1, 2]');
});

test('check and write use deterministic exit codes', async (t) => {
    const file = path.join(await createTestDirectory(t), 'input.mira');
    await writeFile(file, 'let x=[1,2,3,4];');
    const check = await run(['format', '--check', file]);
    t.deepEqual(check, { code: 1, stdout: '', stderr: `需要格式化: ${file}\n` });
    t.is(await readFile(file, 'utf8'), 'let x=[1,2,3,4];');
    t.is((await run(['format', '--write', file])).code, 0);
    t.is((await run(['format', '--check', file])).code, 0);
    t.is(await readFile(file, 'utf8'), 'let x = [1, 2, 3, 4];');
});

test('rejects invalid argument combinations and unmatched globs', async (t) => {
    t.is((await run(['format', '--write', '--check', 'missing.mira'])).code, 2);
    t.is((await run(['format', 'definitely-not-present-*.mira'])).code, 2);
    t.is((await run(['format', '--check', '-'])).code, 2);
    t.is((await run(['format', '-', 'input.mira'])).code, 2);
});

test('infers template mode from the file extension and permits an explicit override', async (t) => {
    const file = path.join(await createTestDirectory(t), 'input.miratpl');
    await writeFile(file, 'Hello, $("World")!');
    const inferred = await run(['format', file]);
    t.is(inferred.code, 0);
    t.is(inferred.stdout, 'Hello, $("World")!');

    t.is((await run(['format', '--write', file])).code, 0);
    t.is(await readFile(file, 'utf8'), 'Hello, $("World")!');
    t.is((await run(['format', '--check', file])).code, 0);

    const overridden = await run(['format', '--no-template', file]);
    t.is(overridden.code, 1);
    t.regex(overridden.stderr, /格式化失败/);
});

test.serial('previews overlapping globs once per file in sorted order without writing', async (t) => {
    const directory = await createTestDirectory(t);
    const script = path.join(directory, 'a.mira');
    const template = path.join(directory, 'b.miratpl');
    await writeFile(script, '1+2');
    await writeFile(template, 'Hello, $(1+2)!');
    const preview = await run(['format', template, path.join(directory, '*.mira*')]);
    t.is(preview.code, 0);
    t.is(preview.stdout, `// File: ${script}\n1 + 2\n// File: ${template}\nHello, $(1 + 2)!`);
    t.is(preview.stderr, '');
    t.is(await readFile(script, 'utf8'), '1+2');
    t.is(await readFile(template, 'utf8'), 'Hello, $(1+2)!');
});

test.serial('write leaves invalid files untouched and still formats later files', async (t) => {
    const directory = await createTestDirectory(t);
    const invalid = path.join(directory, 'bad.mira');
    const valid = path.join(directory, 'good.mira');
    await writeFile(invalid, 'let = ;');
    await writeFile(valid, '1+2');
    const result = await run(['format', '--write', invalid, valid]);
    t.is(result.code, 1);
    t.is(result.stdout, '');
    t.true(result.stderr.includes(`格式化失败: ${invalid}`));
    t.true(result.stderr.includes(`已格式化: ${valid}`));
    t.is(await readFile(invalid, 'utf8'), 'let = ;');
    t.is(await readFile(valid, 'utf8'), '1 + 2');
});

test('formats multiple interpolations after an emoji in a stdin template', async (t) => {
    const result = await run(['format', '--template', '-'], '🌍 $(1+2), $(3+4)!');
    t.deepEqual(result, { code: 0, stdout: '🌍 $(1 + 2), $(3 + 4)!', stderr: '' });
});

test.serial('respects indentation settings for wrapped lines', async (t) => {
    for (const [option, indent] of [
        [['--tab-size', '4'], '    '],
        [['--use-tabs'], '\t'],
    ] as const) {
        const result = await run(['format', '--line-width', '12', ...option, '-'], 'let x=[1,2,3,4];');
        t.is(result.code, 0);
        t.is(result.stdout, `let x = [\n${indent}1,\n${indent}2,\n${indent}3,\n${indent}4,\n];\n`);
        t.is(result.stderr, '');
    }
});

test.serial('rejects non-positive or fractional formatting widths', async (t) => {
    for (const [name, value] of [
        ['--line-width', '0'],
        ['--tab-size', '1.5'],
    ] as const) {
        const result = await run(['format', name, value, '-']);
        t.is(result.code, 1);
        t.is(result.stdout, '');
        t.true(result.stderr.includes(name));
        t.regex(result.stderr, /必须是正整数/);
    }
});
