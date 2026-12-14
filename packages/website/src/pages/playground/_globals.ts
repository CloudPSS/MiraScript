import type { VmContext } from '@mirascript/mirascript';
import type { Example } from './_examples';
import * as mirascript from '@mirascript/mirascript';
import * as mirascriptSubtle from '@mirascript/mirascript/subtle';

Object.defineProperty(globalThis, 'mirascript', {
    value: { ...mirascript, subtle: mirascriptSubtle },
});

/** 运行脚本和编辑器提示共用当前示例的全局环境。 */
export function globals(example?: Example): VmContext {
    return mirascript.createVmContext(example?.globals, { globalThis }, (key) => {
        if (key === 'globalThis') return '作为 extern 导入的 JavaScript 全局对象';
        if (example?.globals) return `来自 \`${example.file.replace(/\.[^.]+$/, '.json')}\` 的示例输入`;
        return undefined;
    });
}
