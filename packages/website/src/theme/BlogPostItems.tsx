import type { ReactNode } from 'react';
import Link from '@docusaurus/Link';
import BlogPostItems from '@theme-original/BlogPostItems';
import type { Props } from '@theme/BlogPostItems';

/** 新文章仍是草稿时，给生产站点的博客读者提供一个入口。 */
export default function Posts(props: Props): ReactNode {
    if (props.items.length) return <BlogPostItems {...props} />;
    return (
        <section className="text--center margin-vert--xl">
            <h1>MiraScript 博客</h1>
            <p>还没有公开文章。你可以先跟着教程写一段脚本，或在浏览器里试试月面科考示例。</p>
            <Link className="button button--primary margin-right--sm" to="/tutorial/introduction/">
                阅读教程
            </Link>
            <Link className="button button--secondary" to="/playground/">
                打开编辑器
            </Link>
        </section>
    );
}
