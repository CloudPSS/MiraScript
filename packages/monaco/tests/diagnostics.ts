import { setImmediate } from 'node:timers/promises';
import test from 'ava';
import { createVmContext } from '@mirascript/mirascript';
import { Provider } from '@mirascript/monaco/lsp';
import { MarkerSeverity, MarkerTag } from '@private/monaco-editor/baseapi';
import { openDocument } from './_helper.ts';

test('Markers select the offending UTF-16 span and are cleared when the error is fixed', async (t) => {
    const { model, batches } = openDocument('let s = "中文";\r\n"🌍" + s.01');
    await Provider.getCompileResult(model);
    await setImmediate();
    const error = batches.at(-1)?.find((m) => m.severity === MarkerSeverity.Error);
    if (!error || typeof error.code !== 'object') return t.fail('Expected a compiler error marker');
    t.is(error.code.value, 'InvalidOrdinalLiteral');
    t.is(error.modelVersionId, model.getVersionId());
    t.deepEqual([error.startLineNumber, error.startColumn, error.endLineNumber, error.endColumn], [2, 10, 2, 12]);
    t.is(model.getValueInRange(error), '01');
    model.setValue('42');
    await Provider.getCompileResult(model);
    await setImmediate();
    t.deepEqual(batches.at(-1), []);
});

test('Unused locals are marked as unnecessary hints on the identifier only', async (t) => {
    const { model, batches } = openDocument('let unused = 7;\n42');
    await Provider.getCompileResult(model);
    await setImmediate();
    const marker = batches.at(-1)?.find((m) => typeof m.code === 'object' && m.code.value === 'UnusedLocalVariable');
    if (!marker) return t.fail('Expected an unused variable marker');
    t.is(marker.severity, MarkerSeverity.Hint);
    t.deepEqual(marker.tags, [MarkerTag.Unnecessary]);
    t.is(model.getValueInRange(marker), 'unused');
});

test('Reopening the same URI at version 1 recompiles the new document', async (t) => {
    const previous = openDocument('1+2');
    const initial = await Provider.getCompileResult(previous.model);
    t.is(initial?.errors.length, 0);
    t.is(await Provider.getCompileResult(previous.model), initial);
    previous.state.disposed = true;
    const reopened = openDocument('1+', previous.model.id);
    const current = await Provider.getCompileResult(reopened.model);
    t.is(current?.source, '1+');
    t.true(Boolean(current?.errors.length));
});

test.serial('Context requests follow the document version during rapid edits', async (t) => {
    const { model, state, batches } = openDocument('oldName');
    const previous = Promise.withResolvers<null>();
    const versions: number[] = [];
    Provider.setContextProvider((document) => {
        versions.push(document.getVersionId());
        return document.getVersionId() === 1 ? previous.promise : createVmContext({ newName: 2 });
    });
    t.teardown(() => Provider.setContextProvider(undefined));
    await Provider.getCompileResult(model);
    state.source = 'newName';
    state.version++;
    await Provider.getCompileResult(model);
    previous.resolve(null);
    await setImmediate();
    t.deepEqual(versions, [1, 2]);
    t.deepEqual(batches, [[]]);
});

for (const change of ['edit', 'mirascript-template', 'plaintext', 'disposal']) {
    test.serial(`Delayed diagnostics must not be published after ${change}`, async (t) => {
        const { model, state, batches } = openDocument('missingVariable');
        const context = Promise.withResolvers<null>();
        let requested = false;
        Provider.setContextProvider(() => {
            requested = true;
            return context.promise;
        });
        t.teardown(() => Provider.setContextProvider(undefined));
        await Provider.getCompileResult(model);
        t.true(requested);
        if (change === 'edit') {
            state.source = '42';
            state.version++;
            await Provider.getCompileResult(model);
        } else if (change === 'mirascript-template' || change === 'plaintext') {
            state.language = change;
        } else {
            state.disposed = true;
        }
        context.resolve(null);
        await setImmediate();
        t.deepEqual(batches, change === 'edit' ? [[]] : []);
    });
}
