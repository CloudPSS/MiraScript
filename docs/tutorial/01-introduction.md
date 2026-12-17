# 初识 MiraScript

MiraScript 是一门以表达式为核心的嵌入式脚本语言。一个算式可以构成完整的脚本，条件分支和循环也能产生值。

数组和记录都是**不可变的**，更新数据时需要构造新值。读取数据时，MiraScript 提供**空安全访问**。如果字段不存在或数组索引越界，结果就是 `nil`。

:::tip
教程中的代码可以直接编辑和运行。试着改动下面的数字，再运行一次，观察结果如何变化。
:::

## 第一个表达式

先运行一个简单的加法表达式。

```mira
1 + 2
```

脚本的结果是 `3`，也就是表达式 `1 + 2` 的值。把 `+` 改成 `*`，结果就变成了 `2`。

## 输出结果

用 [`debug_print`](../lib/00-global.md#fn-debug_printargs) 把值输出到控制台，方便查看中间结果。

```mira
debug_print("Hello, MiraScript!");
debug_print(1 + 2);
debug_print("1 + 2 =", 1 + 2);
```

`debug_print` 接受多个参数，参数之间用逗号分隔。最后一次调用会在同一行输出文字和计算结果。

## 语句与分号

在 `debug_print()` 调用后加上分号 `;`，表示执行这次调用并忽略返回值。下面的脚本依次输出三行内容。

```mira
debug_print("第一行");
debug_print("第二行");
debug_print("计算结果:", 10 * 2 + 3);
```

## 注释

`//` 后的内容直到行末都是注释。跨行注释用 `/*` 和 `*/` 包围。运行脚本时，MiraScript 会忽略这些内容。

```mira
// 这是单行注释，从 // 开始直到行末

/* 这是多行注释
   可以跨越多行
   适合书写较长的说明 */

debug_print("注释不影响代码执行"); // 行尾也可以写注释
```

## 基本数据类型概览

先看四种常见的值。数字用于计算，字符串表示文本，布尔值表示真或假，[`nil`](../references/keyword/nil.md) 表示空值。

```mira
// 数字（number）
debug_print(42);
debug_print(3.14);

// 字符串（string）
debug_print("你好，世界");

// 布尔值（boolean）
debug_print(true);
debug_print(false);

// 空值（nil）
debug_print(nil);
```

用 [`type`](../references/keyword/type.md) 查看值的类型。`type(42)` 返回字符串 `"number"`。

```mira
debug_print(type(42));        // "number"
debug_print(type("hello"));   // "string"
debug_print(type(true));      // "boolean"
debug_print(type(nil));       // "nil"
```

## 小结

- 脚本末尾不带分号的表达式决定脚本的结果。
- `debug_print()` 把值输出到控制台，`type()` 返回类型名。
- 用 `//` 添加单行注释，用 `/* ... */` 添加多行注释。
