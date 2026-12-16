import { useMemo, useRef, useState, type JSX } from 'react';
import { useColorMode } from '@docusaurus/theme-common';
import { Editor as InnerEditor, type EditorProps } from '@monaco-editor/react';
import { retryMonaco, useMonaco } from './monaco';
import type { IDisposable } from '@private/monaco-editor';

/** Monaco 模块加载失败时保留当前源码并提供重试入口。 */
export function RetryEditor(): JSX.Element {
    return (
        <button type="button" className="button button--secondary button--sm" onClick={retryMonaco}>
            重试加载编辑器
        </button>
    );
}

/** Monaco editor */
export default function Editor(props: EditorProps): JSX.Element {
    const { colorMode } = useColorMode();
    const { monaco, failed } = useMonaco();
    const [element, setElement] = useState<HTMLElement | null>(null);
    const overlayRef = useRef<HTMLDivElement & IDisposable>(null);
    const overlay = useMemo(() => {
        if (monaco && element) {
            return monaco.utils.createOverflowWidgetsDomNode(element);
        }
        return null;
    }, [monaco, element]);
    if (!monaco) {
        return (
            <section {...props.wrapperProps} style={{ height: '100%', overflow: 'auto' }}>
                {failed && <RetryEditor />}
                <pre>{props.value ?? props.defaultValue}</pre>
            </section>
        );
    }
    props = { ...props };
    props.theme ??= colorMode === 'dark' ? 'vs-dark' : 'vs-light';
    props.options = {
        fontFamily: 'var(--ifm-font-family-monospace)',
        fontLigatures: true,
        automaticLayout: true,
        tabSize: 2,
        'semanticHighlighting.enabled': true,
        formatOnType: true,
        formatOnPaste: true,
        ...props.options,
    };
    props.wrapperProps = {
        ...props.wrapperProps,
        ref: setElement,
    };
    const { onMount } = props;
    props.onMount = (editor, monaco: typeof import('@private/monaco-editor')) => {
        editor.onDidDispose(() => {
            overlayRef.current?.dispose();
            overlayRef.current = null;
        });
        onMount?.(editor, monaco);
    };
    if (overlay) {
        props.options.useShadowDOM = true;
        props.options.overflowWidgetsDomNode = overlay;
        if (overlayRef.current !== overlay) {
            overlayRef.current?.dispose();
            overlayRef.current = overlay;
        }
    }
    return <InnerEditor {...props} />;
}
