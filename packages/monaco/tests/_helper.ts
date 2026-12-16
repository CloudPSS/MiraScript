import type { ExecutionContext } from 'ava';
import { compile } from '@mirascript/mirascript';
import { registerMonacoApi, type monacoApi } from '@mirascript/monaco';
import { configuration } from '@mirascript/monaco/basic';
import * as monaco from '@private/monaco-editor/baseapi';
import * as languages from 'monaco-editor/editor/common/standalone/standaloneEnums.js';

type Model = monacoApi.editor.ITextModel;
type Marker = monacoApi.editor.IMarkerData;
const publications = new WeakMap<Model, Marker[][]>();
let sequence = 0;
const api = {
    ...monaco,
    languages,
    editor: {
        setModelMarkers(model: Model, owner: string, markers: Marker[]) {
            publications.get(model)!.push(markers);
        },
    },
};
registerMonacoApi(api);
const { wordPattern } = configuration();
export { languages };
export const { token } = new monaco.CancellationTokenSource();

/** 文档使用 Monaco 的 UTF-16 行列和版本约定，编译、诊断与编辑均调用真实语言服务。 */
export function openDocument(
    source: string,
    id = `file:///test-${++sequence}.mira`,
): {
    model: Model;
    state: { source: string; version: number; language: string; disposed: boolean };
    batches: Marker[][];
} {
    const state = { source, version: 1, language: 'mirascript', disposed: false };
    const getLineContent = (line: number) => state.source.split(/\r?\n/u)[line - 1];
    function getOffsetAt({ lineNumber, column }: monaco.IPosition): number {
        const start = state.source.split('\n', lineNumber - 1).reduce((n, line) => n + line.length + 1, 0);
        return start + Math.max(0, Math.min(column - 1, getLineContent(lineNumber).length));
    }
    function getPositionAt(offset: number): monaco.Position {
        const lines = state.source.slice(0, offset).split(/\r?\n/u);
        return new monaco.Position(lines.length, lines.at(-1)!.length + 1);
    }
    const model = {
        id,
        uri: monaco.Uri.parse(id),
        getValue: () => state.source,
        setValue(value: string) {
            state.source = value;
            state.version++;
        },
        getLanguageId: () => state.language,
        getVersionId: () => state.version,
        isDisposed: () => state.disposed,
        getLineContent,
        getOffsetAt,
        getPositionAt,
        getFullModelRange: () =>
            monaco.Range.fromPositions(new monaco.Position(1, 1), getPositionAt(state.source.length)),
        getValueInRange: (r: monaco.IRange) =>
            state.source.slice(
                getOffsetAt(monaco.Range.getStartPosition(r)),
                getOffsetAt(monaco.Range.getEndPosition(r)),
            ),
        getWordAtPosition({ lineNumber, column }: monaco.IPosition) {
            for (const { 0: word, index } of getLineContent(lineNumber).matchAll(wordPattern!)) {
                const startColumn = index + 1;
                const endColumn = startColumn + word.length;
                if (column >= startColumn && column <= endColumn) return { word, startColumn, endColumn };
            }
            return null;
        },
    } as Model;
    const batches: Marker[][] = [];
    publications.set(model, batches);
    return { model, state, batches };
}

/** 按原文的 UTF-16 坐标从文末应用编辑。 */
export function applyEdits(model: Model, edits: readonly monacoApi.languages.TextEdit[]): string {
    let output = model.getValue();
    for (const { range, text } of edits.toSorted((a, b) => monaco.Range.compareRangesUsingStarts(b.range, a.range))) {
        const start = model.getOffsetAt(monaco.Range.getStartPosition(range));
        const end = model.getOffsetAt(monaco.Range.getEndPosition(range));
        output = output.slice(0, start) + text + output.slice(end);
    }
    return output;
}

/** 检查工作区编辑的目标、修改后的源码和运行结果。 */
export async function checkEdit(
    t: ExecutionContext,
    model: Model,
    edit: monacoApi.languages.WorkspaceEdit,
    expected: string,
): Promise<void> {
    const changes = edit.edits.map((entry) => {
        if (!('textEdit' in entry)) return t.fail('Expected a text edit');
        t.is(entry.resource.toString(), model.uri.toString());
        return entry.textEdit;
    });
    const output = applyEdits(model, changes);
    t.is(output, expected);
    t.deepEqual((await compile(output))(), (await compile(model.getValue()))());
}
