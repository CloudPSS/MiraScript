use std::panic::{AssertUnwindSafe, catch_unwind};

use mirascript_core::{CompileConfig, CompileResult};
use napi::{
    Either, Env, Result, Task,
    bindgen_prelude::{AsyncTask, Object, Uint8Array, Uint32Array},
};
use napi_derive::napi;

#[napi]
pub struct JsCompileResult {
    pub chunk: Option<Uint8Array>,
    pub diagnostics: Uint32Array,
}

fn extract_args(env: &Env, script: Either<String, Uint8Array>, config: Object) -> Result<Compile> {
    let script = match script {
        Either::A(s) => s,
        Either::B(arr) => {
            let slice = arr.as_ref();
            String::from_utf8_lossy(slice).into_owned()
        }
    };
    let config: CompileConfig = env.from_js_value(config)?;
    Ok(Compile { script, config })
}

fn compile_impl(args: &Compile) -> CompileResult {
    mirascript_core::Compiler::compile(&args.script, &args.config)
}

fn to_result(data: CompileResult) -> JsCompileResult {
    let (chunk, diagnostics) = data;
    JsCompileResult {
        chunk: chunk.map(Uint8Array::new),
        diagnostics: Uint32Array::new(diagnostics),
    }
}

fn wrap_panic<F, R>(f: F) -> Result<R>
where
    F: FnOnce() -> Result<R>,
{
    catch_unwind(AssertUnwindSafe(f))
        .map_err(|_| napi::Error::from_reason("Panic occurred".to_string()))?
}

#[napi]
pub fn compile_sync(
    env: Env,
    script: Either<String, Uint8Array>,
    config: Object,
) -> Result<JsCompileResult> {
    wrap_panic(|| {
        let args = extract_args(&env, script, config)?;
        let data = compile_impl(&args);
        Ok(to_result(data))
    })
}

#[napi(object)]
pub struct ReplInput {
    pub name: String,
    pub mutable: bool,
}

#[napi(object)]
pub struct ReplBinding {
    pub name: String,
    pub mutable: bool,
    pub register: u32,
}

#[napi(object)]
pub struct ReplCompileResult {
    pub chunk: Option<Uint8Array>,
    pub diagnostics: Uint32Array,
    pub bindings: Vec<ReplBinding>,
    pub incomplete: bool,
    pub implicit: bool,
    pub echo: Option<String>,
}

#[napi]
pub fn compile_repl_sync(
    env: Env,
    script: String,
    config: Object,
    bindings: Vec<ReplInput>,
) -> Result<ReplCompileResult> {
    wrap_panic(|| {
        let config = env.from_js_value(config)?;
        let inputs: Vec<_> = bindings
            .iter()
            .map(|b| (b.name.as_str(), b.mutable))
            .collect();
        let result = mirascript_core::Compiler::compile_repl(&script, &config, &inputs);
        Ok(ReplCompileResult {
            chunk: result.chunk.map(Uint8Array::new),
            diagnostics: Uint32Array::new(result.diagnostics),
            bindings: result
                .bindings
                .into_iter()
                .map(|b| ReplBinding {
                    name: b.name,
                    mutable: b.mutable,
                    register: b.register,
                })
                .collect(),
            incomplete: result.incomplete,
            implicit: result.implicit,
            echo: result.echo,
        })
    })
}

pub struct Compile {
    pub script: String,
    pub config: CompileConfig,
}

#[napi]
impl Task for Compile {
    type Output = CompileResult;
    type JsValue = JsCompileResult;

    fn compute(&mut self) -> Result<Self::Output> {
        wrap_panic(|| Ok(compile_impl(self)))
    }

    fn resolve(&mut self, _env: Env, output: Self::Output) -> Result<Self::JsValue> {
        wrap_panic(|| Ok(to_result(output)))
    }
}

#[napi]
pub fn compile(
    env: Env,
    script: Either<String, Uint8Array>,
    config: Object,
) -> Result<AsyncTask<Compile>> {
    wrap_panic(|| {
        let args = extract_args(&env, script, config)?;
        Ok(AsyncTask::new(args))
    })
}
