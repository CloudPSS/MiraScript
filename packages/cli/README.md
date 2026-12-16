# @mirascript/cli

`@mirascript/cli` 是 MiraScript 的命令行工具，提供脚本执行、REPL 与格式化能力，对外暴露 `mirascript` 命令。

## 安装

```bash
pnpm add -D @mirascript/cli
```

## 命令概览

### 运行脚本

```bash
mirascript run examples/01_hello_world.mira
```

常用选项：

- `-e, --eval <script>`：直接执行内联脚本
- `-t, --template`：以模板模式执行
- `--no-template`：强制使用脚本模式
- `-v, --variable <key=value>`：注入全局变量，可重复使用
- `--timeout <ms>`：执行超时（`0` 表示不超时）

如果未提供脚本路径和 `-e`，会进入 REPL。

### 交互式执行

```bash
mirascript repl
```

```text
> let a = 12
12
> fn x {
|   it is 12
| }
<function x>
> x(a)
true
> let mut n = 0
0
> fn inc() { n += 1; n }
<function inc>
> inc()
1
> n += 10
11
> $ + 1
12
```

同一轮可以输入多条语句。每轮只执行新输入，顶层声明（包括解构出的名字、函数和模块）保留到下一轮。
函数捕获定义时可见的绑定。给 `let mut` 变量赋值时，捕获它的函数也会看到更新。重新声明同名变量则创建新绑定，旧函数仍引用原来的绑定。
同一轮的函数声明会提升。跨轮引用其他函数时应先定义被引用的函数。`global` 可以显式访问被遮蔽的内置名称。

- 有尾表达式或显式 `return` 时回显其结果，否则回显最后一条声明或赋值绑定的单个值。绑定多个名字时不回显。
- `$` 保存最后一次成功回显的值，包括声明和赋值。初始值为 `nil`。本轮声明的同名 `$` 仅在本轮内遮蔽它。
- 运行出错时保留已执行的赋值，不引入本轮的新名字，也不更新 `$`。
- 按 Tab 补全会话名称、内置名称、模块和记录成员以及 `::` 扩展调用。补全不会执行输入的表达式。
- `.break` 取消待续的输入，`.clear` 清空绑定并重置 `$`，`.exit` 退出。

### 格式化脚本

```bash
mirascript format examples/**/*.mira
mirascript format --write examples/**/*.mira
```

也支持从标准输入读取：

```bash
mirascript format - < script.mira
```

## 开发

```bash
pnpm --filter @mirascript/cli build
pnpm --filter @mirascript/cli watch
```

本包依赖 `@mirascript/mirascript` 与 `@mirascript/bindings`，建议先在仓库根目录完成依赖安装。
