import { useId, useState, type JSX } from 'react';
import type { OnMount } from '@monaco-editor/react';
import type { InputMode, VmAny } from '@mirascript/mirascript';
import type { Results as Results } from './runner';
import { getMonacoContext, setMonacoContext } from './monaco-context';
import { useMonaco } from './monaco';
import Editor, { RetryEditor } from './editor';
import styles from './index.module.css';
import ResultItem from './result';

/** 结果显示 */
function Results({ results, outdated }: { results: Results; outdated: boolean }): JSX.Element {
    return (
        <pre className={`${styles['results']} ${outdated ? styles['results-outdated'] : ''}`}>
            {results.items.map((item, index) => (
                <ResultItem key={index} item={item} styles={styles} />
            ))}
        </pre>
    );
}

/** MiraScript 编辑器 */
export default function Mira({
    value,
    mode,
    title,
    readOnly,
    autoRun,
    context,
    onMount,
}: {
    value: string;
    mode: InputMode | 'Doc';
    title?: string;
    readOnly?: boolean;
    autoRun?: boolean;
    context?: Record<string, VmAny>;
    onMount?: OnMount;
}): JSX.Element {
    const lineCount = value.split('\n').length;
    const [draft, setDraft] = useState(value);
    const [results, setResults] = useState<Results | null>(null);
    const [resultsOutdated, setResultsOutdated] = useState(true);
    const language = mode === 'Template' ? 'mirascript-template' : mode === 'Doc' ? 'mirascript-doc' : 'mirascript';
    const path = `markdown:///${useId()}/live-editor${title ? `?title=${encodeURIComponent(title)}` : ''}`;
    const { monaco, failed } = useMonaco();
    const editor = monaco && (
        <div className={styles['editor-holder']}>
            <Editor
                path={path}
                className={styles['editor']}
                value={value}
                theme="vs-dark"
                language={language}
                loading={<></>}
                options={{
                    scrollBeyondLastLine: false,
                    minimap: { enabled: false },
                    scrollbar: { ignoreHorizontalScrollbarInContentHeight: true, alwaysConsumeMouseWheel: false },
                    fontSize: 14.4,
                    lineHeight: 14.4 * 1.45,
                    lineDecorationsWidth: 0,
                    lineNumbersMinChars: Math.floor(Math.log10(lineCount)) + 3,
                    readOnly: readOnly,
                }}
                onMount={(editor, monaco: typeof import('@private/monaco-editor')) => {
                    setMonacoContext(editor.getModel(), context);
                    onMount?.(editor, monaco);

                    if (mode === 'Doc') {
                        return;
                    }

                    // 长脚本在 Worker 中编译，返回顺序可能和运行顺序不同。
                    let latestRun = 0;
                    editor.addAction({
                        id: 'run-mirascript',
                        label: '运行',
                        keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter],
                        run: async (editor) => {
                            const model = editor.getModel();
                            if (!model) return;
                            const runId = ++latestRun;
                            const code = model.getValue();
                            const { runMiraScript } = await import('./runner');
                            if (runId !== latestRun || model.isDisposed()) return;
                            const results = await runMiraScript(code, mode, getMonacoContext(model));
                            if (runId !== latestRun || model.isDisposed()) return;
                            setResults(results);
                            setResultsOutdated(code !== model.getValue());
                        },
                    });
                    if (autoRun) {
                        void editor.getAction('run-mirascript')?.run();
                    }
                }}
                onChange={(source) => {
                    setDraft(source ?? '');
                    setResultsOutdated(true);
                }}
            />
        </div>
    );
    const hasResults = results && results.items.length > 0;
    return (
        <>
            <div className={`${styles['host']} ${hasResults ? styles['with-results'] : ''}`}>
                {editor}
                <pre className={styles['pre']} aria-hidden={editor ? true : undefined}>
                    <code>{draft} </code>
                </pre>
            </div>
            {failed && <RetryEditor />}
            {hasResults ? <Results results={results} outdated={resultsOutdated} /> : null}
        </>
    );
}
