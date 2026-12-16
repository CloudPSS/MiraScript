use std::ops::{Deref, DerefMut};

use crate::{
    ReplBinding, ReplCompileResult,
    diagnostic::SourceRange,
    emitter::variable::Variable,
    parser::{ArrayElementBase, AstWalker as _, Expression, ParameterList, Pattern, Statement},
};

use super::{
    Emitter, OpCode,
    closure::Closure,
    emitter_pub::ModuleExports,
    opcode::{OpParam, OpParamTrait, Register},
    variable::BindType,
};

pub(super) struct Closures(Vec<Closure>);

impl Closures {
    pub fn new() -> Self {
        Self(Vec::new())
    }
    pub fn current(&mut self) -> &mut Closure {
        self.last_mut().unwrap()
    }
    pub fn add_reg(&mut self) -> Register {
        self.current().add_reg()
    }
    pub fn enter(&mut self, late_binding: bool, arg_len: usize) {
        self.push(Closure::new(late_binding, arg_len));
    }
    pub fn exit(&mut self) {
        self.pop();
    }
    pub fn initialize_variable(&mut self, variable: &mut Variable) -> Register {
        let reg = if !variable.has_register() {
            let reg = self.current().add_reg();
            variable.set_register(reg);
            reg
        } else {
            variable.register()
        };
        variable.initialize();
        reg
    }
}

impl Deref for Closures {
    type Target = Vec<Closure>;

    fn deref(&self) -> &Self::Target {
        &self.0
    }
}
impl DerefMut for Closures {
    fn deref_mut(&mut self) -> &mut Self::Target {
        &mut self.0
    }
}

