export const SCRIPT_PREFIX = `((/** @type {VmContext} */global) => { global ??= $GlobalFallback(); try { $CpEnter();`;
export const SCRIPT_PREFIX_NO_GLOBAL = `(() => { try { $CpEnter();`;
export const REPL_PREFIX = `((global, outer, locals) => { try { $CpEnter();`;
/** 脚本前缀类型 */
export type ScriptPrefix = typeof SCRIPT_PREFIX | typeof SCRIPT_PREFIX_NO_GLOBAL | typeof REPL_PREFIX;
