import { useEffect, useMemo, useRef, type JSX } from 'react';
import { configCheckpoint } from '@mirascript/mirascript';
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
    const [state, setState] = usePlaygroundState();
    const context = useMemo(() => globals(state.example), [state.example]);
    const lang = state.mode === 'Script' ? 'mirascript' : 'mirascript-template';
    const run = useRef<(source: string) => Promise<void>>(async () => {
        /* noop */
    });
    useEffect(() => {
        let active = true;
        run.current = async (source: string) => {
            try {
                configCheckpoint(800);
                const results = await runMiraScript(source, state.mode, context, 'playground', true);
                if (active) setResults(results);
            } finally {
                configCheckpoint();
            }
        };
        return () => {
            active = false;
        };
    }, [state.mode, context, setResults]);
    return (
        <>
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
                        setResults(null);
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
            <Editor
                key={state.example?.file}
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
                    setState({ source: value });
                }}
            />
        </>
    );
}
