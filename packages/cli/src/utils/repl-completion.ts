import { isVmArray, isVmCallable, isVmModule, isVmRecord, type VmValue } from '@mirascript/mirascript';
import { constants, DefaultVmContext, operations } from '@mirascript/mirascript/subtle';

/** 会话和可补全的复合值共有的只读接口。 */
interface CompletionContext {
    /** 可见名称。 */
    keys(): readonly string[];
    /** 按名称读取当前值。 */
    get(name: string): VmValue | undefined;
}

const reserved = new Set<string>(constants.RESERVED_KEYWORDS);
const keywords = constants.KEYWORDS.filter((name) => !reserved.has(name));

// 完整的字符串作为一个整体跳过，未闭合的引号和注释则终止补全。
const tokens = new RegExp(
    [
        String.raw`/\*.*?\*/`,
        String.raw`(?<raw>@+)(?<delimiter>['"\x60]).*?\k<delimiter>\k<raw>`,
        String.raw`(?<quote>['"\x60])(?:\\.|(?!\k<quote>)[^\\])*\k<quote>`,
        String.raw`(?<unfinished>//|/\*|@*['"\x60])`,
        constants.REG_IDENTIFIER.source,
        String.raw`\d+|::|\.\.|\S`,
    ].join('|'),
    'gsu',
);

/** 点号后允许标识符和序数。 */
function isField(key: string): boolean {
    return constants.REG_IDENTIFIER_FULL.test(key) || constants.REG_ORDINAL_FULL.test(key);
}

/** 不执行输入中的表达式，也不读取外部对象。 */
function members(parent: CompletionContext, name: string, prefix: string): CompletionContext | undefined {
    const value = parent.get(name);
    if (isVmModule(value)) return value;
    if (isVmArray(value)) {
        // 下标逐位补全，避免为大型数组枚举全部键。
        return {
            keys: () =>
                [prefix, ...Array.from('0123456789', (digit) => prefix + digit)].filter(
                    (key) => constants.REG_ORDINAL_FULL.test(key) && Number(key) < value.length,
                ),
            get: (key) => (constants.REG_ORDINAL_FULL.test(key) ? value[Number(key)] : undefined),
        };
    }
    if (!isVmRecord(value)) return undefined;
    return {
        keys: () => Object.keys(value),
        get: (key) => (operations.$Has(value, key) ? operations.$Get(value, key) : undefined),
    };
}

/** 补全光标前的名称或静态成员路径，只替换最后一个词。 */
export function completeRepl(line: string, context: CompletionContext): [string[], string] {
    const parts: string[] = [];
    for (const match of line.matchAll(tokens)) {
        if (match.groups?.['unfinished']) return [[], ''];
        if (!match[0].startsWith('/*')) parts.push(match[0]);
    }
    const last = parts.at(-1);
    const prefix = last && line.endsWith(last) && isField(last) ? parts.pop()! : '';
    const path: string[] = [];
    while (parts.at(-1) === '.') {
        parts.pop();
        const name = parts.pop();
        if (!name || !isField(name)) return [[], prefix];
        path.push(name);
    }

    const extension = parts.at(-1) === '::';
    let scope = context;
    if (path.at(-1) === 'global') {
        path.pop();
        scope = {
            keys: () => [...DefaultVmContext.keys(), '$'],
            get: (name) => (name === '$' ? context.get(name) : DefaultVmContext.get(name)),
        };
    }
    try {
        for (const key of path.reverse()) {
            const next = members(scope, key, prefix);
            if (!next) return [[], prefix];
            scope = next;
        }
        const names = scope.keys().filter((name) => {
            if (!name.startsWith(prefix) || !isField(name)) return false;
            if (!extension) return true;
            const value = scope.get(name);
            return isVmCallable(value) || isVmModule(value);
        });
        if (scope === context) {
            const options = extension ? ['global', 'type'] : keywords;
            names.push(...options.filter((name) => name.startsWith(prefix)));
        }
        return [[...new Set(names)].sort(), prefix];
    } catch {
        // 未定义的名称或尚未初始化的模块成员不影响继续输入。
        return [[], prefix];
    }
}
