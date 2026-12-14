import { createVmContext, type VmContext } from '@mirascript/mirascript';
import type { Example } from './_examples';
import * as mirascript from '@mirascript/mirascript';
import * as mirascriptSubtle from '@mirascript/mirascript/subtle';

// 将 MiraScript 及其 subtle 模块挂载到全局对象上，供测试使用
Object.defineProperty(globalThis, 'mirascript', {
    value: { __proto__: null, ...mirascript, subtle: { __proto__: null, ...mirascriptSubtle } },
});
// globalThis 调试开关
Object.defineProperty(globalThis, 'mirascriptEnableGlobalThis', {
    value: false,
    writable: true,
});

declare global {
    var mirascriptEnableGlobalThis: boolean;
}

/** 运行脚本和编辑器提示共用当前示例的全局环境。 */
export function globals(example?: Example): VmContext {
    return createVmContext(example?.globals, globalThis.mirascriptEnableGlobalThis ? { globalThis } : null, (key) => {
        if (key === 'globalThis' && globalThis.mirascriptEnableGlobalThis) {
            return '作为 extern 导入的 JavaScript 全局对象';
        }
        if (example?.globals && key in example.globals) {
            return `来自 \`${example.file.replace(/\.[^.]+$/, '.json')}\` 的示例输入`;
        }
        return undefined;
    });
}
