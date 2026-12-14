import { useEffect, useMemo, useRef, type JSX } from 'react';
import Editor from '@site/src/components/Mira/editor';
import { setMonacoContext } from '@site/src/components/Mira/monaco-context';
import { runMiraScript, type Results } from '@site/src/components/Mira/runner';
import { EXAMPLES } from './_examples';
import { globals } from './_globals';
import { usePlaygroundState } from './_state-manager';
import styles from './index.module.css';

/** 编辑面板属性 */
type EditorPanelProps = {
    setResults: React.Dispatch<React.SetStateAction<Results | null>>;
};

/** 编辑面板 */
export default function EditorPanel({ setResults }: EditorPanelProps): JSX.Element {
    const [state, setState, revision] = usePlaygroundState();
    const context = useMemo(() => globals(state.example), [state.example]);
    const inputChanged = state.inputVersion !== state.example?.inputVersion && (state.example?.globals || state.inputVersion);
    const lang = state.mode === 'Script' ? 'mirascript' : 'mirascript-template';
    const run = useRef<(source: string) => Promise<void>>(async () => {
        /* noop */
    });
    useEffect(() => {
        setResults(null);
        let latestRun = 0;
        run.current = async (source: string) => {
            const id = ++latestRun;
            const results = await runMiraScript(source, state.mode, context, {
                fileBaseName: 'playground',
                trace: true,
                timeout: 800,
            });
            if (id === latestRun) setResults(results);
        };
        return () => {
            latestRun++;
        };
    }, [state.mode, state.example, context, revision, setResults]);
    return (
        <>
            <div className={styles['editor-toolbar']}>
                <div className={styles['editor-header']}>
                    <h3>编辑器</h3>
                    <label htmlFor="example-select">示例</label>
                    <select
                        id="example-select"
                        className={styles['editor-options']}
                        value={state.example?.file ?? ''}
                        onChange={(e) => {
                            const example = EXAMPLES.find((item) => item.file === e.target.value);
                            setState(example ? { example, mode: example.mode, source: example.source } : { example });
                        }}
                    >
                        <option value="">自定义</option>
                        {EXAMPLES.map((example) => (
                            <option key={example.file} value={example.file}>
                                {example.name}
                            </option>
                        ))}
                    </select>
                    <label htmlFor="mode-select">模式</label>
                    <select
                        id="mode-select"
                        value={state.mode}
                        className={styles['editor-options']}
                        onChange={(e) => {
                            const mode = e.target.value as 'Script' | 'Template';
                            setState({ mode });
                        }}
                    >
                        <option value="Script">Script</option>
                        <option value="Template">Template</option>
                    </select>
                    <button className={styles['editor-options']} onClick={() => void run.current(state.source)} title="Ctrl+Enter">
                        运行
                    </button>
                </div>
                {inputChanged && (
                    <div role="status" className={styles['input-warning']}>
                        {state.example
                            ? '此草稿的示例输入可能已变化。运行时将使用当前版本，请核对变量名。'
                            : '找不到此草稿对应的示例。已保留源码，运行时没有配套输入。'}
                        <button type="button" onClick={() => setState({ inputVersion: state.example?.inputVersion })}>
                            已核对
                        </button>
                    </div>
                )}
            </div>
            <Editor
                key={`${revision}:${state.example?.file ?? ''}`}
                wrapperProps={{ className: styles['editor-content'] }}
                language={lang}
                value={state.source}
                path="file:///playground"
                options={{
                    wordWrap: 'on',
                    wrappingIndent: 'indent',
                    minimap: { renderCharacters: false },
                }}
                onMount={(editor, monaco: typeof import('@private/monaco-editor')) => {
                    setMonacoContext(editor.getModel(), context);
                    editor.addAction({
                        id: 'run-mirascript',
                        label: '运行',
                        keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter],
                        run: async (editor) => run.current(editor.getValue()),
                    });
                }}
                onChange={(value) => {
                    setState({ source: value ?? '' });
                }}
            />
        </>
    );
}
