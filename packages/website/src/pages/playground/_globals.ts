import { createVmContext, type VmContext } from '@mirascript/mirascript';
import type { Example } from './_examples';

/** 运行和提示只接收示例数据，分享的代码不能借助 extern 访问浏览器全局对象。 */
export function globals(example?: Example): VmContext {
    if (!example?.globals) return createVmContext();
    const file = example.file.replace(/\.[^.]+$/, '.json');
    return createVmContext(example.globals, null, () => `来自 \`${file}\` 的示例输入`);
}
