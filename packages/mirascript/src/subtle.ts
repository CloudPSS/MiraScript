import './compiler/load-module.js';

export { OpCode, isKeyword } from '@mirascript/constants';
export * as constants from './helpers/constants.js';
export * as convert from './helpers/convert/index.js';
export { DefaultVmContext } from './vm/types/context.js';
export * as operations from './vm/operations/index.js';
export {
    serializeForDisplay,
    serialize,
    serializeNil,
    serializeBoolean,
    serializeNumber,
    serializeString,
    serializeRecordKey,
    serializeArray,
    serializeRecord,
    type SerializeOptions,
} from './helpers/serialize/index.js';
export { lib, type Lib, type VmLibOption } from './vm/lib/index.js';
export * from './compiler/diagnostic.js';
export { compileVerbose } from './compiler/verbose.js';
export { ReplSession, type ReplResult } from './compiler/repl.js';
export { emitScript } from './compiler/emit-script.js';
export { createScript, wrapScript } from './compiler/create-script.js';
export { BytecodeReader } from './compiler/bytecode/index.js';
export { generateBytecode, generateBytecodeSync, type VmBytecodeResult } from './compiler/generate-bytecode.js';
export { type GlobalReferenceChain, analyzeGlobalReferences } from './helpers/analyze.js';
