import type { InputMode, VmRecord } from '@mirascript/mirascript';

/** 在线编辑器中的示例及其可选输入。 */
export interface Example {
    /** 相对于 examples 目录的文件名，用于恢复和分享。 */
    file: string;
    /** 文件名开头的数字序号。 */
    order: number;
    /** 在示例菜单中显示的名称。 */
    name: string;
    /** 由文件扩展名决定的输入模式。 */
    mode: InputMode;
    /** 选择示例时载入的源码。 */
    source: string;
    /** 同目录下同名 JSON 对象的顶层字段。 */
    globals?: VmRecord;
    /** 标识配套 JSON 的内容，恢复旧草稿时用于提示输入变化。 */
    inputVersion: string;
}

export const EXAMPLES: Example[] = [];

/** 只在输入变化时提醒用户，链接本身不能注入额外的全局变量。 */
function inputVersion(globals: VmRecord | undefined): string {
    if (!globals) return 'none';
    let hash = 0;
    for (const byte of new TextEncoder().encode(JSON.stringify(globals))) hash = Math.imul(31, hash) + byte;
    return (hash >>> 0).toString(36);
}

// 示例很小，随编辑器一起打包，切换时同步替换源码和输入。
const files = import.meta.webpackContext('../../../../../examples/', {
    regExp: /\.(mira|miratpl|json)$/,
    mode: 'sync',
});
const keys = new Set(files.keys());

for (const key of keys) {
    const filename = key.split('/').pop()!;
    const match = /^(\d+)_(.+)\.(mira|miratpl)$/.exec(filename);
    if (!match) continue;

    const name = match[2]!
        .split('_')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
    const json = key.replace(/\.[^.]+$/, '.json');
    const globals = keys.has(json) ? files(json) : undefined;
    if (globals !== undefined && (globals === null || typeof globals !== 'object' || Array.isArray(globals))) {
        throw new TypeError(`示例输入 ${json} 的顶层必须是 JSON 对象`);
    }

    EXAMPLES.push({
        file: key.slice(2),
        order: Number.parseInt(match[1]!, 10),
        name,
        mode: match[3] === 'miratpl' ? 'Template' : 'Script',
        source: files(key) as string,
        globals: globals as VmRecord | undefined,
        inputVersion: inputVersion(globals as VmRecord | undefined),
    });
}

EXAMPLES.sort((a, b) => a.order - b.order);
