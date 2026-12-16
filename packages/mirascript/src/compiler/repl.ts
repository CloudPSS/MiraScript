import { getModule } from '@mirascript/bindings';
import { $Upvalue } from '../vm/operations/helpers.js';
import { createVmContext, type VmAny, type VmContext, type VmValue } from '../vm/types/index.js';
import { instantiate } from './create-script.js';
import { DiagnosticCode, parseDiagnostics } from './diagnostic.js';
import { emit } from './emit/index.js';
import { CompileError } from './emit-script.js';
import { normalizeTranspileOptions } from './options.js';

/** 一次输入的求值结果。undefined 表示语句无回显，null 表示 MiraScript 的 nil。 */
export type ReplResult = { readonly incomplete: true } | { readonly incomplete: false; readonly value: VmAny };

/** 由声明及其闭包共同持有的绑定。 */
interface Binding {
    /** 标识符。 */
    readonly name: string;
    /** 是否允许重新赋值。 */
    readonly mutable: boolean;
    /** 声明执行前为 undefined。 */
    value: VmAny;
}

/** 在历史绑定和本轮新绑定上执行的脚本。 */
type ReplScript = (global: VmContext, outer: Binding[], locals: Binding[]) => VmAny;

/** 每轮输入构成一个新作用域，闭包捕获的是定义时的绑定，重新声明不会覆盖旧绑定。 */
export class ReplSession {
    private readonly bindings = new Map<string, Binding>();
    private lastResult: VmValue = null;
    private readonly globals = createVmContext(
        (key) => (key === '$' ? this.lastResult : undefined),
        () => ['$'],
    );

    /** 当前可见的名称。 */
    keys(): string[] {
        return [...new Set([...this.bindings.keys(), ...this.globals.keys()])];
    }

    /** 读取当前的绑定或全局变量。 */
    get(name: string): VmValue {
        const value = this.bindings.get(name)?.value;
        return value === undefined ? this.globals.get(name) : value;
    }

    /** 清空用户定义和上次结果。 */
    clear(): void {
        this.bindings.clear();
        this.lastResult = null;
    }

    /** 只执行本轮输入。未完成的输入由调用方续行，错误直接抛出。 */
    evaluate(source: string, fileName?: string): ReplResult {
        const options = normalizeTranspileOptions({ fileName, sourceMap: true, pretty: true });
        const previous = [...this.bindings.values()];
        const result = getModule().compileReplSync(source, options, previous);
        if (result.incomplete) return { incomplete: true };
        const { chunk, diagnostics, bindings, echo, implicit } = result;
        if (!chunk) throw new CompileError(source, diagnostics, fileName, options.diagnostic_position_encoding);
        const { sourcemaps } = parseDiagnostics(source, diagnostics, (c) => c === DiagnosticCode.SourceMap);
        const registers = {
            outer: new Set<number>(),
            locals: new Set(bindings.map((b) => b.register)),
            implicit,
        };
        const code = emit(source, chunk, sourcemaps, options, registers);
        const script = instantiate<ReplScript>(code);
        const outer: Binding[] = [];
        for (const index of registers.outer) outer[index] = previous[index - 1]!;
        const locals: Binding[] = [];
        for (const { register, name, mutable } of bindings) {
            locals[register] = { name, mutable, value: undefined };
        }
        // 旧绑定直接读写；仅在执行成功后发布已初始化的本轮声明，保留提前返回语义。
        let value = script(this.globals, outer, locals);
        if (value === undefined && echo !== undefined) {
            const declared = bindings.find((binding) => binding.name === echo);
            value = $Upvalue(declared ? locals[declared.register]!.value : this.bindings.get(echo)?.value);
        }
        for (const { register } of bindings) {
            const binding = locals[register]!;
            if (binding.value === undefined) continue;
            // 允许在当前脚本中遮蔽 $，下一轮仍然读取最后一次回显。
            if (binding.name !== '$') this.bindings.set(binding.name, binding);
        }
        if (value !== undefined) this.lastResult = value;
        return { incomplete: false, value };
    }
}
