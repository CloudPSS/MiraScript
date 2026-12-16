import test from 'ava';
import { ColorProvider, DocumentSemanticTokensProvider, InlayHintsProvider } from '@mirascript/monaco/lsp';
import { Range } from '@private/monaco-editor/baseapi';
import { applyEdits, openDocument, token } from './_helper.ts';

test('Color ranges exclude string delimiters and ignore invalid or partial hex colors', async (t) => {
    const { model } = openDocument('["#abc", @"#0F08"@, "#00aa0011", "#fffff", "a#fff", "#aa00ff"]');
    const provider = new ColorProvider();
    const colors = await provider.provideDocumentColors(model, token);
    if (!colors) return t.fail('Expected document colors');
    t.deepEqual(
        colors.map(({ range }) => model.getValueInRange(range)),
        ['#abc', '#0F08', '#00aa0011', '#aa00ff'],
    );
    t.deepEqual(colors[1]?.color, { red: 0, green: 1, blue: 0, alpha: 136 / 255 });
    const labels = await Promise.all(
        colors.map(async (color) => {
            const presentations = await provider.provideColorPresentations(model, color, token);
            return presentations?.[0]?.label;
        }),
    );
    t.deepEqual(labels, ['#aabbcc', '#00ff0088', '#00aa0011', '#aa00ff']);
});

test('The implicit parameter hint is only shown when it is used and can be made explicit', async (t) => {
    const { model } = openDocument('[fn { it }, fn { 2 }]');
    const result = await new InlayHintsProvider().provideInlayHints(model, model.getFullModelRange(), token);
    if (!result) return t.fail('Expected inlay hints');
    t.teardown(() => result.dispose());
    t.deepEqual(
        result.hints.map((hint) => hint.label),
        ['(it)'],
    );
    t.is(applyEdits(model, result.hints[0]?.textEdits ?? []), '[fn (it) { it }, fn { 2 }]');
});

test('Record field hints respect the viewport and distinguish shorthand from positional fields', async (t) => {
    const { model } = openDocument('let x = 1;\n(:x, 42, 23)');
    const result = await new InlayHintsProvider().provideInlayHints(model, new Range(2, 1, 2, 8), token);
    if (!result) return t.fail('Expected inlay hints');
    t.teardown(() => result.dispose());
    t.deepEqual(
        result.hints.map(({ label, position }) => [label, position.column]),
        [
            ['x', 2],
            ['1:', 6],
        ],
    );
    t.is(
        applyEdits(
            model,
            result.hints.flatMap((hint) => hint.textEdits ?? []),
        ),
        'let x = 1;\n(x: x, 42, 23)',
    );
});

test('Semantic tokens use UTF-16 deltas across lines and leave unknown globals to the syntax grammar', async (t) => {
    const { model } = openDocument('let mut x = 1;\n["😀", x, sin(x), missing]');
    const provider = new DocumentSemanticTokensProvider();
    const result = await provider.provideDocumentSemanticTokens(model, null, token);
    if (!result) return t.fail('Expected semantic tokens');
    const { tokenTypes } = provider.getLegend();
    const tokens = [];
    let line = 1;
    let column = 1;
    for (let i = 0; i < result.data.length; i += 5) {
        const [lineDelta, columnDelta, length, type] = result.data.subarray(i, i + 5);
        line += lineDelta;
        column = (lineDelta ? 1 : column) + columnDelta;
        const text = model.getValueInRange(new Range(line, column, line, column + length));
        tokens.push([text, tokenTypes[type]]);
    }
    t.deepEqual(tokens, [
        ['x', 'variable'],
        ['x', 'variable'],
        ['sin', 'entity.name.function'],
        ['x', 'variable'],
    ]);
});
