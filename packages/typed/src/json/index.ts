import { type JSONSchema, $schema } from 'json-schema-typed';
import type { Type } from '../parser.js';
import { toJSONSchemaImpl } from './impl.js';
import { neverSchema } from './boolean.js';

export type { JSONSchema } from 'json-schema-typed';

/** Options for toJSONSchema */
export interface ToJSONSchemaOptions {
    /** When true, allow missing/extra object fields and omit tuple length constraints. */
    loose?: boolean;
    /** Include the JSON Schema dialect declaration. Defaults to true. */
    $schema?: boolean;
}

/** Converts a Type object into JSON Schema */
export function toJSONSchema(
    type: Type,
    options?: ToJSONSchemaOptions & { $schema?: true },
): JSONSchema.Interface & { $schema: typeof $schema };
/** Converts a Type object into JSON Schema */
export function toJSONSchema(type: Type, options: ToJSONSchemaOptions): JSONSchema.Interface;
/** Converts a Type object into JSON Schema */
export function toJSONSchema(type: Type, options?: ToJSONSchemaOptions): JSONSchema.Interface {
    const schema = toJSONSchemaImpl(type, { loose: options?.loose ?? false });
    const result = (options?.$schema ?? true) ? { $schema } : {};
    // 布尔模式在内部按对象身份识别，不能把根级选项写回共享对象。
    if (schema === neverSchema) return { not: {}, ...result };
    return { ...schema, ...result };
}
