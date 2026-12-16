import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import test from 'ava';
import { createTestDirectory, run } from './_run.ts';

test('runs inline scripts and templates', async (t) => {
    const script = await run(['run', '--eval', '1 + 2']);
    t.is(script.code, 0);
    t.snapshot(script.stdout);
    t.is(script.stderr, '');

    const template = await run(['run', '--template', '--eval', 'Hello, $(name)!', '--variable', "name='Mira'"]);
    t.is(template.code, 0);
    t.is(template.stdout, 'Hello, Mira!\n');
    t.is(template.stderr, '');
});

test('keeps nil variable values and falls back to text for invalid expressions', async (t) => {
    const result = await run(['run', '-v', 'x=nil', '-v', 'y=1+', '-t', '--eval', '$(type(x))/$(y)']);
    t.is(result.code, 0);
    t.is(result.stdout, 'nil/1+\n');
    t.is(result.stderr, '');
});

test('runs scripts from stdin', async (t) => {
    const script = await run(['run', '-'], '1 + 2');
    t.is(script.code, 0);
    t.snapshot(script.stdout);
    t.is(script.stderr, '');
});

test('runs script file', async (t) => {
    const p = path.join(await createTestDirectory(t), 'script.mira');
    await writeFile(p, '1 + 2');
    const script = await run(['run', p]);
    t.is(script.code, 0);
    t.snapshot(script.stdout);
    t.is(script.stderr, '');
});

test('evaluates repeated variables and preserves equals signs in stdin templates', async (t) => {
    const result = await run(
        ['run', '-t', '-v', 'flag', '-v', 'count=0', '-v', 'count = 2 + 3', '-v', 'label="a=b"', '-'],
        '$flag/$count/$label',
    );
    t.deepEqual(result, { code: 0, stdout: 'true/5/a=b\n', stderr: '' });
});

test.serial('prints nested values with escaped strings when timeouts are disabled', async (t) => {
    const result = await run(['run', '--timeout', '0', '-e', '(ok: true, items: [nil, "a\\nb"])']);
    t.is(result.code, 0);
    t.is(stripVTControlCharacters(result.stdout), "(ok: true, items: [nil, 'a\\nb'])\n");
    t.is(result.stderr, '');
});

test.serial('the default command infers templates and --no-template forces script mode', async (t) => {
    const file = path.join(await createTestDirectory(t), 'input.miratpl');
    await writeFile(file, '1+2');
    t.deepEqual(await run([file]), { code: 0, stdout: '1+2\n', stderr: '' });

    const script = await run(['run', '--no-template', file]);
    t.is(script.code, 0);
    t.is(stripVTControlCharacters(script.stdout), '3\n');
    t.is(script.stderr, '');
});

test.serial('distinguishes missing script files from directories', async (t) => {
    const directory = await createTestDirectory(t);
    const missing = path.join(directory, 'missing.mira');
    t.deepEqual(await run(['run', missing]), { code: 2, stdout: '', stderr: `脚本文件不存在: ${missing}\n` });
    t.deepEqual(await run(['run', directory]), { code: 2, stdout: '', stderr: `脚本路径不是文件: ${directory}\n` });
});

test.serial('rejects conflicting input sources and negative timeouts before execution', async (t) => {
    const conflict = await run(['run', '--eval', '1', '-']);
    t.is(conflict.code, 1);
    t.is(conflict.stdout, '');
    t.regex(conflict.stderr, /Usage: mirascript run/);

    const timeout = await run(['run', '--timeout', '-1', '-e', '1']);
    t.is(timeout.code, 1);
    t.is(timeout.stdout, '');
    t.regex(timeout.stderr, /--timeout.*非负整数/);
});

test('reports the inline source name and UTF-16 range for compile errors', async (t) => {
    const result = await run(['run', '-e', 'let a = "中文";\r\n"🌍" + a.01']);
    t.is(result.code, 2);
    t.is(result.stdout, '');
    t.regex(result.stderr, /InvalidOrdinalLiteral\(eval\.mira:2:10-12\)/);
});

test('reports runtime errors on stderr without printing a result', async (t) => {
    const result = await run(['run', '-'], 'panic("坏输入");');
    t.is(result.code, 2);
    t.is(result.stdout, '');
    t.regex(result.stderr, /VmError: panic: 坏输入/);
});

test.serial('enforces a short execution timeout on a long but finite loop', async (t) => {
    const script = 'let mut i = 0; while i < 10000000 { i += 1; } i';
    const result = await run(['run', '--timeout', '1', '-e', script]);
    t.is(result.code, 2);
    t.is(result.stdout, '');
    t.regex(result.stderr, /Execution timed out/);
});
