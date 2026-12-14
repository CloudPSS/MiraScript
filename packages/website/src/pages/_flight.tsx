import type { CSSProperties, JSX } from 'react';
import styles from './_flight.module.css';

const stops = [
    { code: 'stars', result: '[3, 1, 8, 5, 2]', color: '#c1a5ff' },
    { code: '::filter(fn { it > 2 })', result: '[3, 8, 5]', color: '#74e6df' },
    { code: '::map(fn { it * 2 })', result: '[6, 16, 10]', color: '#ffacb9' },
    { code: '::sort()', result: '[6, 10, 16]', color: '#ffdc83' },
] as const;

// 航线的每个站点也是下方链式调用示例的一行代码。
export const starsSource = `let stars = ${stops[0].result};\n\n${stops.map(({ code }) => code).join('\n  ')}`;

const route = 'M26 109 Q70 86 125 86 C209 86 265 0 375 86 S535 153 625 86 S770 -2 875 86 Q931 127 970 43';

/** 每个星球位于对应列的中心，按飞船到达顺序点亮。 */
function stopStyle(index: number): CSSProperties {
    return { '--planet': stops[index]!.color, '--arrival': `${24 + index * 15}%` } as CSSProperties;
}

/** 火箭沿 SVG 轨迹的切线转向，机头朝向局部坐标的正 X 轴。 */
function Rocket(): JSX.Element {
    return (
        <g data-rocket="" className={styles['rocket']} style={{ offsetPath: `path("${route}")` }}>
            <g className={styles['vehicle']} strokeLinejoin="round">
                <path d="M-22-8Q-41-12-66 0Q-39 12-22 8Z" fill="#ff9254" />
                <path d="M-22-5Q-38-6-53 0Q-35 6-22 5Z" fill="#fff3a4" />
                <g stroke="#211b51" strokeWidth="2.6">
                    <path d="M8-12Q-7-30-30-26L-20-8V8L-30 26Q-7 30 8 12" fill="#9a85ff" />
                    <path d="M-15-9H-27V9H-15" fill="#ffc971" />
                    <path d="M-19-11Q13-27 42 0Q13 27-19 11Z" fill="#fcfdff" />
                    <path d="M-18 6Q17 13 40 0Q13 25-18 10Z" fill="#c0c9ff" stroke="none" />
                    <path d="M23-12Q32-10 42 0Q32 10 23 12Q29 0 23-12Z" fill="#ff8c87" />
                    <circle cx="6" r="9.5" fill="#8a7af8" />
                    <circle cx="6" r="6" fill="#9dfaff" strokeWidth="1.6" />
                    <path d="M-6 0Q-13-6-32 0Q-13 6-6 0Z" fill="#a890ff" strokeWidth="2" />
                </g>
                <circle cx="4" cy="-2" r="2.5" fill="white" />
            </g>
        </g>
    );
}

/** 用一条连续航线展示扩展调用的输入、中间值和返回值。 */
export default function Flight(): JSX.Element {
    return (
        <section className={styles['flight']} aria-labelledby="flight-heading">
            <div className={styles['stars']} aria-hidden="true" />
            <h2 id="flight-heading">
                用 <code>::</code> 串起每一步
            </h2>
            <p>筛出大于 2 的数，翻倍后按升序排列。</p>
            <div className={styles['chart']}>
                <svg viewBox="0 0 1000 170" fill="none" aria-hidden="true" className={styles['track']}>
                    <defs>
                        <linearGradient id="flight-trail">
                            {stops.map(({ code, color }, index) => (
                                <stop key={code} offset={index / (stops.length - 1)} stopColor={color} />
                            ))}
                        </linearGradient>
                    </defs>
                    <path d={route} stroke="#c4bbff" strokeWidth="2" strokeDasharray="4 7" opacity=".65" />
                    <path d={route} className={styles['trail']} pathLength="1" stroke="url(#flight-trail)" strokeWidth="3" />
                    {stops.map(({ code }, index) => (
                        <g key={code} style={stopStyle(index)} transform={`translate(${125 + 250 * index} 86)`}>
                            <g className={styles['planet']}>
                                <circle className={styles['pulse']} r="32" stroke="currentColor" strokeWidth="1.5" />
                                <circle r="22" fill="currentColor" />
                                <path d="M4-22A22 22 0 0 1-12 18Q19 16 4-22" fill="#542278" opacity=".28" />
                                <path d="M-15-7Q-13-12-7-15" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".8" />
                                {index % 2 === 0 ? (
                                    <g fill="#573480" opacity=".26">
                                        <circle cx="6" cy="-4" r="5" />
                                        <circle cx="-5" cy="8" r="3" />
                                        <circle cx="11" cy="6" r="2" />
                                    </g>
                                ) : (
                                    <path d="M-22-3C-48-1-41 7 0 7S48-1 22-3" stroke="#fff1d2" strokeWidth="4" transform="rotate(-22)" />
                                )}
                            </g>
                        </g>
                    ))}
                    <Rocket />
                </svg>
                <ol>
                    {stops.map(({ code, result }, index) => (
                        <li key={code} style={stopStyle(index)}>
                            <code>{code}</code>
                            <samp>{result}</samp>
                        </li>
                    ))}
                </ol>
            </div>
        </section>
    );
}
