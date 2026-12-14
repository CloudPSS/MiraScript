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
    /** 草稿首次使用的示例输入版本。旧链接中可能缺失。 */
    inputVersion: string | undefined;
}

const STORAGE_PREFIX = 'mirascript-playground-state-';
const defaultState: State = {
    example: EXAMPLES[0],
    mode: EXAMPLES[0]?.mode ?? 'Script',
    source: EXAMPLES[0]?.source ?? 'debug_print("Hello, World!");',
    inputVersion: EXAMPLES[0]?.inputVersion,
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
        mode:
            mode === 'Template' || mode === 'Script'
                ? mode
                : (example?.mode ?? (file?.endsWith('.miratpl') ? 'Template' : defaultState.mode)),
        source: source ?? example?.source ?? defaultState.source,
        inputVersion:
            source == null || source === example?.source
                ? example?.inputVersion
                : (read('inputs') ?? (file && !example ? 'missing' : undefined)),
    };
}

/** 原样示例跟随仓库更新，只有编辑过的草稿才保存源码及输入版本。 */
function updateUrl({ example, mode, source, inputVersion }: State): void {
    const hash = new URLSearchParams(location.hash.slice(1));
    if (example) hash.set('example', example.file);
    else hash.delete('example');
    if (mode === example?.mode && source === example?.source) hash.delete('mode');
    else hash.set('mode', mode);
    if (source === example?.source) {
        hash.delete('source');
    } else {
        const compressed = deflateSync(new TextEncoder().encode(source), { level: 9 });
        hash.set('source', fromUint8Array(compressed, true));
    }
    if (inputVersion && source !== example?.source) hash.set('inputs', inputVersion);
    else hash.delete('inputs');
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

        // 当前标签页打开另一条分享链接（包括前进、后退）时，重置撤销历史和运行结果。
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
        if ('example' in changes || next.source === next.example?.source)
            next.inputVersion = next.example?.inputVersion;
        current.current = next;
        setState(next);
        if (next.example) localStorage.setItem(STORAGE_PREFIX + 'example', next.example.file);
        else localStorage.removeItem(STORAGE_PREFIX + 'example');
        localStorage.setItem(STORAGE_PREFIX + 'mode', next.mode);
        if (next.source === next.example?.source) localStorage.removeItem(STORAGE_PREFIX + 'source');
        else localStorage.setItem(STORAGE_PREFIX + 'source', next.source);
        if (next.inputVersion && next.source !== next.example?.source)
            localStorage.setItem(STORAGE_PREFIX + 'inputs', next.inputVersion);
        else localStorage.removeItem(STORAGE_PREFIX + 'inputs');
        updateUrl(next);
    };

    return [state, update, revision];
}
