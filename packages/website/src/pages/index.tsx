import { lazy, Suspense, useEffect, useRef, useState, type JSX } from 'react';
import ExecutionEnvironment from '@docusaurus/ExecutionEnvironment';
import Link from '@docusaurus/Link';
import type { OnMount } from '@monaco-editor/react';
import Layout from '@theme/Layout';
import { version } from '@site/package.json';
import Astronaut from '@site/static/astronaut.svg';
import Flight, { starsSource } from './_flight';
import styles from './index.module.css';

const github = 'https://github.com/CloudPSS/MiraScript';
const Mira = lazy(async () => import('../components/Mira/index'));

/** 首页上的小图标。 */
function Icon({ name }: { name: 'arrow' | 'open' | 'play' | 'reset' | 'tag' | 'copy' | 'check' | 'code' }): JSX.Element {
    const paths = {
        arrow: 'M4 12h16m-7-7 7 7-7 7',
        open: 'M5 19 19 5M6 5h13v13',
        play: 'M6 4.8a1 1 0 0 1 1.5-.86l12 7.2a1 1 0 0 1 0 1.72l-12 7.2a1 1 0 0 1-1.5-.86Z',
        reset: 'M3 11a9 9 0 1 1 2 7M3 4v7h7',
        tag: 'M3 4a1 1 0 0 1 1-1h8l9 9-9 9-9-9Zm5 3a1 1 0 1 0 0 2 1 1 0 1 0 0-2',
        copy: 'M9 8h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2ZM3 15V5a2 2 0 0 1 2-2h10',
        check: 'M4 12l5 5L20 6',
        code: 'm7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
    };

    return (
        <svg
            aria-hidden="true"
            width="1em"
            height="1em"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
        >
            <path d={paths[name]} />
        </svg>
    );
}

/** 首屏。 */
function Hero(): JSX.Element {
    return (
        <header className={styles['hero']}>
            <div className={styles['sky']} aria-hidden="true" />
            <div className={styles['intro']}>
                <div className={styles['copy']}>
                    <Link className={styles['release']} href={`${github}/releases`}>
                        <Icon name="tag" /> v{version} <span>发布记录</span> <Icon name="open" />
                    </Link>
                    <h1>
                        Mira<span>Script</span>
                    </h1>
                    <p className={styles['tagline']}>简洁、安全、易嵌入的脚本语言</p>
                    <p className={styles['summary']}>以表达式为核心，数据默认不可变。同一份脚本可在浏览器、Node.js、Python 和 Rust 应用中运行。</p>
                    <div className={styles['actions']}>
                        <Link to="/tutorial/introduction/" className={styles['primary']}>
                            快速入门 <Icon name="arrow" />
                        </Link>
                        <Link to="/playground/" className={styles['secondary']}>
                            <Icon name="play" /> 在线运行
                        </Link>
                    </div>
                </div>
                <Astronaut className={styles['astronaut']} aria-hidden="true" width="690" height="530" />
            </div>
        </header>
    );
}

const features = [
    {
        title: '表达式优先',
        link: '/tutorial/introduction/',
        description: (
            <>
                把 <code>if</code>、<code>match</code> 和循环的返回值直接用于赋值和计算，少写中间变量。
            </>
        ),
        illustration: (
            <>
                <path d="m6 37 22-11 22 11-22 12Z" fill="#a38bff" />
                <path d="m6 29 22-11 22 11-22 12Z" fill="#c8baff" />
                <path d="m6 20 22-11 22 11-22 12Z" fill="#e5ddff" />
                <path d="m20 21 7-4m1 7 7-4" />
            </>
        ),
    },
    {
        title: '默认不可变',
        link: '/tutorial/variables/',
        description: (
            <>
                用 <code>let</code> 创建只读绑定。需要重新赋值时，加上 <code>mut</code> 明确标记。
            </>
        ),
        illustration: (
            <>
                <path d="M28 5Q18 12 9 13v11q0 17 19 26 19-9 19-26V13Q38 12 28 5Z" fill="#bbf5e9" />
                <path d="M28 6v43q18-9 18-25V14Q37 12 28 6" stroke="none" fill="#74dfcb" />
                <path d="m19 27 6 6 12-13" strokeWidth="3.5" />
            </>
        ),
    },
    {
        title: '空安全',
        link: '/tutorial/null-safety/',
        description: (
            <>
                访问缺失的属性会得到 <code>nil</code>，用 <code>??</code> 就能为整条访问路径提供默认值。
            </>
        ),
        illustration: (
            <>
                <path d="M28 6v37a6 6 0 1 1-12 0" stroke="currentColor" />
                <path d="M5 32a23 22 0 1 1 46 0q-6-7-14 0-9-7-18 0-8-7-14 0Z" fill="#ffb76c" />
                <path d="M19 32q0-16 9-22 9 6 9 22-9-7-18 0Z" fill="#ffe597" />
            </>
        ),
    },
];

