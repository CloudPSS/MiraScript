import test from 'ava';
import { OPERATORS } from '@mirascript/help';
import { HoverProvider } from '@mirascript/monaco/lsp';
import { openDocument, token } from './_helper.ts';

for (const [source, word, declaration] of [
    ['let mut count = 0; count', 'count', 'let mut count'],
    ['fn add(x, y) { x + y } add(1, 2)', 'add', 'fn add(x, y)'],
    ['fn f(sin) { sin }', 'sin', '(parameter) sin'],
    ['let sin = 1; global.sin(0)', 'sin', '(global) fn sin('],
    ['matrix.add([[1]], [[2]])', 'add', '(field) fn add('],
] as const) {
    test(`Hover over ${word} in ${source}`, async (t) => {
        const { model } = openDocument(source);
        const offset = source.lastIndexOf(word);
        const hover = await new HoverProvider().provideHover(model, model.getPositionAt(offset + 1), token);
        if (!hover?.range) return t.fail('Expected a hover with a source range');
        t.is(hover.range.startColumn, offset + 1);
        t.is(model.getValueInRange(hover.range), word);
        t.true(hover.contents[0]?.value.includes(declaration));
    });
}

test('Hover matches the full half-open range operator even on its last character', async (t) => {
    const source = '[1..<5]';
    const { model } = openDocument(source);
    const position = model.getPositionAt(source.indexOf('<'));
    const hover = await new HoverProvider().provideHover(model, position, token);
    if (!hover?.range) return t.fail('Expected help for the range operator');
    t.is(model.getValueInRange(hover.range), '..<');
    t.is(hover.contents[0]?.value, OPERATORS['..<']);
});
