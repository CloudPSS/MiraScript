import { useEffect, useState, type ComponentProps, type JSX } from 'react';
import type Mira from './index';

/** 加载失败时保留源码，重试时重新请求编辑器模块。 */
export default function LazyMira({ preview, ...props }: ComponentProps<typeof Mira> & { preview: JSX.Element }): JSX.Element {
    const [Editor, setEditor] = useState<typeof Mira | 'loading' | 'failed'>('loading');
    useEffect(() => {
        if (Editor !== 'loading') return;
        let active = true;
        void import('./index').then(
            ({ default: Component }) => {
                if (active) setEditor(() => Component);
            },
            () => {
                if (active) setEditor('failed');
            },
        );
        return () => {
            active = false;
        };
    }, [Editor]);

    if (Editor === 'loading') return preview;
    if (Editor === 'failed') {
        return (
            <>
                {preview}
                <button type="button" className="button button--secondary button--sm" onClick={() => setEditor('loading')}>
                    重试加载编辑器
                </button>
            </>
        );
    }
    return <Editor {...props} />;
}