/** 语言特性和对应的教程入口。 */
function Features(): JSX.Element {
    return (
        <section className={styles['features']} aria-label="语言特性">
            {features.map(({ title, link, description, illustration }) => (
                <Link key={title} to={link} className={styles['feature']}>
                    <svg
                        aria-hidden="true"
                        width="56"
                        height="56"
                        viewBox="0 0 56 56"
                        fill="none"
                        stroke="#322964"
                        strokeWidth="2.6"
                        strokeLinejoin="round"
                        strokeLinecap="round"
                    >
                        {illustration}
                    </svg>
                    <h2>
                        {title} <Icon name="open" />
                    </h2>
                    <p>{description}</p>
                </Link>
            ))}
        </section>
    );
}

const examples = [
    {
        title: '链式调用',
        file: 'stars.mira',
        hint: '试着修改筛选条件，看看哪些数字会被翻倍。',
        source: starsSource,
    },
    {
        title: '模式匹配',
        file: 'flight.mira',
        hint: '将速度改成 0 或 9，观察飞船的状态变化。',
        source: `let speed = 12;

match speed {
  case 0 { "待命" }
  case 1..<10 { "起飞" }
  case _ { "巡航" }
}`,
    },
    {
        title: '空安全与插值',
        file: 'pilot.mira',
        hint: '飞行员没有指定航线时，默认目的地是地球。',
        source: `let pilot = (name: "Mira");
let to = pilot.route.to ?? "地球";

"$(pilot.name) 正飞向$to"`,
    },
    {
        title: '不可变数据',
        file: 'fuel.mira',
        hint: '修改新记录的燃料值，看看原始记录会不会变。',
        source: `let ship = (fuel: 100, crew: 2);
let next = (..ship, fuel: 80);

[ship.fuel, next.fuel]`,
    },
];

/** 示例接近视口时再加载编辑器，静态页面保留可读的源码。 */
function Examples(): JSX.Element {
    const [active, setActive] = useState(examples[0]!);
    const [drafts, setDrafts] = useState<Record<string, string>>({});
    const [instance, setInstance] = useState<Parameters<OnMount>[0]>();
    const [visible, setVisible] = useState(false);
    const panel = useRef<HTMLDivElement>(null);
    const source = drafts[active.file] ?? active.source;

    useEffect(() => {
        if (!ExecutionEnvironment.canUseIntersectionObserver) {
            setVisible(true);
            return;
        }
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry?.isIntersecting) {
                    setVisible(true);
                    observer.disconnect();
                }
            },
            { rootMargin: '240px' },
        );
        observer.observe(panel.current!);
        return () => observer.disconnect();
    }, []);

    /** 切换示例前保存当前草稿，离开首页后自动丢弃。 */
    function selectExample(example: typeof active): void {
        if (active === example) return;
        if (instance) setDrafts({ ...drafts, [active.file]: instance.getValue() });
        setInstance(undefined);
        setActive(example);
    }

    /** 与编辑器的 Ctrl+Enter 共用运行操作。 */
    function run(): void {
        void instance?.getAction('run-mirascript')?.run();
    }

    const preview = <pre>{source}</pre>;
    return (
        <section className={styles['demo']} aria-labelledby="examples-heading">
            <div className={styles['topics']}>
                <h2 id="examples-heading">动手试一试</h2>
                <p>选择示例，编辑代码，点击「运行」查看结果。</p>
                <div className={styles['choices']}>
                    {examples.map((example) => (
                        <button type="button" key={example.file} aria-pressed={active === example} onClick={() => selectExample(example)}>
                            {example.title} <Icon name="arrow" />
                        </button>
                    ))}
                </div>
            </div>
            <div ref={panel} className={styles['workbench']}>
                <div className={styles['toolbar']}>
                    <Icon name="code" /> {active.file}
                    <button
                        type="button"
                        disabled={!instance}
                        onClick={() => {
                            instance?.setValue(active.source);
                            run();
                        }}
                    >
                        <Icon name="reset" /> 重置
                    </button>
                    <button type="button" className={styles['run']} disabled={!instance} onClick={run} title="Ctrl+Enter">
                        <Icon name="play" /> 运行
                    </button>
                </div>
                <div className={styles['editor']}>
                    <Suspense fallback={preview}>
                        {visible ? (
                            <Mira
                                key={active.file}
                                value={source}
                                mode="Script"
                                autoRun={source === active.source}
                                onMount={(mounted) => {
                                    mounted.updateOptions({
                                        codeLens: false,
                                        wordWrap: 'on',
                                        padding: { top: 8, bottom: 8 },
                                        renderLineHighlight: 'none',
                                    });
                                    setInstance(mounted);
                                }}
                            />
                        ) : (
                            preview
                        )}
                    </Suspense>
                </div>
                <p className={styles['hint']}>{active.hint}</p>
            </div>
        </section>
    );
}

