import { setImmediate } from 'node:timers/promises';
import test from 'ava';
import { createVmContext } from '@mirascript/mirascript';
import { Provider } from '@mirascript/monaco/lsp';
import { openDocument } from './_helper.ts';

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
