import test from 'ava';
import { RenameProvider } from '@mirascript/monaco/lsp';
import { Position } from '@private/monaco-editor/baseapi';
import { checkEdit, openDocument, token } from './_helper.ts';

for (const [source, name, expected] of [
    ['let x = 1; (x, global.sin(0), sin(0))', 'sin', 'let sin = 1; (sin, global.sin(0), global.sin(0))'],
    ['let x = 1; global. /* keep */ sin(x)', 'sin', 'let sin = 1; global. /* keep */ sin(sin)'],
    ['let x = 1; [1..PI]', 'PI', 'let PI = 1; [1..global.PI]'],
    [
        'let x = 1; (global. /* a */ sin(x), /* b */ sin(x))',
        'sin',
        'let sin = 1; (global. /* a */ sin(sin), /* b */ global.sin(sin))',
    ],
    ['let x = 1; (:x, :PI)', 'PI', 'let PI = 1; (x: PI, PI: global.PI)'],
    [
        'let x = 1;\r\nfn twice(x) { x + x }\r\n["😀", twice(x), x]',
        'value',
        'let value = 1;\r\nfn twice(x) { x + x }\r\n["😀", twice(value), value]',
    ],
] as const) {
    test(`Rename x to ${name} in ${source}`, async (t) => {
        const { model } = openDocument(source);
        const edit = await new RenameProvider().provideRenameEdits(model, new Position(1, 5), name, token);
        if (!edit) return t.fail('Expected rename edits');
        t.falsy(edit.rejectReason);
        await checkEdit(t, model, edit, expected);
    });
}

test('Renaming an implicit parameter from a reference inserts the parameter list', async (t) => {
    const { model } = openDocument('[2, 3]::map(fn { it * it })');
    const provider = new RenameProvider();
    const position = model.getPositionAt(model.getValue().lastIndexOf('it'));
    const location = await provider.resolveRenameLocation(model, position, token);
    t.is(location?.text, 'it');
    const edit = await provider.provideRenameEdits(model, position, 'n', token);
    if (!edit) return t.fail('Expected rename edits');
    await checkEdit(t, model, edit, '[2, 3]::map(fn(n) { n * n })');
});

test('Rename preparation rejects a global function and a numeric literal', async (t) => {
    const { model } = openDocument('sin(42)');
    const provider = new RenameProvider();
    const global = await provider.resolveRenameLocation(model, new Position(1, 2), token);
    t.is(global?.text, 'sin');
    t.truthy(global?.rejectReason);
    const literal = await provider.resolveRenameLocation(model, new Position(1, 6), token);
    t.truthy(literal?.rejectReason);
});
