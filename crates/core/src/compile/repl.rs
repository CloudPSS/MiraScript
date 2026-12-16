use crate::{
    CompileConfig, Compiler, InputMode, Script, SerializedDiagnostics,
    emitter::ReplEnvironment,
    parser::{ArrayElementBase, Expression, Pattern, RecordElementBase, Statement},
};

/// A new binding in the current submission's root function.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ReplBinding {
    pub name: String,
    pub mutable: bool,
    /// One-based register in the root function, regardless of declaration order.
    pub register: u32,
}

/// The host must retain the exported registers as live bindings, including
/// registers captured by functions or modules created in this submission.
#[derive(Debug, Default)]
pub struct ReplCompileResult {
    pub chunk: Option<Vec<u8>>,
    pub diagnostics: SerializedDiagnostics,
    pub bindings: Vec<ReplBinding>,
    /// More input can complete this submission.
    pub incomplete: bool,
    /// Binding to display if execution reaches the implicit nil return.
    pub echo: Option<String>,
    /// The root function ends with a compiler-generated return without a value.
    pub implicit: bool,
}

impl Compiler<'_, '_> {
    /// Compile a single interactive script. Previous bindings are supplied as
    /// (name, mutable) pairs, in register order starting at 1 in the parent
    /// frame. No other script or closure frame is shared between submissions.
    pub fn compile_repl(
        input: &str,
        config: &CompileConfig,
        bindings: &[(&str, bool)],
    ) -> ReplCompileResult {
        let config = CompileConfig {
            input_mode: InputMode::Script,
            diagnostic_error: true,
            ..config.clone()
        };
        let mut compiler = Compiler::new(input, &config);
        let Some(tokens) = compiler.lex() else {
            return ReplCompileResult {
                diagnostics: compiler.encode_diagnostics(),
                ..Default::default()
            };
        };
        let script = compiler.parse(&tokens);
        let incomplete = super::repl_input::classify(
            input,
            &tokens,
            script.as_ref(),
            &mut compiler.diagnostics_collector,
        );
        let mut result = ReplCompileResult {
            incomplete,
            ..Default::default()
        };
        if !incomplete
            && let Some(script) = script
            && !compiler.diagnostics_collector.iter().any(|d| d.is_error())
        {
            result.chunk = compiler.emit_with_environment(
                &script,
                Some(ReplEnvironment {
                    imports: bindings,
                    output: &mut result,
                }),
            );
            if result.chunk.is_none() {
                result = ReplCompileResult::default();
            } else if result.implicit {
                result.echo = echo_name(&script).map(str::to_owned);
            }
        }
        result.diagnostics = compiler.encode_diagnostics();
        result
    }
}

fn echo_name<'s>(script: &Script<'s>) -> Option<&'s str> {
    use Statement::{Assign, Bind, Const, Function, Module, Rebind};

    match script.0.iter().rfind(|stmt| !stmt.is_empty())? {
        Function(_, _, name, ..) | Module(_, _, name, _) | Const(_, _, name, ..) => {
            name.to_id_name()
        }
        Assign(target, ..) => match target.as_ref() {
            Expression::Variable(name) => name.to_id_name(),
            _ => None,
        },
        Bind(_, _, pattern, ..) | Rebind(pattern, ..) => {
            let mut names = Vec::new();
            collect_names(pattern, &mut names);
            match names.as_slice() {
                [name] => Some(*name),
                _ => None,
            }
        }
        _ => None,
    }
}

fn collect_names<'s>(pattern: &Pattern<'s>, names: &mut Vec<&'s str>) {
    use Pattern::*;

    match pattern {
        Bind(_, name) => names.extend(name.to_id_name()),
        Grouping(_, inner, _) | Not(_, inner) => collect_names(inner, names),
        And(left, _, right) | Or(left, _, right) => {
            collect_names(left, names);
            collect_names(right, names);
        }
        Array(_, items, _) => {
            for item in items {
                let (ArrayElementBase::Element(inner) | ArrayElementBase::Spread(_, inner)) =
                    &**item;
                collect_names(inner, names);
            }
        }
        Record(_, items, _) => {
            use RecordElementBase::*;
            for item in items {
                let (Named(_, _, inner)
                | InterpolateNamed(_, _, inner)
                | OmitNamed(_, inner)
                | Unnamed(inner)
                | Spread(_, inner)) = &**item;
                collect_names(inner, names);
            }
        }
        _ => {}
    }
}
