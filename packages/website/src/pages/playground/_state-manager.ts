import { useEffect, useRef, useState } from 'react';
import type { InputMode } from '@mirascript/mirascript';
import { EXAMPLES, type Example } from './_examples';
import { fromUint8Array, toUint8Array } from 'js-base64';
import { deflateSync, inflateSync } from 'fflate';

/** 状态 */
export interface State {
    /** 当前示例，编辑源码后仍保留它的输入。 */
    example: Example | undefined;
    /** 当前编辑器模式 */
    mode: InputMode;
    /** 当前编辑器内容 */
    source: string;
}

const STORAGE_PREFIX = 'mirascript-playground-state-';
const defaultState: State = {
    example: EXAMPLES[0],
    mode: EXAMPLES[0]?.mode ?? 'Script',
    source: EXAMPLES[0]?.source ?? 'debug_print("Hello, World!");',
};

/** 解压分享链接中的源码。 */
function fromHash(value: string | null): string | undefined {
    if (!value) return undefined;
    try {
        return new TextDecoder().decode(inflateSync(toUint8Array(value)));
    } catch {
        return undefined;
    }
}

/** 从同一处恢复源码、模式和示例，避免旧分享链接带入本地的示例变量。 */
function restoreState(): State {
    const hash = new URLSearchParams(location.hash.slice(1));
    const sharedSource = fromHash(hash.get('source'));
    const shared = sharedSource !== undefined || hash.has('example');
    const read = (key: string) => (shared ? hash.get(key) : localStorage.getItem(STORAGE_PREFIX + key));
    const source = shared ? sharedSource : read('source');
    const file = read('example');
    const example = EXAMPLES.find((item) => item.file === file) ?? (source == null ? defaultState.example : undefined);
    const mode = hash.get('mode') ?? read('mode');
    return {
        example,
        mode: mode === 'Template' || mode === 'Script' ? mode : (example?.mode ?? defaultState.mode),
        source: source ?? example?.source ?? defaultState.source,
    };
}

/** 分享时只记录示例文件名，输入从同名 JSON 重新载入。 */
function updateUrl({ example, mode, source }: State): void {
    const hash = new URLSearchParams(location.hash.slice(1));
    if (example) hash.set('example', example.file);
    else hash.delete('example');
    hash.set('mode', mode);
    const compressed = deflateSync(new TextEncoder().encode(source), { level: 9 });
    hash.set('source', fromUint8Array(compressed, true));
    history.replaceState(history.state, '', `#${hash.toString()}`);
}

/** 演练场上下文 */
export function usePlaygroundState(): [State, (state: Partial<State>) => void, number] {
    const [state, setState] = useState(defaultState);
    const [revision, setRevision] = useState(0);
    const current = useRef(state);
    useEffect(() => {
        current.current = restoreState();
        setState(current.current);

        // 当前标签页打开另一条分享链接（包括前进、后退）时，丢弃旧模型和运行结果。
        const onHashChange = (): void => {
            current.current = restoreState();
            setState(current.current);
            setRevision((previous) => previous + 1);
        };

        const saveUrlToClipboard = (e: KeyboardEvent): void => {
            if (!(e.ctrlKey || e.metaKey) || e.key !== 's') return;
            e.preventDefault();
            updateUrl(current.current);
            void navigator.clipboard.writeText(location.href);
        };
        globalThis.addEventListener('keydown', saveUrlToClipboard);
        globalThis.addEventListener('hashchange', onHashChange);
        return () => {
            globalThis.removeEventListener('keydown', saveUrlToClipboard);
            globalThis.removeEventListener('hashchange', onHashChange);
        };
    }, []);

    const update = (changes: Partial<State>): void => {
        const next = { ...current.current, ...changes };
        current.current = next;
        setState(next);
        if (next.example) localStorage.setItem(STORAGE_PREFIX + 'example', next.example.file);
        else localStorage.removeItem(STORAGE_PREFIX + 'example');
        localStorage.setItem(STORAGE_PREFIX + 'mode', next.mode);
        localStorage.setItem(STORAGE_PREFIX + 'source', next.source);
        updateUrl(next);
    };

    return [state, update, revision];
}