const runtimes = [
    { name: 'Node.js', command: 'npm install @mirascript/mirascript', dir: 'packages/mirascript' },
    { name: 'Python', command: 'pip install mirascript', dir: 'crates/python' },
    { name: 'Rust', command: 'cargo add mirascript', dir: 'crates/mirascript' },
];

/** 按运行环境提供安装命令与接入示例。 */
function Install(): JSX.Element {
    const [runtime, setRuntime] = useState(runtimes[0]!);
    const [status, setStatus] = useState('');

    useEffect(() => {
        if (!status) return;
        const timer = setTimeout(() => setStatus(''), 2400);
        return () => clearTimeout(timer);
    }, [status]);

    /** 剪贴板不可用时提示手动复制。 */
    async function copyCommand(): Promise<void> {
        try {
            await navigator.clipboard.writeText(runtime.command);
            setStatus('已复制');
        } catch {
            setStatus('请手动复制命令');
        }
    }

    return (
        <section className={styles['install']} aria-labelledby="install-heading">
            <h2 id="install-heading">在项目中使用 MiraScript</h2>
            <div className={styles['runtimes']}>
                {runtimes.map((item) => (
                    <button
                        type="button"
                        key={item.name}
                        aria-pressed={item === runtime}
                        onClick={() => {
                            setRuntime(item);
                            setStatus('');
                        }}
                    >
                        {item.name}
                    </button>
                ))}
            </div>
            <div className={styles['command']}>
                <code>{runtime.command}</code>
                <button type="button" onClick={() => void copyCommand()} aria-label="复制安装命令" title="复制安装命令">
                    <Icon name={status === '已复制' ? 'check' : 'copy'} />
                </button>
                <span role="status">{status}</span>
            </div>
            <Link href={`${github}/tree/main/${runtime.dir}#readme`}>
                查看 {runtime.name} 示例 <Icon name="open" />
            </Link>
        </section>
    );
}

/** MiraScript 主页。 */
export default function Home(): JSX.Element {
    return (
        <Layout title="MiraScript" description="MiraScript 是一门表达式优先、数据默认不可变的脚本语言，可嵌入浏览器、Node.js、Python 和 Rust 应用。">
            <main className={styles['home']}>
                <Hero />
                <Features />
                <Flight />
                <Examples />
                <Install />
                <footer className={styles['footer']}>
                    <span>MiraScript · CloudPSS</span>
                    <Link href={`${github}/blob/main/LICENSE`}>MIT License</Link>
                    <Link href={github}>
                        GitHub <Icon name="open" />
                    </Link>
                </footer>
            </main>
        </Layout>
    );
}
