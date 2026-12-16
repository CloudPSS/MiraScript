import { start } from 'node:repl';
import { PassThrough } from 'node:stream';
import { setImmediate } from 'node:timers/promises';
import { compileSync, createVmContext, VmFunction } from '@mirascript/mirascript';
import { ReplSession } from '@mirascript/mirascript/subtle';
import test from 'ava';
import { completeRepl } from '../src/utils/repl-completion.ts';

test('completes the current session, keywords and explicit globals', (t) => {
    const context = new ReplSession();
    context.evaluate('let 半径 = 2; const @LIMIT = 5; let matrix = (custom: 1); matrix');
    t.deepEqual(completeRepl('f(半', context), [['半径'], '半']);
    t.deepEqual(completeRepl('2+@L', context), [['@LIMIT'], '@L']);
    t.deepEqual(completeRepl('[$', context), [['$'], '$']);
    t.deepEqual(completeRepl('whi', context), [['while'], 'whi']);
    t.deepEqual(completeRepl('resum', context), [[], 'resum']);
    t.deepEqual(completeRepl('matr', context), [['matrix'], 'matr']);
    t.deepEqual(completeRepl('matrix.', context), [['custom'], '']);
    t.deepEqual(completeRepl('$.cu', context), [['custom'], 'cu']);
    t.deepEqual(completeRepl('global.matrix.in', context), [['invert'], 'in']);
    t.deepEqual(completeRepl('global.半', context), [[], '半']);
    context.clear();
    t.deepEqual(completeRepl('半', context), [[], '半']);
    t.deepEqual(completeRepl('$.cu', context), [[], 'cu']);
    t.deepEqual(completeRepl('matrix.in', context), [['invert'], 'in']);
});

test('completes only visible fields along a static path', (t) => {
    const m = compileSync('mod m { let hidden = 0; pub let data = [(apple: 1, berry: 2)]; } m')();
    const context = createVmContext({ m, $: m, items: Array.from({ length: 120 }, (_, i) => i) });
    t.deepEqual(completeRepl('m.', context), [['data'], '']);
    t.deepEqual(completeRepl('m.data.', context), [['0'], '']);
    t.deepEqual(completeRepl('sum($.data.0.ap', context), [['apple'], 'ap']);
    t.deepEqual(completeRepl('m . data . 0 . ', context), [['apple', 'berry'], '']);
    t.deepEqual(completeRepl('missing.data.', context), [[], '']);
    t.deepEqual(completeRepl('m.hidden.', context), [[], '']);
    t.deepEqual(completeRepl('items.0', context), [['0'], '0']);
    t.deepEqual(completeRepl('items.1', context), [
        ['1', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19'],
        '1',
    ]);
});

test('suggests extension calls without invoking functions or completing inside comments and strings', (t) => {
    let calls = 0;
    const context = createVmContext({ transform: VmFunction(() => ++calls), transformed: 42 });
    t.deepEqual(completeRepl('[1]::trans', context), [['transform'], 'trans']);
    t.deepEqual(completeRepl('x::matrix.mul', context), [['multiply'], 'mul']);
    t.deepEqual(completeRepl('transform().ap', context), [[], 'ap']);
    t.is(calls, 0);
    for (const line of ['// trans', 'x /* trans', '"trans', "'trans", '`trans', '@"raw " trans']) {
        t.deepEqual(completeRepl(line, context), [[], '']);
    }
    t.deepEqual(completeRepl('"//" /* ... */ ::trans', context), [['transform'], 'trans']);
});

test.serial('Tab replaces only the final segment of the input in a terminal', async (t) => {
    const term = process.env['TERM'];
    // Node 在 TERM=dumb 下把 Tab 当作普通制表符。
    process.env['TERM'] = 'xterm';
    t.teardown(() => {
        if (term === undefined) delete process.env['TERM'];
        else process.env['TERM'] = term;
    });
    const input = new PassThrough();
    const output = new PassThrough();
    const context = createVmContext({ m: { apple: 1 } });
    const repl = start({
        input,
        output,
        terminal: true,
        preview: false,
        completer: (line: string) => completeRepl(line, context),
    });
    t.teardown(() => {
        repl.close();
    });
    for (const key of 'f(m.ap\t') {
        input.write(key);
        await setImmediate();
    }
    t.is(repl.line, 'f(m.apple');
});
