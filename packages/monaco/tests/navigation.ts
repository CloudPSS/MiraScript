import test from 'ava';
import {
    CodeLensProvider,
    DefinitionReferenceProvider,
    DocumentHighlightProvider,
    DocumentSymbolProvider,
    RangeProvider,
} from '@mirascript/monaco/lsp';
import { Position, Range } from '@private/monaco-editor/baseapi';
import { languages, openDocument, token } from './_helper.ts';

const source = 'let x = 2;\nfn twice(x) {\n  let y = x + x;\n  y\n}\ntwice(x)';

test('Go to definition follows the nearest binding and selects the original reference', async (t) => {
    const { model } = openDocument(source);
    const provider = new DefinitionReferenceProvider();
    for (const [line, column, declaration] of [
        [3, 11, new Range(2, 10, 2, 11)],
        [6, 7, new Range(1, 5, 1, 6)],
    ] as const) {
        const links = await provider.provideDefinition(model, new Position(line, column), token);
        t.is(links?.length, 1);
        const link = links?.[0];
        if (!link?.originSelectionRange) return t.fail('Expected a definition link');
        t.is(link.uri.toString(), model.uri.toString());
        t.deepEqual(Range.lift(link.range), declaration);
        t.deepEqual(Range.lift(link.originSelectionRange), new Range(line, column, line, column + 1));
    }
});

test('Find references respects shadowing and the includeDeclaration option', async (t) => {
    const { model } = openDocument(source);
    const provider = new DefinitionReferenceProvider();
    const declaration = new Range(2, 10, 2, 11);
    const reads = [new Range(3, 11, 3, 12), new Range(3, 15, 3, 16)];
    for (const includeDeclaration of [false, true]) {
        const links = await provider.provideReferences(
            model,
            declaration.getStartPosition(),
            { includeDeclaration },
            token,
        );
        const ranges = links
            ?.map((link) => Range.lift(link.range))
            .sort((a, b) => Range.compareRangesUsingStarts(a, b));
        t.deepEqual(ranges, includeDeclaration ? [declaration, ...reads] : reads);
    }
});

test('Implicit it has no synthetic declaration in the reference list', async (t) => {
    const { model } = openDocument('fn { it + it }');
    const links = await new DefinitionReferenceProvider().provideReferences(
        model,
        new Position(1, 7),
        { includeDeclaration: true },
        token,
    );
    t.deepEqual(
        links?.map((link) => model.getValueInRange(link.range)),
        ['it', 'it'],
    );
});

test('Go to a library member selects its declaration in the generated document', async (t) => {
    const { model } = openDocument('matrix.add');
    const global = openDocument('', 'mirascript:///lib/global.mira');
    const provider = new DefinitionReferenceProvider();
    provider.createGlobalModel = () => global.model;
    const links = await provider.provideDefinition(model, new Position(1, 9), token);
    const link = links?.[0];
    if (!link?.originSelectionRange) return t.fail('Expected a library definition');
    t.is(link.uri.toString(), global.model.uri.toString());
    t.is(model.getValueInRange(link.originSelectionRange), 'add');
    t.is(global.model.getValueInRange(link.range), 'add');
    t.regex(global.model.getValue(), /\bfn add\(/u);
    const missing = openDocument('matrix.unknown');
    t.is(await provider.provideDefinition(missing.model, new Position(1, 9), token), undefined);
});

test('Highlights distinguish declarations, updates and reads', async (t) => {
    const { model } = openDocument('let mut total = 0;\ntotal += 1;\ntotal');
    const hits = await new DocumentHighlightProvider().provideDocumentHighlights(model, new Position(3, 2), token);
    const { Read, Write } = languages.DocumentHighlightKind;
    const ordered = hits?.toSorted((a, b) => Range.compareRangesUsingStarts(a.range, b.range));
    t.deepEqual(
        ordered?.map(({ range, kind }) => [range.startLineNumber, model.getValueInRange(range), kind]),
        [
            [1, 'total', Write],
            [2, 'total', Write],
            [3, 'total', Read],
        ],
    );
});

test('Highlighting an outer if skips the nested if and else', async (t) => {
    const { model } = openDocument('if true {\n  if true {1} else {2}\n} else {3}');
    const hits = await new DocumentHighlightProvider().provideDocumentHighlights(model, new Position(1, 2), token);
    t.deepEqual(
        hits?.map(({ range }) => [range.startLineNumber, model.getValueInRange(range)]),
        [
            [1, 'if'],
            [3, 'else'],
        ],
    );
});

test('The outline groups parameters and local variables under their function', async (t) => {
    const { model } = openDocument(source);
    const symbols = await new DocumentSymbolProvider().provideDocumentSymbols(model, token);
    const { Function: fn, Variable } = languages.SymbolKind;
    t.deepEqual(
        symbols?.map(({ name, kind }) => [name, kind]),
        [
            ['x', Variable],
            ['twice', fn],
        ],
    );
    const twice = symbols?.[1];
    if (!twice) return t.fail('Expected a function symbol');
    t.is(model.getValueInRange(twice.selectionRange), 'twice');
    t.deepEqual(
        twice.children?.map(({ name, selectionRange }) => [name, selectionRange.startLineNumber]),
        [
            ['x', 2],
            ['y', 3],
        ],
    );
});

test('Code lenses count call sites and target the function declaration', async (t) => {
    const { model } = openDocument('fn f(a) { a }\n[f(2), f(3)]');
    const result = await new CodeLensProvider().provideCodeLenses(model, token);
    t.is(result?.lenses.length, 1);
    const lens = result?.lenses[0];
    if (!lens?.command) return t.fail('Expected a references command');
    t.is(model.getValueInRange(lens.range), 'f');
    t.is(lens.command.id, 'editor.action.findReferences');
    t.is(lens.command.title, '2 个引用');
    t.deepEqual(lens.command.arguments, [model.uri, new Position(1, 4)]);
});

test('Selection ranges are computed separately for each cursor', async (t) => {
    const { model } = openDocument(source);
    const selections = await new RangeProvider().provideSelectionRanges(
        model,
        [new Position(3, 11), new Position(6, 4)],
        token,
    );
    const texts = selections?.map((group) => group.map(({ range }) => model.getValueInRange(range)));
    t.true(texts?.[0]?.some((text) => text.includes('let y') && !text.includes('twice(x)')));
    t.true(texts?.[1]?.includes('twice(x)'));
    t.false(texts?.[1]?.some((text) => text.includes('let y') && text !== source));
});
