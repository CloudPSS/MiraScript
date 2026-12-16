import test from 'ava';
import { compile, compileSync } from '@mirascript/mirascript';

test('diagnostics interpolate source text in the selected position encoding', (t) => {
    const text = 'let s = "中文";\r\n"🌍中" + a.01';
    for (const source of [text, new TextEncoder().encode(text)]) {
        // eslint-disable-next-line unicorn/text-encoding-identifier-case -- 编译器配置枚举
        for (const encoding of ['Utf8', 'Utf16', 'Utf32', undefined] as const) {
            const options = encoding ? { diagnostic_position_encoding: encoding } : {};
            t.throws(() => compileSync(source, options), { message: /\[01\]/ });
        }
    }
});

test('syntax error', async (t) => {
    await t.throwsAsync(compile('1+'), { message: /Failed to compile/ });
    t.throws(() => compileSync('1+'), { message: /Failed to compile/ });
});

test('compile error', async (t) => {
    await t.throwsAsync(compile('a = 12; let a = 1;'), { message: /Failed to compile/ });
    t.throws(() => compileSync('a = 12; let a = 1;'), { message: /Failed to compile/ });
});

test('huge error', async (t) => {
    await t.throwsAsync(compile('a = 12; let a = 1;' + 'x'.repeat(10000)), { message: /Failed to compile/ });
    t.throws(() => compileSync('a = 12; let a = 1;' + 'x'.repeat(10000)), { message: /Failed to compile/ });
});

test('buffer', async (t) => {
    const s = await compile(Buffer.from('1'), { sourceMap: true, fileName: '/xx.mira' });
    t.is(s.source, '<buffer>');
    t.is(s(), 1);
});

test('source map', async (t) => {
    const s = await compile('1', { sourceMap: true, fileName: 'xx.mira' });
    t.is(s.source, '1');
    t.regex(s.toString(), /try/);
    t.notRegex(s.toString(), /^\s{2}/m);

    const s2 = await compile('1', { sourceMap: false });
    t.is(s2.source, '1');
    t.notRegex(s2.toString(), /try/);
});

test('pretty', async (t) => {
    const s = await compile('1', { pretty: true, sourceMap: true });
    t.is(s.source, '1');
    t.regex(s.toString(), /^\s{2}/m);
});

test('invalid number', async (t) => {
    await t.throwsAsync(compile('1.2e999'), { message: /Failed to compile/ });
    await t.throwsAsync(compile('1.2e999', { sourceMap: true }), { message: /Failed to compile/ });
});

test('long source', async (t) => {
    const longSource = '+ 1'.repeat(1024);
    const s = await compile(longSource, { sourceMap: true });
    t.is(s(), 1024);
});

test('sync', (t) => {
    const s = compileSync('1+2', { sourceMap: true });
    t.is(s.source, '1+2');
    t.is(s(), 3);
});
