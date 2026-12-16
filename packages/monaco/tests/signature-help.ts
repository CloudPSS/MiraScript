import test from 'ava';
import { SignatureHelpProvider } from '@mirascript/monaco/lsp';
import { languages, openDocument, token } from './_helper.ts';

async function signatureAt(source: string) {
    const { model } = openDocument(source.replace('|', ''));
    const position = model.getPositionAt(source.indexOf('|'));
    const result = await new SignatureHelpProvider().provideSignatureHelp(model, position, token, {
        triggerKind: languages.SignatureHelpTriggerKind.Invoke,
        isRetrigger: false,
    });
    return result?.value;
}

for (const [source, label, active, parameter] of [
    ['fn add(x, y) { x + y } sin(add(1, |2))', 'fn add(x, y)', 1, 'y'],
    ['fn add(x, y) { x + y } add(add(1, 2)|, 3)', 'fn add(x, y)', 0, 'x'],
    ['fn scale(x, k, b) { x * k + b } 3::scale(2, |1)', 'fn x::scale(k, b)', 1, 'b'],
    ['fn collect(x, ..rest) { [x, ..rest] } collect(1, 2, |3)', 'fn collect(x, ..rest)', 1, '..rest'],
] as const) {
    test(`Active parameter of ${source}`, async (t) => {
        const help = await signatureAt(source);
        const signature = help?.signatures[help.activeSignature];
        if (!signature) return t.fail('Expected an active signature');
        t.is(signature.label, label);
        t.is(help.activeParameter, active);
        const span = signature.parameters[active]?.label;
        if (!Array.isArray(span)) return t.fail('Expected parameter offsets');
        t.is(signature.label.slice(...span), parameter);
    });
}

test('Signature help ends after the closing parenthesis', async (t) => {
    t.is(await signatureAt('sin(1)|'), undefined);
});

test('A module function includes parameter types and documentation', async (t) => {
    const help = await signatureAt('matrix.add([[1]], |[[2]])');
    const signature = help?.signatures[help.activeSignature];
    if (!signature) return t.fail('Expected the signature of matrix.add');
    t.is(help.activeParameter, 1);
    t.regex(signature.label, /^fn add\(a: .+, b: .+\) -> /u);
    const doc = signature.parameters[1]?.documentation;
    if (typeof doc !== 'object') return t.fail('Expected parameter documentation');
    t.regex(doc.value, /^`b`: .+/u);
});
