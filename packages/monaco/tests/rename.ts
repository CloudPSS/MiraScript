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
] as const) {
    test(`Rename x to ${name} in ${source}`, async (t) => {
        const { model } = openDocument(source);
        const edit = await new RenameProvider().provideRenameEdits(model, new Position(1, 5), name, token);
        if (!edit) return t.fail('Expected rename edits');
        t.falsy(edit.rejectReason);
        await checkEdit(t, source, edit, expected);
    });
}
