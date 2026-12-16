import { setImmediate } from 'node:timers/promises';
import test from 'ava';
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

for (const change of ['edit', 'language change', 'disposal']) {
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
        } else if (change === 'language change') {
            state.language = 'mirascript-template';
        } else {
            state.disposed = true;
        }
        context.resolve(null);
        await setImmediate();
        t.deepEqual(batches, change === 'edit' ? [[]] : []);
    });
}
