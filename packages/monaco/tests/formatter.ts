import test from 'ava';
import { FormatterProvider } from '@mirascript/monaco/lsp';
import { CancellationTokenSource, Range } from '@private/monaco-editor/baseapi';
import { applyEdits, openDocument, token } from './_helper.ts';

const options = { tabSize: 4, insertSpaces: true };
const provider = new FormatterProvider();

test('Document formatting uses the editor indentation settings and is idempotent', async (t) => {
    const { model } = openDocument('fn f(x) { let y=x+1; y*2 }');
    const edits = await provider.provideDocumentFormattingEdits(model, options, token);
    if (!edits) return t.fail('Expected formatting edits');
    const formatted = 'fn f(x) {\n    let y = x + 1;\n    y * 2\n}\n';
    t.is(applyEdits(model, edits), formatted);
    model.setValue(formatted);
    t.deepEqual(await provider.provideDocumentFormattingEdits(model, options, token), []);
    t.is(
        await FormatterProvider.format(model, { ...options, insertSpaces: false }),
        formatted.replaceAll('    ', '\t'),
    );
});

test('Formatting a template preserves the text surrounding interpolations', async (t) => {
    const { model, state } = openDocument('Hello, $(1+2)!');
    state.language = 'mirascript-template';
    t.is(await FormatterProvider.format(model), 'Hello, $(1 + 2)!');
});

test('Disjoint selections preserve CRLF and leave the intervening statement unchanged', async (t) => {
    const { model } = openDocument('let x="😀";\r\nlet y=1+2;\r\n[x,y]');
    const edits = await provider.provideDocumentRangesFormattingEdits(
        model,
        [new Range(1, 1, 1, 6), new Range(3, 1, 3, 4)],
        options,
        token,
    );
    if (!edits) return t.fail('Expected formatting edits');
    t.is(applyEdits(model, edits), 'let x = "😀";\r\nlet y=1+2;\r\n[x, y]');
});

test('A syntax error prevents whole-document formatting but a valid selection can still be formatted', async (t) => {
    const { model } = openDocument('let x=1;\nlet y=1+;\nx');
    t.is(await FormatterProvider.format(model), null);
    t.deepEqual(await provider.provideDocumentFormattingEdits(model, options, token), []);
    const edits = await provider.provideDocumentRangeFormattingEdits(model, new Range(1, 1, 1, 9), options, token);
    if (!edits) return t.fail('Expected formatting edits');
    t.is(applyEdits(model, edits), 'let x = 1;\nlet y=1+;\nx');
});

for (const change of ['edit', 'disposal', 'cancellation']) {
    test('Pending formatting edits are discarded after ' + change, async (t) => {
        const { model, state } = openDocument('1+2');
        const request = new CancellationTokenSource();
        t.teardown(() => request.dispose());
        const edits = provider.provideDocumentFormattingEdits(model, options, request.token);
        if (change === 'edit') model.setValue('3+4');
        else if (change === 'disposal') state.disposed = true;
        else request.cancel();
        t.deepEqual(await edits, []);
    });
}
