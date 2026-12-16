import type { Writable } from 'type-fest';
import { DIAGNOSTIC_MESSAGES, DiagnosticCode, type DiagnosticPositionEncoding } from '@mirascript/constants';
import type { ScriptInput } from './types.js';
import { isSafeInteger } from '../helpers/utils.js';

export { DiagnosticCode };

/** 获取 {@link DiagnosticCode} 对应的消息 */
export function getDiagnosticMessage(code: DiagnosticCode): string | null {
    if (code < 0 || code >= 0xffff || !isSafeInteger(code)) {
        throw new RangeError(`Invalid DiagnosticCode: ${code}`);
    }
    return DIAGNOSTIC_MESSAGES[code] ?? null;
}

/** 生成诊断消息的字符串 */
export function formatDiagnosticMessage(code: DiagnosticCode, $0?: string | (() => string | undefined)): string {
    let template = getDiagnosticMessage(code);
    if (!template) {
        return `Unknown diagnostic code: ${code}`;
    }
    if (template.includes(`$0`)) {
        const replacement = (typeof $0 == 'function' ? $0() : $0) ?? '';
        // Replace each '$' in the captured text with '$$$$' so that after replaceAll processes
        // the string and interprets '$' as a special placeholder, we still end up with literal
        // '$$' in the final message. The quadruple dollar signs here are intentional.
        template = template.replaceAll(`$0`, replacement.replaceAll('$', '$$$$'));
    }
    return template;
}

/** 获取诊断消息的级别 */
export function getDiagnosticSeverity(code: DiagnosticCode): 'error' | 'warning' | 'info' | 'hint' | 'tag' | undefined {
    if (code > DiagnosticCode.ErrorStart && code < DiagnosticCode.ErrorEnd) {
        return 'error';
    } else if (code > DiagnosticCode.WarningStart && code < DiagnosticCode.WarningEnd) {
        return 'warning';
    } else if (code > DiagnosticCode.InfoStart && code < DiagnosticCode.InfoEnd) {
        return 'info';
    } else if (code > DiagnosticCode.HintStart && code < DiagnosticCode.HintEnd) {
        return 'hint';
    } else if (code > DiagnosticCode.TagStart && code < DiagnosticCode.TagEnd) {
        return 'tag';
    } else {
        return undefined;
    }
}

/**
 * A range in the editor. This interface is suitable for serialization.
 */
export interface IRange {
    /**
     * Line number on which the range starts (starts at 1).
     */
    readonly startLineNumber: number;
    /**
     * Column on which the range starts in line `startLineNumber` (starts at 1).
     */
    readonly startColumn: number;
    /**
     * Line number on which the range ends.
     */
    readonly endLineNumber: number;
    /**
     * Column on which the range ends in line `endLineNumber`.
     */
    readonly endColumn: number;
}

/** 源代码诊断信息 */
interface SourceDiagnosticBase<T extends DiagnosticCode = DiagnosticCode> {
    /** 代码 */
    readonly code: T;
    /** 位置 */
    readonly range: IRange;
}

/** 源代码诊断信息 */
export interface SourceDiagnostic<T extends DiagnosticCode = DiagnosticCode> extends SourceDiagnosticBase<T> {
    /** 引用 */
    readonly references: ReadonlyArray<SourceReference<T>>;
}
/** 源代码引用信息 */
export interface SourceReference<T extends DiagnosticCode = DiagnosticCode> extends SourceDiagnosticBase<T> {
    /** 反向引用 */
    readonly diagnostic: SourceDiagnostic<T>;
}

/** 解析后的诊断信息 */
interface ParsedDiagnostics {
    /** 错误诊断信息 */
    errors: SourceDiagnostic[];
    /** 警告诊断信息 */
    warnings: SourceDiagnostic[];
    /** 信息诊断信息 */
    infos: SourceDiagnostic[];
    /** 提示诊断信息 */
    hints: SourceDiagnostic[];
    /** 标签诊断信息 */
    tags: SourceDiagnostic[];

    /** 引用诊断信息 */
    references: SourceReference[];
    /** 标签引用诊断信息 */
    tagsReferences: SourceReference[];

    /** 代码映射信息 */
    sourcemaps: IRange[];
}

