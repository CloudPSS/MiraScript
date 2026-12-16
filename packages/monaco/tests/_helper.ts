import type { ExecutionContext } from 'ava';
import { compile } from '@mirascript/mirascript';
import { registerMonacoApi, type monacoApi } from '@mirascript/monaco';
import * as monaco from '@private/monaco-editor/baseapi';

type Model = monacoApi.editor.ITextModel;
type Marker = monacoApi.editor.IMarkerData;
const publications = new WeakMap<Model, Marker[][]>();
let sequence = 0;
const api = {
    ...monaco,
    languages: {},
    editor: {
        setModelMarkers(model: Model, owner: string, markers: Marker[]) {
            publications.get(model)!.push(markers);
        },
    },
};
registerMonacoApi(api);
export const { token } = new monaco.CancellationTokenSource();

/** 单行文档使用 VS Code 的 URI 和版本约定，编译、诊断与编辑均调用真实语言服务。 */
export function openDocument(
    source: string,
    id = `file:///test-${++sequence}.mira`,
): {
    model: Model;
    state: { source: string; version: number; language: string; disposed: boolean };
    batches: Marker[][];
} {
    const state = { source, version: 1, language: 'mirascript', disposed: false };
    const model = {
        id,
        uri: monaco.Uri.parse(id),
        getValue: () => state.source,
        getLanguageId: () => state.language,
        getVersionId: () => state.version,
        isDisposed: () => state.disposed,
        getFullModelRange: () => new monaco.Range(1, 1, 1, state.source.length + 1),
        getValueInRange: (r: monaco.IRange) => state.source.slice(r.startColumn - 1, r.endColumn - 1),
        getOffsetAt: (p: monaco.IPosition) => p.column - 1,
        getPositionAt: (offset: number) => new monaco.Position(1, offset + 1),
    } as Model;
    const batches: Marker[][] = [];
    publications.set(model, batches);
    return { model, state, batches };
}

/** 从文末应用编辑，检查编辑后的源码和运行结果。 */
export async function checkEdit(
    t: ExecutionContext,
    source: string,
    edit: monacoApi.languages.WorkspaceEdit,
    expected: string,
): Promise<void> {
    const changes = edit.edits.map((entry) => {
        if (!('textEdit' in entry)) return t.fail('Expected a text edit');
        return entry.textEdit;
    });
    let output = source;
    for (const { range, text } of changes.sort((a, b) => b.range.startColumn - a.range.startColumn)) {
        output = output.slice(0, range.startColumn - 1) + text + output.slice(range.endColumn - 1);
    }
    t.is(output, expected);
    t.deepEqual((await compile(output))(), (await compile(source))());
}
