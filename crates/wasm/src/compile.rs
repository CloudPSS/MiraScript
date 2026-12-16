use std::mem::take;

use mirascript_core::{CompileConfig, Compiler};
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub struct CompileResult {
    chunk: Option<Vec<u8>>,
    diagnostics: Vec<u32>,
}

#[wasm_bindgen]
impl CompileResult {
    pub fn chunk(&mut self) -> Option<Vec<u8>> {
        take(&mut self.chunk)
    }

    pub fn diagnostics(&mut self) -> Vec<u32> {
        take(&mut self.diagnostics)
    }
}

fn compile_impl(input: &str, config: &CompileConfig) -> CompileResult {
    let result = Compiler::compile(input, config);
    CompileResult {
        diagnostics: result.1,
        chunk: result.0,
    }
}

#[wasm_bindgen]
pub unsafe fn compile_buffer(script: &[u8], config: &CompileConfig) -> CompileResult {
    let script = unsafe { std::str::from_utf8_unchecked(script) };
    compile_impl(script, config)
}

#[wasm_bindgen]
pub fn compile(script: &str, config: &CompileConfig) -> CompileResult {
    compile_impl(script, config)
}

#[wasm_bindgen]
pub struct ReplCompileResult(mirascript_core::ReplCompileResult);

#[wasm_bindgen]
impl ReplCompileResult {
    pub fn chunk(&mut self) -> Option<Vec<u8>> {
        self.0.chunk.take()
    }

    pub fn diagnostics(&mut self) -> Vec<u32> {
        take(&mut self.0.diagnostics)
    }

    pub fn incomplete(&self) -> bool {
        self.0.incomplete
    }

    pub fn implicit(&self) -> bool {
        self.0.implicit
    }

    pub fn echo(&mut self) -> Option<String> {
        self.0.echo.take()
    }

    pub fn names(&mut self) -> Vec<String> {
        self.0
            .bindings
            .iter_mut()
            .map(|b| take(&mut b.name))
            .collect()
    }

    pub fn registers(&self) -> Vec<u32> {
        self.0.bindings.iter().map(|b| b.register).collect()
    }

    pub fn mutable(&self) -> Vec<u8> {
        self.0
            .bindings
            .iter()
            .map(|b| u8::from(b.mutable))
            .collect()
    }
}

#[wasm_bindgen]
pub fn compile_repl(
    script: &str,
    config: &CompileConfig,
    names: Vec<String>,
    mutable: &[u8],
) -> ReplCompileResult {
    let inputs: Vec<_> = names
        .iter()
        .zip(mutable)
        .map(|(name, flag)| (name.as_str(), *flag != 0))
        .collect();
    ReplCompileResult(Compiler::compile_repl(script, config, &inputs))
}