impl<'s, 'c> Emitter<'s, 'c> {
    pub fn declare_block(
        &mut self,
        stmts: &'s Vec<Statement<'s>>,
        expr: &'s Option<Box<Expression<'s>>>,
        exports: &mut ModuleExports<'s, 'c>,
    ) {
        for stmt in stmts {
            self.declare_statement(stmt, exports);
        }
        if let Some(expr) = expr {
            self.declare_expression(expr);
        }
    }
    pub fn emit_block(
        &mut self,
        stmts: &'s Vec<Statement<'s>>,
        expr: &'s Option<Box<Expression<'s>>>,
        scope_range: SourceRange,
        ret: Register,
        brk: Option<Register>,
    ) -> bool {
        // 提升函数实现
        for stmt in stmts {
            if matches!(stmt, Statement::Function(..)) {
                self.emit_statement(stmt, brk);
            }
        }
        let mut has_never = false;
        for stmt in stmts {
            if !matches!(stmt, Statement::Function(..)) {
                let never = self.emit_statement(stmt, brk);
                has_never |= never;
            }
        }
        if let Some(expr) = expr {
            self.emit_expression(expr, ret, brk);
        } else if !has_never && !ret.is_empty() {
            self.op_nil(scope_range.end..scope_range.end, ret);
        };
        has_never
    }
    pub fn emit_fn(
        &mut self,
        ret: Register,
        name_range: SourceRange,
        scope_start: usize,
        args: &'s Option<ParameterList<'s>>,
        body: &'s Expression<'s>,
    ) {
        let Expression::Block(_, stmts, expr, cp) = body else {
            // unreachable!("Expected block expression");
            return;
        };
        self.emit_fn_like(
            ret,
            name_range,
            scope_start..cp.range.start,
            args,
            (stmts, expr),
            None,
        );
    }
    pub fn emit_fn_like(
        &mut self,
        ret: Register,
        name_range: SourceRange,
        scope_range: SourceRange,
        args: &'s Option<ParameterList<'s>>,
        (stmts, expr): (&'s Vec<Statement<'s>>, &'s Option<Box<Expression<'s>>>),
        repl: Option<&mut ReplCompileResult>,
    ) {
        let arg_len = args.as_ref().map_or(1, |args| args.len());
        let mut has_var_args = false;
        self.closures.enter(true, arg_len);
        self.enter_scope(scope_range.clone());

        let pos = self.chunk.code.len();
        self.chunk.code.push(OpCode::Func.code());
        self.diagnostics
            .push(crate::DiagnosticCode::SourceMap, name_range);

        if let Some(args) = args {
            for (i, arg) in args.iter().enumerate() {
                match arg.deref() {
                    ArrayElementBase::Element(arg) => {
                        if let Pattern::Bind(kw_mut, id_token) = arg.deref() {
                            self.declare_parameter(
                                i,
                                Some(id_token),
                                id_token.range(),
                                kw_mut.is_some(),
                                BindType::Parameter,
                            );
                        } else {
                            self.declare_parameter(
                                i,
                                None,
                                arg.range(),
                                false,
                                BindType::PatternParameter,
                            );
                            self.declare_pattern(
                                arg,
                                Some(BindType::ParameterSubPattern),
                                &None,
                                &mut None,
                            );
                        }
                    }
                    ArrayElementBase::Spread(_, arg) => {
                        if let Pattern::Bind(kw_mut, id_token) = arg.deref() {
                            self.declare_parameter(
                                i,
                                Some(id_token),
                                id_token.range(),
                                kw_mut.is_some(),
                                BindType::RestParameter,
                            );
                        } else {
                            self.declare_parameter(
                                i,
                                None,
                                arg.range(),
                                false,
                                BindType::RestPatternParameter,
                            );
                            self.declare_pattern(
                                arg,
                                Some(BindType::ParameterSubPattern),
                                &None,
                                &mut None,
                            );
                        }
                        has_var_args = true;
                    }
                }
            }
        } else {
            self.declare_parameter(
                0,
                None,
                scope_range.start..scope_range.start,
                false,
                BindType::ItParameter,
            );
        }
        self.declare_block(stmts, expr, &mut None);

        if let Some(args) = args {
            for (i, arg) in args.iter().enumerate() {
                let reg = Register::new(i + 1);
                match arg.deref() {
                    ArrayElementBase::Element(arg) => {
                        if !arg.is_bind() {
                            self.emit_pattern(Register::EMPTY, arg, reg, Some(BindType::Parameter));
                        }
                    }
                    ArrayElementBase::Spread(_, arg) => {
                        if !arg.is_bind() {
                            self.emit_pattern(
                                Register::EMPTY,
                                arg,
                                reg,
                                Some(BindType::RestParameter),
                            );
                        }
                    }
                }
            }
        }

        let ret_reg = if expr.is_some() {
            self.closures.add_reg()
        } else {
            Register::EMPTY
        };
        let never = self.emit_block(stmts, expr, scope_range.clone(), ret_reg, None);
        if !never {
            // 从 block 隐式返回
            self.op_return(scope_range.end..scope_range.end, ret_reg);
        }
        if let Some(output) = repl {
            output.implicit = !never && expr.is_none();
            output.bindings = self
                .scopes
                .current()
                .variables
                .iter()
                .map(|var| ReplBinding {
                    name: var.name().to_owned(),
                    mutable: var.mutable(),
                    register: var.register().value(),
                })
                .collect();
        }
        self.op(scope_range.end..scope_range.end, OpCode::FuncEnd);

        let closure = self.closures.current();
        let func_op = if has_var_args {
            OpCode::FuncVarg
        } else {
            OpCode::Func
        };
        let nreg: OpParam = closure.reg_len().into();
        let narg: OpParam = arg_len.into();
        if ret.is_wide() || nreg.is_wide() || narg.is_wide() {
            self.chunk.code[pos] = func_op.wide_code();
            self.chunk.code.splice(
                pos + 1..pos + 1,
                [ret.wide_code(), narg.wide_code(), nreg.wide_code()].concat(),
            );
        } else if !nreg.is_wide() {
            self.chunk.code[pos] = func_op.code();
            self.chunk
                .code
                .splice(pos + 1..pos + 1, [ret.code(), narg.code(), nreg.code()]);
        }
        self.exit_scope();
        self.closures.exit();
    }
}
