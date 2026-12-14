import {
    configCheckpoint,
    createVmContext,
    VmFunction,
    type InputMode,
    type VmContext,
    type VmScript,
    type VmValue,
} from '@mirascript/mirascript';
import { lib, compileVerbose } from '@mirascript/mirascript/subtle';
import { emitIL } from './il';

/** 创建名称 */
function createFileName(mode: InputMode, fileBaseName = 'live-code'): string {
    const ext = mode === 'Script' ? 'mira' : 'miratpl';
    return `${fileBaseName}.${ext}`;
}

/** 结果条目 */
export type Result = {
    type: 'result' | 'error' | 'log' | 'trace';
    timestamp: number;
    content: Array<string | { raw: VmValue }>;
};
/** 结果 */
export type Results = {
    fileName: string;
    source: string;
    mode: InputMode;
    javascript: string | null;
    il: string | null;
    items: Result[];
};

const printOptions = { ...lib.debug_print, prefix: [] };
let cache: { fileName: string; mode: InputMode; source: string; script: VmScript; il: string } | undefined;

/** 运行 MiraScript 代码 */
export async function runMiraScript(
    source: string,
    mode: InputMode,
    context?: VmContext,
    { fileBaseName, trace, timeout }: { fileBaseName?: string; trace?: boolean; timeout?: number } = {},
): Promise<Results> {
    const results: Result[] = [];
    const start = performance.now();
    const now = () => performance.now() - start;
    const fileName = createFileName(mode, fileBaseName);
    const cached = cache?.fileName === fileName && cache.mode === mode && cache.source === source ? cache : null;

    // 编译
    let script: VmScript;
    let il: string;
    try {
        if (cached) {
            ({ script, il } = cached);
        } else {
            const compiled = await compileVerbose(source, {
                input_mode: mode,
                fileName,
                sourceMap: true,
                pretty: true,
            });
            script = compiled.script;
            il = emitIL(source, compiled.bytecode, compiled.diagnostics);
            cache = { fileName, mode, source, script, il };
        }
        if (trace) {
            const t = now();
            results.push({
                type: 'trace',
                content: [cached ? 'Reused compiled script.' : `Compilation succeeded in ${t.toFixed(2)}ms.`],
                timestamp: t,
            });
        }
    } catch (error) {
        results.push({
            type: 'error',
            content: [error instanceof Error ? error.message : String(error)],
            timestamp: now(),
        });
        return { fileName, source, mode, javascript: null, il: null, items: results };
    }

    // 运行
    try {
        const debug_print = VmFunction((...args) => {
            lib.debug_print(...args);
            const content: Result['content'] = [];
            const f = printOptions.parser(args);
            for (let i = 0; i < f.values.length; i++) {
                const template = f.templates[i] ?? '';
                content.push(template);
                const value = f.values[i]!;
                const format = f.formats[i] ?? '';
                switch (format) {
                    case '%s':
                    case '%d':
                    case '%f':
                        content.push(String(value));
                        continue;
                    case '%i':
                        content.push(Number(value).toFixed(0));
                        continue;
                    case '%o':
                    case '%O':
                        content.push({ raw: value });
                        continue;
                    case '':
                    default:
                        content.push(typeof value == 'string' ? value : { raw: value });
                        continue;
                }
            }
            content.push(f.templates[f.values.length] ?? '');
            results.push({ type: 'log', content, timestamp: now() });
        }, lib.debug_print);
        const env = createVmContext((key) => {
            if (key === 'debug_print') return debug_print;
            return context?.has(key) ? context.get(key) : undefined;
        });
        // 超时参数是全局的，只在同步执行期间切换，避免并发编译互相重置。
        const s = now();
        let result;
        if (timeout !== undefined) configCheckpoint(timeout);
        try {
            result = script(env);
        } finally {
            if (timeout !== undefined) configCheckpoint();
        }
        const t = now();
        if (trace) {
            results.push({
                type: 'trace',
                content: [`Execution succeeded in ${(t - s).toFixed(2)}ms.`],
                timestamp: t,
            });
        }
        // 独立运行的声明或 nil 表达式也需要反馈，不给已有的日志追加空结果。
        if (result != null || !results.some((item) => item.type === 'log')) {
            results.push({
                type: 'result',
                // 模板输出是成品文本，保留换行；脚本中的字符串仍按值显示引号和转义。
                content: [mode === 'Template' && typeof result === 'string' ? result : { raw: result ?? null }],
                timestamp: t,
            });
        }
    } catch (error) {
        results.push({
            type: 'error',
            content: [error instanceof Error ? error.message : String(error)],
            timestamp: now(),
        });
    }
    return { fileName, source, mode, javascript: script.toString(), il, items: results };
}