const { ReferenceStart, ReferenceEnd, TagRefStart, TagRefEnd, SourceMap } = DiagnosticCode;
/** 分析诊断信息，{@link diagnostic_position_encoding} 不能设为 `None` */
export function parseDiagnostics(
    source: ScriptInput,
    diagnostics: Uint32Array,
    filter?: (code: DiagnosticCode) => boolean,
): ParsedDiagnostics {
    const parsed: Array<Writable<SourceDiagnostic & SourceReference>> = [];
    const bufLen = diagnostics.length;
    for (let i = 0; i < bufLen; i += 5) {
        const code: DiagnosticCode = diagnostics[i + 4]!;
        if (filter && !filter(code)) {
            continue;
        }
        const startLineNumber = diagnostics[i]!;
        const startColumn = diagnostics[i + 1]!;
        const endLineNumber = diagnostics[i + 2]!;
        const endColumn = diagnostics[i + 3]!;
        parsed.push({
            code,
            range: {
                startLineNumber,
                startColumn,
                endLineNumber,
                endColumn,
            },
        } as Writable<SourceDiagnostic & SourceReference>);
    }

    const _errors: SourceDiagnostic[] = [];
    const _warnings: SourceDiagnostic[] = [];
    const _infos: SourceDiagnostic[] = [];
    const _hints: SourceDiagnostic[] = [];
    const _tags: SourceDiagnostic[] = [];
    const _references: SourceReference[] = [];
    const _tagsReferences: SourceReference[] = [];
    const _sourcemaps: IRange[] = [];
    for (let i = 0; i < parsed.length; i++) {
        const diagnostic = parsed[i]!;
        const { code } = diagnostic;
        if (code === SourceMap) {
            _sourcemaps.push(diagnostic.range);
            continue;
        }
        switch (getDiagnosticSeverity(code)) {
            case 'error':
                _errors.push(diagnostic);
                break;
            case 'warning':
                _warnings.push(diagnostic);
                break;
            case 'info':
                _infos.push(diagnostic);
                break;
            case 'hint':
                _hints.push(diagnostic);
                break;
            case 'tag':
                _tags.push(diagnostic);
                break;
            case undefined:
            default:
                // 非法诊断代码，跳过
                continue;
        }
        diagnostic.references = [];
        while (i + 1 < parsed.length) {
            const ref = parsed[i + 1]!;
            let isRef = false;
            if (ref.code > TagRefStart && ref.code < TagRefEnd) {
                isRef = true;
                _tagsReferences.push(ref);
            }
            if (ref.code > ReferenceStart && ref.code < ReferenceEnd) {
                isRef = true;
                _references.push(ref);
            }
            if (!isRef) {
                break;
            }
            i++;
            ref.diagnostic = diagnostic;
            (diagnostic.references as SourceReference[]).push(ref);
        }
    }
    return {
        errors: _errors,
        warnings: _warnings,
        infos: _infos,
        hints: _hints,
        tags: _tags,
        references: _references,
        tagsReferences: _tagsReferences,
        sourcemaps: _sourcemaps,
    };
}

/** 生成诊断 range 的字符串 */
function formatRange(range: IRange): string {
    if (range.startLineNumber === range.endLineNumber) {
        if (range.startColumn === range.endColumn) {
            return `${range.startLineNumber}:${range.startColumn}`;
        }
        return `${range.startLineNumber}:${range.startColumn}-${range.endColumn}`;
    }
    return `${range.startLineNumber}:${range.startColumn}-${range.endLineNumber}:${range.endColumn}`;
}

/** 按编译器使用的列编码提取源码。行号和列号均从 1 开始，右端点不含在内。 */
function readRange(lines: string[], range: IRange, encoding?: DiagnosticPositionEncoding): string {
    const { startLineNumber, startColumn, endLineNumber, endColumn } = range;
    const selected = lines.slice(startLineNumber - 1, endLineNumber);
    return selected
        .map((line, index) => {
            const start = index === 0 ? startColumn - 1 : 0;
            const end = index === endLineNumber - startLineNumber ? endColumn - 1 : undefined;
            if (encoding === 'Utf16') return line.slice(start, end);
            if (encoding === 'Utf32') return [...line].slice(start, end).join('');
            // 编译器默认使用 UTF-8 字节偏移。
            const bytes = new TextEncoder().encode(line);
            return new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes.subarray(start, end));
        })
        .join('\n');
}

/** 生成诊断消息的字符串 */
export function formatDiagnostics(
    diagnostics: Iterable<SourceDiagnostic>,
    source: ScriptInput,
    fileName: string | undefined,
    encoding?: DiagnosticPositionEncoding,
): string[] {
    let lines: string[] | undefined;
    const messageOf = ({ code, range }: SourceDiagnosticBase) =>
        formatDiagnosticMessage(code, () => {
            lines ??= (
                typeof source === 'string' ? source : new TextDecoder('utf-8', { ignoreBOM: true }).decode(source)
            ).split('\n');
            return readRange(lines, range, encoding);
        });
    const rangePrefix = fileName ? `${fileName}:` : '';
    const messages: string[] = [];
    for (const diagnostic of diagnostics) {
        const range = formatRange(diagnostic.range);
        const codeName = DiagnosticCode[diagnostic.code] || `Unknown`;
        let message = messageOf(diagnostic);
        for (const ref of diagnostic.references) {
            const refRange = formatRange(ref.range);
            message += `\n    (${refRange}): ${messageOf(ref)}`;
        }
        messages.push(`  ${codeName}(${rangePrefix}${range}): ${message}`);
    }
    return messages;
}
