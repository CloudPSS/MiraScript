import ExecutionEnvironment from '@docusaurus/ExecutionEnvironment';
import type { languages, Uri } from '@private/monaco-editor';
import { useSyncExternalStore } from 'react';
import { loader } from '@monaco-editor/react';
import { registerTypeScript } from './monaco-typescript';
import { registerMiraScript } from './monaco-mirascript';
import { registerIL } from './il/monaco';

/** 加载 monaco */
async function loadMonaco(): Promise<typeof import('@private/monaco-editor')> {
    // 默认入口的顶层 await 会缓存首次加载失败，分开请求以支持原地重试。
    const { localize } = await import('@private/monaco-editor/localize');
    await localize();
    const [monaco] = await Promise.all([
        import('@private/monaco-editor/main'),
        import('@private/monaco-editor/style.css'),
    ]);
    monaco.editor.setTheme('vs-dark');

    await registerMiraScript(monaco);
    registerTypeScript(monaco);
    registerIL(monaco);

    monaco.editor.registerCommand('run-mirascript', (_, uri: Uri) => {
        const model = monaco.editor.getModel(uri);
        if (!model) return;
        const editor = monaco.editor.getEditors().find((e) => e.getModel() === model);
        if (!editor) return;
        void editor.getAction('run-mirascript')?.run();
    });
    monaco.languages.registerCodeLensProvider(
        ['mirascript', 'mirascript-template', 'mirascript-doc'].map((language) => ({ language, scheme: 'markdown' })),
        {
            provideCodeLenses(model, token) {
                const { uri } = model;
                const query = uri.query ? new URLSearchParams(uri.query) : null;
                const title = query?.get('title') ?? '';
                const lenses: languages.CodeLens[] = [];
                if (title) {
                    lenses.push({
                        range: { startLineNumber: 1, startColumn: 1, endLineNumber: 1, endColumn: 1 },
                        id: 'title',
                        command: {
                            id: '',
                            title: title,
                            arguments: [model.uri],
                        },
                    });
                }
                if (model.getLanguageId() !== 'mirascript-doc') {
                    lenses.push({
                        range: { startLineNumber: 1, startColumn: 1, endLineNumber: 1, endColumn: 1 },
                        id: 'run-mirascript',
                        command: {
                            id: 'run-mirascript',
                            title: '运行 (Ctrl+Enter)',
                            arguments: [model.uri],
                        },
                    });
                } else if (!lenses.length) {
                    lenses.push({
                        range: { startLineNumber: 1, startColumn: 1, endLineNumber: 1, endColumn: 1 },
                        id: 'placeholder',
                        command: {
                            id: '',
                            title: '',
                            arguments: [model.uri],
                        },
                    });
                }
                return { lenses };
            },
        },
    );
    return monaco;
}

/** null 表示正在加载。 */
type MonacoState = typeof import('@private/monaco-editor') | 'failed' | null;
let state: MonacoState = null;
const listeners = new Set<() => void>();

/** 同一页面的所有示例共用一次加载和重试。 */
function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

/** 通知当前所有编辑器更新状态。 */
function publish(next: MonacoState): void {
    state = next;
    for (const listener of listeners) listener();
}

/** 首次加载或重试 Monaco。 */
async function initialize(): Promise<void> {
    try {
        const monaco = await loadMonaco();
        // loader.init() 只会初始化一次。成功后才注册实例，避免它永久缓存失败的 Promise。
        loader.config({ monaco });
        publish(monaco);
    } catch {
        publish('failed');
    }
}

if (ExecutionEnvironment.canUseDOM) void initialize();

/** 首个重试请求开始后，其他示例同步返回加载状态。 */
export function retryMonaco(): void {
    if (state !== 'failed') return;
    publish(null);
    void initialize();
}

/** 服务端和客户端水合期间显示静态源码。 */
export function useMonaco(): { monaco: typeof import('@private/monaco-editor') | null; failed: boolean } {
    const current = useSyncExternalStore(
        subscribe,
        () => state,
        () => null,
    );
    return { monaco: current === 'failed' ? null : current, failed: current === 'failed' };
}
