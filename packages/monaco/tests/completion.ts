import test from 'ava';
import { createVmContext } from '@mirascript/mirascript';
import { CompletionItemProvider, HoverProvider, Provider } from '@mirascript/monaco/lsp';
import { languages, openDocument, token } from './_helper.ts';

async function completeAt(source: string, triggerCharacter?: string) {
    const { model } = openDocument(source.replace('|', ''));
    const position = model.getPositionAt(source.indexOf('|'));
    const provider = new CompletionItemProvider();
    const { Invoke, TriggerCharacter } = languages.CompletionTriggerKind;
    const list = await provider.provideCompletionItems(
        model,
        position,
        { triggerKind: triggerCharacter ? TriggerCharacter : Invoke, triggerCharacter },
        token,
    );
    return { model, provider, suggestions: list?.suggestions };
}

test('A shadowed name offers one local binding and the qualified global', async (t) => {
    const { model, suggestions } = await completeAt('let sin = 1; fn f(sin) { si|n }');
    const matches = suggestions?.filter(({ label }) => typeof label === 'object' && label.label === 'sin');
    t.deepEqual(
        matches?.map((item) => item.insertText),
        ['sin', 'global.sin'],
    );
    const range = matches?.[1]?.range;
    if (!range || !('insert' in range)) return t.fail('Expected insert and replace ranges');
    t.is(model.getValueInRange(range.insert), 'si');
    t.is(model.getValueInRange(range.replace), 'sin');
});

test('Declaring a local name does not suggest existing symbols', async (t) => {
    const { suggestions } = await completeAt('let ite|m = 1; item');
    t.deepEqual(suggestions, []);
});

test('Only a double colon triggers extension completions and excludes statement snippets', async (t) => {
    t.is((await completeAt('(item:| 1,)', ':')).suggestions, undefined);
    const { suggestions } = await completeAt('1::|sin()', ':');
    t.true(suggestions?.some((item) => item.insertText === 'sin'));
    t.false(suggestions?.some((item) => item.kind === languages.CompletionItemKind.Snippet));
});

test.serial('Completing a non-identifier after global. replaces the dot with bracket access', async (t) => {
    Provider.setContextProvider(() => createVmContext({ 'a-b': 2 }));
    t.teardown(() => Provider.setContextProvider(undefined));
    const { model, suggestions } = await completeAt('let sin = 1; global.|', '.');
    t.true(suggestions?.some((item) => item.insertText === 'sin'));
    t.false(suggestions?.some((item) => item.insertText === 'global.sin'));
    const item = suggestions?.find((entry) => entry.filterText === 'a-b');
    t.is(item?.insertText, "['a-b']");
    const edit = item?.additionalTextEdits?.[0];
    if (!edit) return t.fail('Expected an edit to remove the dot');
    t.is(model.getValueInRange(edit.range), '.');
    t.is(edit.text, '');
});

test.serial('Nested field completion filters invalid keys and documents falsy values', async (t) => {
    Provider.setContextProvider(() =>
        createVmContext({ user: { profile: { count: false, country: 'zh', 'co-name': 0 }, color: 0 } }),
    );
    t.teardown(() => Provider.setContextProvider(undefined));
    const { provider, suggestions } = await completeAt('user.profile.co|unt');
    t.deepEqual(suggestions?.map((item) => item.insertText).sort(), ['count', 'country']);
    const count = suggestions?.find((item) => item.insertText === 'count');
    if (!count) return t.fail('Expected the count field');
    const doc = provider.resolveCompletionItem(count, token)?.documentation;
    if (typeof doc !== 'object') return t.fail('Expected Markdown documentation');
    t.true(doc.value.includes('count: false'));
});

test.serial('Global completion and hover show the same record with the scope label only on hover', async (t) => {
    Provider.setContextProvider(() => createVmContext({ example: { enabled: false, meta: null } }));
    t.teardown(() => Provider.setContextProvider(undefined));
    const { model, provider, suggestions } = await completeAt('ex|ample');
    const item = suggestions?.find((entry) => entry.insertText === 'example');
    if (!item) return t.fail('Expected a global completion');
    const doc = provider.resolveCompletionItem(item, token)?.documentation;
    if (typeof doc !== 'object') return t.fail('Expected Markdown documentation');
    const hover = await new HoverProvider().provideHover(model, model.getPositionAt(2), token);
    const declaration = 'example = (enabled: false, meta: nil)';
    t.true(doc.value.includes(declaration));
    t.false(doc.value.includes('(global)'));
    t.true(hover?.contents[0]?.value.includes('(global) ' + declaration));
});
