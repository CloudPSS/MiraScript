use mirascript_core::{CompileConfig, Compiler, DiagnosticCode, OpCode, ReplCompileResult};

fn compile(input: &str, bindings: &[(&str, bool)]) -> ReplCompileResult {
    Compiler::compile_repl(input, &CompileConfig::default(), bindings)
}

fn has_diagnostic(result: &ReplCompileResult, code: DiagnosticCode) -> bool {
    result
        .diagnostics
        .as_chunks::<5>()
        .0
        .iter()
        .any(|d| d[4] == u32::from(code.code()))
}

#[test]
fn exports_only_the_current_root_scope() {
    let input = r#"
        let [first, _, ..mut rest] = [1, 2, 3];
        const @X = 12;
        fn check { let local = it; local is @X }
        mod m { pub let n = 9; }
        { let hidden = first; }
        let previous = 4;
    "#;
    let result = compile(input, &[("previous", true)]);
    assert!(result.chunk.is_some(), "{result:?}");
    let exported: Vec<_> = result
        .bindings
        .iter()
        .map(|b| (b.name.as_str(), b.mutable, b.register))
        .collect();
    assert_eq!(
        exported,
        [
            ("first", false, 1),
            ("rest", true, 2),
            ("@X", false, 3),
            ("check", false, 4),
            ("m", false, 5),
            ("previous", false, 6)
        ]
    );
    assert_eq!(result.echo.as_deref(), Some("previous"));
    assert!(result.implicit);
}

#[test]
fn earlier_bindings_use_the_parent_register_frame() {
    for (source, depth) in [("n += 1", 1), ("fn increment() { n += 1; n }", 2)] {
        let result = compile(source, &[("unused", false), ("n", true)]);
        let chunk = result.chunk.as_ref().unwrap();
        let len = u32::from_le_bytes(chunk[4..8].try_into().unwrap()) as usize;
        let code = &chunk[8..8 + len];
        for op in [OpCode::GetUpvalue, OpCode::SetUpvalue] {
            assert!(
                code.windows(4)
                    .any(|w| w[0] == op.code() && w[2..] == [depth, 2]),
                "{source}: {code:?}"
            );
        }
    }
}

#[test]
fn preserves_mutability_without_referencing_old_source_positions() {
    let result = compile("let a = 1; n += a", &[("n", false)]);
    assert!(result.chunk.is_none());
    assert!(!result.incomplete);
    assert!(has_diagnostic(
        &result,
        DiagnosticCode::ImmutableVariableAssignment
    ));
    assert!(!has_diagnostic(
        &result,
        DiagnosticCode::VariableDeclaredHere
    ));
    assert!(result.bindings.is_empty());
    assert!(result.echo.is_none());
    assert!(!result.implicit);
    let result = compile("let n = 2; n = 3", &[("n", true)]);
    assert!(has_diagnostic(
        &result,
        DiagnosticCode::ImmutableVariableAssignment
    ));
    assert!(has_diagnostic(
        &result,
        DiagnosticCode::VariableDeclaredHere
    ));
    let result = compile("missing = 1", &[]);
    assert!(has_diagnostic(
        &result,
        DiagnosticCode::UndefinedVariableAssignment
    ));
}

#[test]
fn echo_matches_the_final_statement_without_overriding_returns() {
    for (source, implicit, echo) in [
        ("", true, None),
        ("// comment", true, None),
        ("let a = 12", true, Some("a")),
        ("fn x {\nit is 12\n}", true, Some("x")),
        ("mod m { pub let x = 9; }", true, Some("m")),
        ("let a = 1; const @N = a;;", true, Some("@N")),
        ("let [_, (key: mut x)] = [1, (key: 2)]", true, Some("x")),
        ("let [a, b] = [1, 2]", true, None),
        ("n = 1", true, Some("n")),
        ("n += 1", true, Some("n")),
        ("[n, m] = [m, n]", true, None),
        ("let a = 1; a + n", false, None),
        ("let a = 1; nil", false, None),
        ("let a = 1; return;", false, None),
        ("return 1; let a = 1", false, None),
        ("if n { return; } let a = 1", true, Some("a")),
        ("let a = 1; debug_print(a);", true, None),
    ] {
        let result = compile(source, &[("n", true), ("m", true)]);
        assert!(result.chunk.is_some(), "{source}: {result:?}");
        assert_eq!(result.implicit, implicit, "{source}");
        assert_eq!(result.echo.as_deref(), echo, "{source}");
    }
}

#[test]
fn incomplete_input_has_no_side_effects_on_compilation() {
    let result = compile("let a = 1; fn f {\n", &[]);
    assert!(result.incomplete);
    assert!(result.chunk.is_none());
    assert!(result.bindings.is_empty());
    assert!(!result.implicit);
    assert!(result.echo.is_none());
    let source = "let a = 12; fn x { it is 12 } x(a)";
    let result = compile(source, &[]);
    assert!(result.chunk.is_some());
    assert_eq!(
        result.chunk,
        Compiler::compile(source, &CompileConfig::default()).0
    );
}
