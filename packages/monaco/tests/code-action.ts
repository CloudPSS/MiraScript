import { setImmediate } from 'node:timers/promises';
import test from 'ava';
import { CodeActionProvider, Provider } from '@mirascript/monaco/lsp';
import { Range } from '@private/monaco-editor/baseapi';
import { checkEdit, openDocument, token } from './_helper.ts';

for (const [code, source, expected] of [
    ['PreferUppercaseConstant', 'pi', 'PI'],
    ['PreferUppercaseConstant', 'let PI = 1; pi', 'let PI = 1; global.PI'],
    ['PreferUppercaseConstant', 'let PI = 1; global.pi', 'let PI = 1; global.PI'],
    ['PreferUppercaseConstant', 'let PI = 1; [1..pi]', 'let PI = 1; [1..global.PI]'],
    ['PreferUppercaseConstant', 'let PI = 1; "$pi"', 'let PI = 1; "$(global.PI)"'],
    ['PreferUppercaseConstant', 'let PI = 1; "$(pi)"', 'let PI = 1; "$(global.PI)"'],
    ['PreferUppercaseConstant', '(:pi,)', '(pi: PI,)'],
    ['PreferUppercaseConstant', 'let PI = 1; (:pi,)', 'let PI = 1; (pi: global.PI,)'],
    ['PreferLogicalOperatorAnd', 'true and false', 'true && false'],
    ['PreferLogicalOperatorOr', 'false or true', 'false || true'],
    ['PreferLogicalOperatorNot', 'not false', '!false'],
    ['PreferParenthesesForRecordLiteral', '{ "x": 1 }', '("x": 1)'],
    ['PreferIfExpression', 'true ? "😀" :\n  "中"', 'if true { "😀" } else { "中" }'],
    ['UnnecessaryParentheses', 'if(true){2}else{1}', 'if true{2}else{1}'],
    ['UnnecessaryParentheses', 'if (true) {2} else {1}', 'if true {2} else {1}'],
    ['UnnecessaryParentheses', '(1).0 == nil', '1 .0 == nil'],
    ['UnnecessaryParentheses', '1/(/*x*/2)', '1/ /*x*/2'],
    ['UnnecessaryParentheses', '(1) + 2', '1 + 2'],
] as const) {
    test(`${code} in ${source}`, async (t) => {
        const { model, batches } = openDocument(source);
        await Provider.getCompileResult(model);
        await setImmediate();
        const marker = batches.at(-1)?.find((m) => typeof m.code === 'object' && m.code.value === code);
        if (!marker) return t.fail(`Expected a ${code} diagnostic`);
        const actions = await new CodeActionProvider().provideCodeActions(
            model,
            Range.lift(marker),
            { markers: [marker], trigger: 1 },
            token,
        );
        const edit = actions?.actions[0]?.edit;
        if (!edit) return t.fail(`Expected a ${code} quick fix`);
        await checkEdit(t, model, edit, expected);
    });
}
