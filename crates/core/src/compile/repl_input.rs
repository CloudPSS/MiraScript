use crate::{
    CompileConfig, Compiler, DiagnosticCode::*, Keyword, Operator, Script, SourceDiagnostic, Token,
    TokenKind, diagnostic::DiagnosticsCollector, lexer, parser::Statement,
};

/// Only a final top-level statement may omit its semicolon. The parser already
/// inserted a zero-width token, so keeping the AST preserves all source offsets.
fn optional_semicolon(script: &Script<'_>, end: usize) -> bool {
    if script.1.is_some() {
        return false;
    }
    match script.0.last() {
        Some(
            Statement::Bind(.., semi)
            | Statement::Const(.., semi)
            | Statement::Rebind(.., semi)
            | Statement::Assign(.., semi)
            | Statement::Return(.., semi),
        ) => semi.range == (end..end),
        _ => false,
    }
}

/// Missing tokens are anchored at the previous token's end, before any trivia.
fn missing_at_end(diagnostics: &[SourceDiagnostic], end: usize) -> bool {
    diagnostics.iter().filter(|d| d.error.is_error()).all(|d| {
        d.range.end == end
            && matches!(
                d.error,
                MissingCloseBrace
                    | MissingOpenBrace
                    | MissingCloseBracket
                    | MissingCloseParen
                    | MissingOpenParenAfterExtension
                    | MissingFunctionName
                    | MissingModuleName
                    | MissingBindOperator
                    | MissingSemicolon
                    | ExpressionExpected
                    | PatternExpected
                    | BadArraySpread
                    | UnterminatedString
                    | UnterminatedInterpolation
            )
    })
}

/// An incomplete operand can make the expression parser backtrack as far as
/// the start of a call. Check a possible continuation with the parser itself,
/// without emitting code or reporting diagnostics from the probe.
fn accepts_suffix(input: &str, suffix: &str, config: &CompileConfig) -> bool {
    let source = format!("{input}\n{suffix}");
    let mut compiler = Compiler::new(&source, config);
    let Some(tokens) = compiler.lex() else {
        return false;
    };
    compiler.parse(&tokens).is_some()
        && missing_at_end(&compiler.diagnostics_collector, source.len())
}

pub(super) fn classify(
    input: &str,
    tokens: &[Token<'_>],
    script: Option<&Script<'_>>,
    diagnostics: &mut DiagnosticsCollector<'_, '_>,
) -> bool {
    let Some((_, tokens)) = tokens.split_last() else {
        return false;
    };
    let end = tokens.last().map_or(0, |t| t.range.end);
    if script.is_some_and(|s| optional_semicolon(s, end))
        && let Some(index) = diagnostics
            .iter()
            .rposition(|d| d.error == MissingSemicolon && d.range == (end..end))
    {
        diagnostics.remove(index);
    }

    if !diagnostics.iter().any(|d| d.error.is_error()) {
        // Trivia is discarded in builds without the formatter. An unfinished
        // block comment swallows a token on the next line, a line comment cannot.
        let tail = &input[end..];
        if tail.trim().is_empty() {
            return false;
        }
        let probe = format!("{tail}\n;");
        return lexer::lex(&mut lexer::to_input(&probe, diagnostics.config))
            .is_ok_and(|tokens| tokens.len() == 1);
    }
    if missing_at_end(diagnostics, end) {
        return diagnostics
            .iter()
            .any(|d| d.error.is_error() && d.error != MissingSemicolon);
    }

    // Only retry cases where insufficient input can change how earlier
    // tokens parse, e.g. an incomplete index can look like a separate array.
    if !diagnostics.iter().any(|d| {
        matches!(
            d.error,
            UnknownExpression
                | UnknownPattern
                | UnexpectedToken
                | InvalidTypeCall
                | MissingCloseBracket
        )
    }) {
        return false;
    }
    let Some(last) = tokens.last() else {
        return false;
    };
    let accepts = |suffix| accepts_suffix(&input[..end], suffix, diagnostics.config);
    match last.kind {
        TokenKind::Keyword(Keyword::Const) => return accepts("@x"),
        TokenKind::Keyword(Keyword::For) => return accepts("x in x"),
        TokenKind::Operator(Operator::Question) if accepts("x : x") => return true,
        _ => {}
    }
    if diagnostics.iter().any(|d| d.error == MissingCloseBracket) && (accepts("]") || accepts("x]"))
    {
        return true;
    }
    if tokens.iter().any(|t| *t == Operator::Question) && accepts(": x") {
        return true;
    }
    if tokens.iter().any(|t| *t == Keyword::For) && accepts("in x") {
        return true;
    }
    accepts("x")
}

#[cfg(test)]
mod tests {
    use super::*;
    use State::*;

    #[derive(Debug, PartialEq)]
    enum State {
        Complete,
        Incomplete,
        Invalid,
    }

    fn check(source: &str, expected: State) {
        let config = CompileConfig::default();
        let mut compiler = Compiler::new(source, &config);
        let tokens = compiler.lex().unwrap();
        let script = compiler.parse(&tokens);
        let diagnostics = &mut compiler.diagnostics_collector;
        let result = if classify(source, &tokens, script.as_ref(), diagnostics) {
            Incomplete
        } else if diagnostics.iter().any(|d| d.error.is_error()) {
            Invalid
        } else {
            Complete
        };
        assert_eq!(result, expected, "{source:?}: {:?}", **diagnostics);
    }

    #[test]
    fn accepts_final_statement_without_changing_script_mode() {
        for source in [
            "let a = 12 // trailing comment\n",
            "let [x, mut y] = [1, 2] /* ok */",
            "const @N = 12",
            "a = 4",
            "a += 5",
            "[a,b] = [b,a]",
            "let a = 1; return a",
        ] {
            check(source, Complete);
            assert!(
                Compiler::compile(source, &CompileConfig::default())
                    .0
                    .is_none()
            );
        }
        for source in [
            "fn x {\nit is 12\n}",
            "let a = 1; a + 2",
            "let a = 1; // /*",
            "/* done */",
            r#""/*""#,
            "",
        ] {
            check(source, Complete);
        }
    }

    #[test]
    fn continues_incomplete_input() {
        for source in [
            "fn x {\nit is 12\n",
            "fn x(a,",
            "fn x(a)",
            "mod m { pub let a =",
            "let x = { let a = 1",
            "let [a,",
            "let mut",
            "let a = // pending",
            "const",
            "[1,",
            "foo[",
            "foo[1",
            "a.",
            "x::",
            "x::map",
            "type(",
            "a +=",
            "1 + // wait\n",
            "fn f { max(1, 2) +",
            "[1, 2 +",
            "x is",
            "true ?",
            "true ? 1",
            "for",
            "for i",
            "for i in",
            "if true { 1 } else",
            "match 1 { case",
            "\"hello\n",
            "\"hello $(1 +\n",
            "/* unclosed",
            "let a = 1 /* unclosed\n",
            "1 + /* unclosed",
        ] {
            check(source, Incomplete);
        }
    }

    #[test]
    fn rejects_errors_that_more_input_cannot_fix() {
        for source in [
            "let a = ;",
            "let a = 1 a",
            "fn f { return 1 }",
            "fn f { let x = 1 x",
            "let x = { let a = 1 }",
            "let = 1",
            "const a = 1",
            "1 + )",
            "1 * *",
            "1 + ;",
            "let x = 1 + ;",
            "1 2 +",
            "([)]",
            "[1 2",
            "fn {",
            "type()",
            "let x = 1 y /* trailing */",
            "let a = ; /* open",
        ] {
            check(source, Invalid);
        }
    }
}
