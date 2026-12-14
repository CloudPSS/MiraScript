import { lazy, Suspense, useEffect, useRef, useState, type ComponentProps, type JSX } from 'react';
import ExecutionEnvironment from '@docusaurus/ExecutionEnvironment';
import styles from './index.module.css';

const Mira = lazy(async () => import('./index'));
const activate = new WeakMap<Element, () => void>();
let observer: IntersectionObserver | undefined;

/** 同一篇文档的代码块共用观察器，首次接近视口后保留编辑器和草稿。 */
export default function MDXCodeBlock(props: ComponentProps<typeof Mira>): JSX.Element {
    const host = useRef<HTMLDivElement>(null);
    const [active, setActive] = useState(false);

    useEffect(() => {
        const block = host.current;
        if (!block || active || props.mode === 'Doc') return;
        if (!ExecutionEnvironment.canUseIntersectionObserver) {
            setActive(true);
            return;
        }
        observer ??= new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (entry.isIntersecting) activate.get(entry.target)?.();
                }
            },
            { rootMargin: '240px' },
        );
        activate.set(block, () => setActive(true));
        observer.observe(block);
        return () => {
            observer?.unobserve(block);
            activate.delete(block);
        };
    }, [active, props.mode]);

    // 服务端、加载期间和只读语法说明使用相同的静态布局。
    const preview = (
        <div ref={host} className={styles['host']}>
            <pre className={styles['pre']}>
                <code>{props.value} </code>
            </pre>
        </div>
    );
    if (!active) return preview;
    return (
        <Suspense fallback={preview}>
            <Mira {...props} />
        </Suspense>
    );
}
