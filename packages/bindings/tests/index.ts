import test from 'ava';

import * as bindings from '../dist/index.js';
import * as napi from '../dist/napi.js';
import * as wasm from '../dist/wasm.js';

test('loadModule', async (t) => {
    const module = await bindings.loadModule();
    t.truthy(module);
    t.truthy(module.compileSync);

    const moduleNapi = await napi.loadModule();
    t.truthy(moduleNapi);
    t.truthy(moduleNapi.compile);
    t.truthy(moduleNapi.compileSync);
    t.truthy(moduleNapi.JsCompileResult);

    const moduleWasm = await wasm.loadModule();
    t.truthy(moduleWasm);
    t.truthy(moduleWasm.compileSync);
    t.truthy(moduleWasm.createConfig);
    t.truthy(moduleWasm.formatSync);
    t.truthy(moduleWasm.wasm);
});

test('getModule', async (t) => {
    for (const module of [bindings, napi, wasm]) {
        const loaded = await module.loadModule();
        const gotten = module.getModule();
        t.is(loaded, gotten);
    }
});

test('native and WASM REPL compilation agree on bindings, bytecode and incomplete input', async (t) => {
    const native = await napi.loadModule();
    const fallback = await wasm.loadModule();
    const inputs = [{ name: '总数', mutable: true }];
    const config = { diagnostic_sourcemap: true, diagnostic_position_encoding: 'Utf16' } as const;
    for (const source of [
        '总数 += 1',
        'fn add { 总数 += it; 总数 }',
        'let [a, mut 乙] = [1, 2]',
        'let n = 1; n + 总数',
        'let x = ;',
        '/* open',
        '1 +',
    ]) {
        const result = native.compileReplSync(source, config, inputs);
        const expected = fallback.compileReplSync(source, config, inputs);
        t.deepEqual({ chunk: undefined, echo: undefined, ...result }, expected, source);
    }
});

test('WASM range formatting preserves template literal content', async (t) => {
    const module = await wasm.loadModule();
    const expression = 'if active { "活跃" } else { "非活跃" }';
    for (const source of [`<p>状态: \${\n  ${expression}\n}</p>`, `<p>状态: \${\n\n  ${expression}\n}</p>`]) {
        const start = source.indexOf(expression);
        const result = module.formatSync(source, { input_mode: 'Template', trivia: true }, undefined, [
            { start, end: start + expression.length },
        ]);
        t.deepEqual(result.edits, []);
    }
});

test('WASM document formatting trims a single content line', async (t) => {
    const module = await wasm.loadModule();
    const source = '  \n  \n[1,2]\n  \n';
    const result = module.formatSync(source, { input_mode: 'Script', trivia: true });
    t.deepEqual(result.edits, [{ start: 0, end: source.length, text: '[1, 2]' }]);
});
