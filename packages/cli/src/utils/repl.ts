import { start, Recoverable } from 'node:repl';
import { homedir } from 'node:os';
import path from 'node:path';
import { once } from 'node:events';
import { isNativeError } from 'node:util/types';
import styles from 'ansi-styles';
import { getVmFunctionInfo, isVmModule, type VmAny } from '@mirascript/mirascript';
import { constants, ReplSession, serializeRecordKey } from '@mirascript/mirascript/subtle';
import { print } from './print.js';
import { format, noColor } from './color.js';
import { completeRepl } from './repl-completion.js';

/** 直接展示模块导出，避免把名为 valueOf 的导出当成记录转换方法调用。 */
function printResult(value: VmAny, depth = 3): string {
    if (isVmModule(value)) {
        const name = format(value.toString(true), styles.magenta);
        if (!depth) return name;
        const fields = value.keys().map((key) => {
            const label = format(serializeRecordKey(key), styles.whiteBright);
            let member;
            try {
                member = value.get(key);
            } catch {
                // 提前 return 可能使模块成员未初始化。
                return `${label}: ${format('<uninitialized>', styles.gray)}`;
            }
            return `${label}: ${printResult(member, depth - 1)}`;
        });
        return `${name} (${fields.join(', ')})`;
    }
    if (
        typeof value === 'function' &&
        value.name !== constants.VM_FUNCTION_ANONYMOUS_NAME &&
        !getVmFunctionInfo(value)?.fullName
    ) {
        return format(`<function ${value.name}>`, styles.cyan);
    }
    return print(value, depth);
}

/** 启动 REPL */
export async function startRepl(): Promise<void> {
    const session = new ReplSession();
    const repl = start({
        useColors: !noColor,
        useGlobal: false,
        ignoreUndefined: true,
        eval(cmd, _, fileName, callback) {
            let result;
            try {
                result = session.evaluate(cmd.replaceAll(/\r\n?/g, '\n'), fileName);
            } catch (err) {
                callback(err as Error, undefined);
                return;
            }
            if (result.incomplete) {
                callback(new Recoverable(new SyntaxError('Incomplete input')), undefined);
            } else {
                callback(null, result.value);
            }
        },
        completer: (line: string) => completeRepl(line, session),
        writer: (value: VmAny | Error) => {
            if (isNativeError(value)) {
                return `${value.name}: ${value.message}`;
            }
            return printResult(value);
        },
    });
    repl.setupHistory({
        filePath: path.resolve(homedir(), '.mirascript_repl_history'),
        removeHistoryDuplicates: true,
        onHistoryFileLoaded: (err) => {
            // Ignore error if history file does not exist
        },
    });
    repl.on('reset', () => session.clear());
    await once(repl, 'exit');
}
