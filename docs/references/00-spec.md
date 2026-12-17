---
title: 语言规范
description: 查阅 MiraScript 的数据类型、表达式、模式和语句，了解各项语法的求值规则。
toc_max_heading_level: 6
---

## 工具链

`mirascript-core` 是用 Rust 编写的编译器，负责检查语法并将 MiraScript 源码编译为字节码。不同宿主通过各自的接口编译和运行脚本。

| 宿主       | 编译与执行                                                                                                          |
| ---------- | ------------------------------------------------------------------------------------------------------------------- |
| Rust       | `mirascript` 提供编译和执行接口，`mirascript-vm` 实现虚拟机和标准库。                                               |
| JavaScript | `@mirascript/mirascript` 通过 Node.js 原生绑定或 WebAssembly 调用编译器，并提供用 TypeScript 实现的虚拟机和标准库。 |
| Python     | `mirascript` 通过原生绑定调用编译器，并提供 Python 虚拟机和标准库。                                                 |

编辑器集成基于编译结果提供语法检查、代码补全和转到定义等功能。

## 数据类型

`type(value)` 返回值的类型名。下表列出各类型的取值和用途。

| 类型名     | 含义     | 说明                                                              |
| ---------- | -------- | ----------------------------------------------------------------- |
| `number`   | 数字     | 用 64 位浮点数表示整数和小数。                                    |
| `string`   | 字符串   | 由 Unicode 码点组成。宿主决定内部编码，字符串操作不依赖具体编码。 |
| `boolean`  | 布尔值   | 取值为 `true` 或 `false`。                                        |
| `nil`      | 空值     | 唯一的值是 `nil`。函数未返回具体值时，结果为 `nil`。              |
| `record`   | 记录     | 一组不可变的键值对。键是字符串，值可以是任意类型。                |
| `array`    | 数组     | 一组有序且不可变的元素。元素可以有不同的类型。                    |
| `function` | 函数     | 可以调用，也可以作为参数或返回值传递。                            |
| `module`   | 模块     | 通过公共成员向外提供数据和函数。                                  |
| `extern`   | 外部对象 | 由宿主提供。可用的属性和方法取决于宿主。                          |

### 值语义和可变性

数字、字符串、布尔值、空值、记录和数组按值比较。比较数组时按顺序比较元素，比较记录时按键比较字段值。

变量的可变性决定能否重新赋值。即使变量用 `let mut` 声明，也不能直接修改数组元素或记录字段。

模块外部可以读取公共成员。模块内部可以给 `pub let mut` 声明的变量重新赋值。`extern` 对象的属性能否修改由宿主决定。

## MiraScript 语言

MiraScript 以表达式为核心。脚本和代码块可以包含多条语句，并用末尾的表达式给出结果。

### 注释

单行注释从 `//` 开始，到行末结束。多行注释用 `/*` 和 `*/` 包围，可以跨行，不能嵌套。

```mira
// 这是一个单行注释
/* 这是一个多行注释
   可以跨越多行 */
```

### 标识符

标识符用于命名变量、常量、函数和模块等。标识符区分大小写，`a` 和 `A` 是两个不同的名称。

- 标识符可以以字母等 Unicode 标识符起始字符开头，也可以用一个或多个连续的 `_`、`$` 或 `@` 开头。
- 后续字符可以是字母、数字或下划线等。标识符遵循 Unicode 的 `XID_Start` 和 `XID_Continue` 规则，并允许上述特殊前缀。
- 以 `$` 或 `__` 开头的名称保留给 MiraScript 或宿主环境。
- 以 `@` 开头的名称表示常量，必须用 `const` 声明。

### 字面量

字面量直接在源码中表示一个值。例如，`42` 表示数字，`"Mira"` 表示字符串。

#### `nil` 字面量

`nil` 表示空值，也是 `nil` 类型唯一的值。

#### 布尔字面量

`true` 表示真，`false` 表示假。

#### 数字字面量

数字可以写成十进制整数、小数或科学计数法，也可以用前缀指定进制。

```mira
1;
0.12;      // 对于包含小数点的数字，其整数和小数部分均不能省略
1.0e-10;   // 科学计数法
0xFF;      // 十六进制数字
0o10;      // 八进制数字
0b1010;    // 二进制数字
1_000_000; // 数字字面量可以使用下划线分隔符

inf; // 正无穷大
nan; // 非数
```

##### 序数

序数是用作记录键或成员访问索引的十进制整数，取值范围为 `0` 到 `2147483647`（`2^31 - 1`）。序数不能含有小数点、下划线或多余的前导零，也不能使用科学计数法。超出范围的整数只能用作普通数字。

#### 字符串字面量

用单引号 `'`、双引号 `"` 或反引号 `` ` `` 括起字符串。三种写法都允许直接换行。要在字符串里保留反斜杠、用于插值的 `$` 或与外层相同的引号，需要转义。

```mira
'hello';
'world';
`hello
world`; // 无需使用 `\n` 转义换行符
```

反斜杠 `\` 引入转义字符。下表列出各转义字符及其含义。

| 转义字符   | 描述                                                 |
| ---------- | ---------------------------------------------------- |
| `\'`       | 单引号                                               |
| `\"`       | 双引号                                               |
| `` \` ``   | 反引号                                               |
| `\\`       | 反斜杠                                               |
| `\n`       | 换行符                                               |
| `\r`       | 回车符                                               |
| `\t`       | 制表符                                               |
| `\b`       | 退格符                                               |
| `\f`       | 换页符                                               |
| `\v`       | 垂直制表符                                           |
| `\0`       | 空字符                                               |
| `\$`       | 美元符号                                             |
| `\xXX`     | ASCII 字符，`XX` 是小于 128 的十六进制数             |
| `\u{XXXX}` | Unicode 字符，`XXXX` 是合法 Unicode 码点的十六进制数 |

##### 逐字字符串

在开始引号前和结束引号后各写相同数量的 `@`，就得到逐字字符串。逐字字符串保留反斜杠等字符，仍支持用 `$` 插值。

```mira
@"verbatim string \n"@; // str 的值为 "verbatim string \\n"
@@"use `"@` in string"@@; // str 的值为 "use `\"@` in string"
```

#### 记录字面量

记录字面量用圆括号 `()` 包围，字段之间用逗号分隔。每个字段由一个字符串键和一个任意类型的值组成。未命名字段以所在位置的序数为键。记录只含一个字段且该字段未命名时，必须保留尾逗号。

`key?: value` 在 `value` 为 `nil` 时省略该字段。用 `..` 展开已有记录时，后面的字段覆盖前面的同名字段。

```mira
let simple_record = (key1: "value1", key2: 2, key3: true);   // 简单键名必须为合法的标识符
let ordinal_record = (0: 1, 1: 2, 2: 3);                     // 或序数
let unnamed_record = ("value1", 2, true);                    // 未命名键被自动命名为 `0`、`1`、`2`
// 按照顺序覆盖，`spread_record` 的值为 `(key1: "value1", key2: 2, key3: false)`
let spread_record = (key1: "new", ..simple_record, key3: false);
let empty_record = ();                                      // 空记录
let single_record = (key1: "value1");                       // 单个键值对的记录
let special_name_record = ("name\n": "value1");             // 键名不是有效标识符
let single_unnamed_record = ("value1", );                   // 为了避免歧义，必须使用逗号
let interpolated_name_record = (`${ 1 + 2 }`: "value1");    // 键名为插值字符串的值，即 `3`
let omit_name_record = (:simple_record);                    // 键名推断为 `simple_record`
let mixed_record = (..simple_record, "new");                // 展开占一个位置，"new" 的键为 `1`
let skip_nil = (nil?: nil, no_nil?: "no_nil");              // 使用 `?:` 省略值为 `nil` 的键，值为 `(no_nil: "no_nil")`
```

用 `.` 或 `[]` 读取记录字段。`.` 后面写标识符或序数，`[]` 中可以写表达式。

```mira
let name = "Alice";
let named_record = (:name, age: 30);
debug_print(named_record.name);   // "Alice"
debug_print(named_record["age"]); // 30

let unnamed_record = (-4, 3);
debug_print(`${unnamed_record.0}, ${unnamed_record[1]}`); // 输出 "-4, 3"
```

也可以用 JSON 对象语法书写记录。这时每个字段都必须显式写出带引号的键名。

```mira
let json_record = { "key1": "value1", "key2": 2, "key3": true };
```

#### 数组字面量

数组字面量用方括号 `[]` 包围，元素之间用逗号分隔。`..array` 将另一个数组的元素依次展开到当前位置。

```mira
let simple_array = [1, "2", true];         // 数组的元素可以是不同类型
let empty_array = [];                      // 空数组
let range_array = [1, 2, 5..8, 4..<6];     // [1, 2, 5, 6, 7, 8, 4, 5]
let spread_array = [1, 2, ..simple_array]; // [1, 2, 1, "2", true]
```

用范围填充数组时，起点和终点都必须写出。两端先转换为数字，再从起点开始，每次递增 `1`。使用 `..` 时，生成的值不超过终点。使用 `..<` 时，生成的值必须小于终点。

例如，`[1.2..5.5]` 的最后一个元素是 `5.2`，再加 `1` 就会超过终点。起点大于终点，或任一端为 `inf`、`-inf` 或 `nan` 时，生成的序列为空。

```mira
["4".."6"]; // [4, 5, 6]
[1..3]; // [1, 2, 3]
[1..<3]; // [1, 2]
[1.2..5.5]; // [1.2, 2.2, 3.2, 4.2, 5.2]

let (start, end) = (1.2, "5.5");
[start..end] // [1.2, 2.2, 3.2, 4.2, 5.2]
```

`[1..]` 缺少终点，编译时会报错。`[1..()]` 指定了终点，但空记录无法转换为数字，运行时会报错。

数组索引从 `0` 开始。`array.1` 和 `array[1]` 都读取第二个元素。负索引从末尾计数，`-1` 表示最后一个元素。非整数索引会先转换为整数。

```mira
let array = [1, 2, 3];
debug_print(array[0]);  // 1
debug_print(array.1);   // 2
debug_print(array[-1]); // 3
```

在 `[]` 中写入范围即可取得切片。省略起点时从首个元素开始，省略终点时取到数组末尾。

```mira
let array = [1, 2, 3, 4, 5];
debug_print(array[1..3]);   // [2, 3, 4]
debug_print(array[1..<3]);  // [2, 3]
debug_print(array[1..]);    // [2, 3, 4, 5]
debug_print(array[..3]);    // [1, 2, 3, 4]
debug_print(array[..<3]);   // [1, 2, 3]
debug_print(array[..]);     // [1, 2, 3, 4, 5]
debug_print(array[1..-2]);  // [2, 3, 4]
debug_print(array[4..<-2]); // []
```

### 范围

`start..end` 表示闭区间，包含起点和终点。`start..<end` 表示左闭右开的半开区间，包含起点，不包含终点。

范围用于填充数组、截取切片、遍历和模式匹配，不能单独作为值使用。两端允许的类型和能否省略取决于使用场景。例如，`[1..]` 缺少填充数组所需的终点，`array[1..]` 则是从索引 `1` 到数组末尾的切片。

`..` 和 `..<` 的优先级低于加减运算，高于模式匹配 `is`。

### 类型转换

不同运算对操作数的类型有不同要求。需要显式转换时，用 `to_string()` 或 `to_number()`。

#### 转换为 `string`

`nil` 转换为空字符串。数组转换为字符串时，元素之间用逗号和空格连接，例如 `to_string([1, 2])` 返回 `"1, 2"`。记录同样用逗号和空格分隔各个键值对。

#### 转换为 `number`

- 布尔值 `true` 转换为 `1`，`false` 转换为 `0`。
- 字符串会先去掉两端的空白，再按数字解析。`"nan"` 和 `"NaN"` 表示非数。`"inf"` 和 `"Infinity"` 表示无穷大，前面可以加 `+` 或 `-`。
- 空字符串、无法解析为数字的字符串以及 `nil` 等其他值会导致转换失败。用 `to_number(value, fallback)` 可以指定失败时的返回值。

#### 转换为 `boolean`

MiraScript 不会把其他类型转换为布尔值。`if`、`while` 和条件运算符 `? :` 的判断条件必须是布尔值，否则运行时会报错。

### 表达式

表达式求值后产生一个值。表达式可以参与运算，也可以用作变量的初始值、函数参数或返回值。

#### 基础表达式

字面量、变量引用和函数调用都是基础表达式。用运算符组合表达式时，可以用圆括号改变求值顺序。

```mira
let x = 2;       // 变量 x 的值为 2
let r = (1, 2);  // 记录 r 的值为 (1, 2)
x + 2;           // 表达式的值为 4
r.0^2 + r.1^2;   // 表达式的值为 5
x * (r.0 + r.1)  // 使用括号改变运算顺序，表达式的值为 6
```

##### 插值字符串

在字符串中用 `$` 插入变量或表达式的值。逐字字符串中，触发插值的 `$` 数量必须与起始引号前的 `@` 数量相同。

```mira
let name = "world";
debug_print("hello, $name"); // 输出 "hello, world"
debug_print(@"hello, $name"@); // 输出 "hello, world"
debug_print(@@"hello, $name: $$name"@@); // 输出 "hello, $name: world"

let a = 1;
let b = 2;
debug_print("the sum of ${a} and ${b} is $(a + b:.1)"); // 输出 "the sum of 1 and 2 is 3.0"
```

`$(expr)` 把表达式 `expr` 的值转换为文本并插入字符串。需要指定显示格式时，写成 `$(expr:format)`。例如，`$(a + b:.1)` 将求和结果显示为一位小数。

使用默认格式时，标识符和块表达式可以省略圆括号，分别写成 `$name` 和 `${ ... }`。

##### 优先级与结合性

下表按优先级从高到低排列。同一类别的运算符优先级相同。结合性决定连续使用同级运算符时如何分组。

| 分类     | 结合性   | 运算符               | 注释                               |
| -------- | -------- | -------------------- | ---------------------------------- |
| 分组     | /        | 分组 `(x)`           | `x` 可以是任意表达式               |
| ^        | ^        | 块表达式 `{}`        |                                    |
| 后缀操作 | 从左到右 | 成员访问 `x.y`       | `y` 必须是标识符或序数             |
| ^        | ^        | 成员访问 `x[y]`      | `y` 可以是任意表达式               |
| ^        | ^        | 切片 `x[y]`          | `y` 是一个范围                     |
| ^        | ^        | 函数调用 `x(y)`      | `y` 是 `,` 分隔的参数列表          |
| ^        | ^        | 扩展调用 `x::m(y)`   | `m` 是仅包含分组和成员访问的表达式 |
| ^        | ^        | 模板调用 `x"y"`      | `"y"` 是一个插值字符串             |
| ^        | ^        | 非空断言 `x!`        |                                    |
| 幂运算   | 从右到左 | 求幂 `x^y`           | 结果为 `number` 类型               |
| 逻辑非   | /        | 逻辑非 `!x`          | 结果为 `boolean` 类型              |
| 乘法运算 | 从左到右 | 乘法 `x * y`         | 结果为 `number` 类型               |
| ^        | ^        | 除法 `x / y`         | ^                                  |
| ^        | ^        | 取余 `x % y`         | ^                                  |
| 加减运算 | /        | 正号 `+x`            | 结果为 `number` 类型               |
| ^        | ^        | 负号 `-x`            | ^                                  |
| ^        | 从左到右 | 加法 `x + y`         | ^                                  |
| ^        | ^        | 减法 `x - y`         | ^                                  |
| 范围     | /        | `x..y`、`x..<y`      | 仅在允许使用范围的位置有效         |
| 模式匹配 | 从左到右 | 模式匹配 `x is y`    | `x` 是一个表达式，`y` 是一个模式   |
| 关系运算 | 从左到右 | 包含 `x in y`        | `y` 是一个复合类型或 `global`      |
| ^        | ^        | 不包含 `x not in y`  | 等价于 `!(x in y)`                 |
| ^        | ^        | 大于 `x > y`         | 按数字或字符串比较                 |
| ^        | ^        | 大于等于 `x >= y`    | ^                                  |
| ^        | ^        | 小于 `x < y`         | ^                                  |
| ^        | ^        | 小于等于 `x <= y`    | ^                                  |
| 相等运算 | 从左到右 | 相等 `x == y`        | 操作数不进行隐式类型转换           |
| ^        | ^        | 不相等 `x != y`      | 等价于 `!(x == y)`                 |
| ^        | ^        | 近似相等 `x =~ y`    | 按数字或字符串比较                 |
| ^        | ^        | 不近似相等 `x !~ y`  | 等价于 `!(x =~ y)`                 |
| 逻辑与   | 从左到右 | 逻辑与 `x && y`      | 操作数为 `boolean` 类型            |
| 逻辑或   | 从左到右 | 逻辑或 `x \|\| y`    | ^                                  |
| 空值合并 | 从左到右 | 空值合并 `x ?? y`    | 左侧为 `nil` 时求右侧的值          |
| 条件运算 | 从右到左 | 条件运算 `c ? x : y` | 条件为 `boolean` 类型              |

##### 空安全

用 `.` 或 `[]` 访问成员时，如果左侧为 `nil`，或指定的成员不存在，结果就是 `nil`。继续访问这个结果的成员仍会得到 `nil`。

```mira
let x = (1,);
let y = x.2; // y 的值为 nil
let z = x.0.non_existent; // z 的值为 nil
let w = x.1.2; // w 的值为 nil
let r = x.fun(); // r 的值为 nil
```

后缀 `!` 表示非空断言。值为 `nil` 时断言失败并抛出异常，否则返回原值。

```mira
let x = (1,); // 单元素记录需要尾逗号，(1) 的值是数字 1
x.0! // 1
```

断言的位置决定检查哪一步。`x.1.2!` 检查整条访问链的结果，`x.1!.2` 在读取 `x.1` 后立即检查。`x.fun!()` 则在调用前检查 `x.fun`。

空值合并运算符 `??` 只在左侧为 `nil` 时返回右侧的值。左侧为 `false`、`0` 或空字符串时，结果仍是左侧的值。

```mira
let x = (1,);
x.2 ?? 0 // 0
```

##### 布尔运算

逻辑与 `&&`、逻辑或 `||` 和逻辑非 `!` 的操作数必须是布尔值。

关键字 `and`、`or` 和 `not` 也可以分别表示这三种运算。

##### 短路求值

`&&`、`||` 和 `??` 都先求左侧表达式的值。只有满足相应条件，才会对右侧表达式求值。

- `x && y` 只在 `x` 为 `true` 时计算 `y`。
- `x || y` 只在 `x` 为 `false` 时计算 `y`。
- `x ?? y` 只在 `x` 为 `nil` 时计算 `y`。

```mira
let x = false;
let y = true;
let z = 0;
let and_result = x && y;     // x 为 false，y 不会被求值，and_result 的值为 false
let or_result = y || z;      // y 为 true，z 不会被求值，or_result 的值为 true
let nil_coalescing = x ?? z; // x 不为 nil，z 不会被求值，nil_coalescing 的值为 false
```

函数调用也可能短路。如果被调用的表达式不是单个标识符，并且求值结果为 `nil`，调用就会直接返回 `nil`，跳过所有参数。

```mira
fn f() { nil }
let n = nil;
fn x() {
  debug_print("调用了 x");
}

[f()(x()), (n)(x())] // [nil, nil]，两处都不会调用 x
```

如果改用 `n(x())`，就会先调用 `x`，再因 `n` 不可调用而报错。写成 `n!(x())` 时，非空断言会先失败，`x` 不会被调用。

##### 关系运算

`in` 检查数组中是否存在指定的值，或记录、模块、外部对象中是否存在指定的键。`name in global` 检查全局环境中是否存在该名称。`not in` 对判断结果取反。

```mira
let x = (nil, );
let y = 0 in x;       // true，数字 0 会先转换为字符串 "0"
let z = 1 in x;       // false
let w = '0' not in x; // false

let a = ["hello", "world"];
let b = "hello" in a; // true

let has_sin = 'sin' in global; // true
```

`>`、`<`、`>=` 和 `<=` 用于比较大小。只要一侧是数字，就按数字比较。两侧都不是数字时，如果有一侧是字符串，就按字符串比较。其余情况按数字比较。转换失败时抛出异常。

```mira
let x = 10;
let y = "2";
let z = nil;
let numeric = x > y; // y 转换为数字 2
let text = y <= z; // z 转换为空字符串
(:numeric, :text) // (numeric: true, text: false)
```

例如，`1 >= ()` 和 `nil < ()` 都需要按数字比较。空记录和 `nil` 都无法转换为数字，因此这两个表达式都会报错。

##### 相等运算

`==` 判断两个值是否严格相等，`!=` 对结果取反。两者都不进行隐式类型转换。

```mira
1 == "1"; // false
+0 == -0; // true
nan == nan; // false
```

数组按位置比较元素，记录按键比较字段值。记录中字段的排列顺序不影响比较结果。比较对应的元素或字段时，两个 `nan` 视为相同的值。

```mira
(nan,) == (nan,); // true
(1, 2) == (1, 2); // true
(1, 2) == (2, 1); // false
[1, 2] == [1, 2]; // true
[1, 2] == [2, 1]; // false
```

函数、模块和外部对象按引用比较。分别创建的两个函数即使函数体相同，也不相等。

```mira
let x = fn {};
let y = fn {};
x == y; // false
```

`=~` 判断两个值是否近似相等，`!~` 对结果取反。两者采用与比较大小相同的类型转换规则。

按数字比较时，两个值相等，或绝对误差、相对误差中至少有一项小于 `1e-15`，`=~` 就返回 `true`。计算相对误差时，以两个数的绝对值中较小的一个为基准。

两侧成功转换为数字后，只要其中一个值为 `nan`，`=~` 就返回 `false`。

按字符串比较时，`=~` 忽略大小写，并对字符串进行 [NFC 规范化](https://unicode.org/reports/tr15/)后再比较。

```mira
[
  1 =~ 1.0000000000000002, // true
  "1" =~ 1, // true
  "1" =~ "1.0000000000000002", // false
  "A" =~ "a", // true
  1 =~ nan, // false
]
```

例如，`"a" =~ nan` 会在将 `"a"` 转换为数字时报错。`(1,) =~ (1.0000000000000002,)` 同样会报错，因为记录无法转换为数字。

##### 函数调用

调用函数时，用逗号分隔各个参数。`..array` 把数组元素依次展开为多个参数。

```mira
fn add(x, y) {
  x + y
};

let result = add(1, 2);
let array = [3, 4];
let result2 = add(..array);
```

##### 扩展调用运算符

扩展调用 `value::f(arg)` 等价于 `f(value, arg)`。连续使用 `::` 时，上一次调用的结果会成为下一次调用的第一个参数。

```mira
[1, 2, 3]
  ::filter(fn { it > 1 })
  ::(fn { `The array is: $it` })()
  ::debug_print();
// 相当于
// debug_print(
//   (fn { `The array is: $it` })(
//     filter(
//       [1, 2, 3],
//       fn { it > 1 }
//     )
//   )
// );
```

##### 模板调用

在函数名后直接写字符串会触发模板调用。第一个参数是由各段固定文本组成的数组。其余参数与插值一一对应，每个参数都是一条记录，包含插值的值和可选的格式字符串。

```mira
debug_print"PI = $(PI:fmt), E = $(E)";
// 相当于：
debug_print(['PI = ', ', E = ', ''], (PI, 'fmt'), (E,));
```

##### `type()` 表达式

`type(expr)` 返回表达式结果的类型名，类型名是字符串。也可以写成扩展调用 `expr::type()`。

```mira
type(1);       // "number"
"str"::type(); // "string"
```

#### 块表达式

块表达式的形式为 `{ <statements> [<expression>] }`。花括号内可以有零条或多条语句，末尾可以再写一个不带分号的表达式。

块的值取决于末尾的表达式。下面的 `y` 取最后一个表达式 `a + b` 的值。`x` 是空块的结果，`z` 对应的块以赋值语句结束，两者的值都是 `nil`。

```mira
let x = { }; // x 的值为 nil
let y = {
  let a = 1;
  let b = 2;
  a + b
}; // y 的值为 3
let z = {
  let mut a = 1;
  a += y;
}; // z 的值为 nil
```

#### `if` 表达式

`if <condition> <then_expression> [else <else_expression>]` 根据条件选择分支。条件不需要用圆括号包围，但必须是布尔值，否则运行时会报错。

- 条件为 `true` 时，执行 `if` 后的块表达式。
- 条件为 `false` 时，执行 `else` 后的块表达式或另一个 `if` 表达式。

`if` 返回所选分支的值。条件为 `false` 且没有 `else` 分支时，结果为 `nil`。

```mira
let x = 1;
let y = if x > 0 {
  "positive"
} else if x < 0 {
  "negative"
} else {
  "zero"
}; // y 的值为 "positive"
```

#### `match` 表达式

`match <test> { [case <pattern> [if <guard>] <block>]... }` 先对 `<test>` 求值，再按顺序尝试各个 `case` 分支。

模式匹配成功后，如果分支带有 `if` 守卫条件，还要检查该条件是否为 `true`。`match` 只执行第一个满足要求的分支，返回该分支的块表达式的值。没有符合条件的分支时，结果为 `nil`。

```mira
let x = 1;
let y = match x {
  case 1 { "one" }
  case 2 { "two" }
  case 3 { "three" }
  case x if x > 0 { "positive" }
  case _ { "other" }
}; // y 的值为 "one"
let z = match x { }; // z 的值为 nil
```

#### 循环表达式

三种循环都可以产生值。选择哪一种取决于循环如何结束。

- `for <pattern> in <expression_or_range> { <statements> } [else <block>]` 依次遍历范围中的数字、数组元素或记录的键等。
- `while <condition> { <statements> } [else <block>]` 在每次迭代前检查布尔条件。条件为 `false` 时，循环结束。
- `loop { <statements> }` 重复执行循环体，直到显式退出。

`continue;` 跳过本次迭代的剩余部分。`break value;` 立即退出循环，循环表达式的值为 `value`。省略 `value` 时，结果为 `nil`。

`for` 遍历结束或 `while` 条件变为 `false` 时，循环返回 `else` 分支的值。没有 `else` 分支时，结果为 `nil`。用 `break` 退出时，跳过 `else` 分支。

```mira
let array = [1, 2, 3];
let mut sum = 0;
for i in array {
  sum += i;
}
// sum 的值为 6

let record = ("can", "you", "find", "me");
let found = for key in record {
  if record[key] == "me" {
    break key;
  }
} else {
  "not found"
}; // found 的值为字符串 "3"

let mut count = 0;
while count < 5 {
  count += 1;
} else {
  "done"
} // count 的值为 5，表达式的值为 "done"

let mut i = 0;
loop {
  i += 1;
  if i == 5 {
    break i;
  }
} // i 的值为 5，表达式的值为 5
```

#### 函数表达式

`fn (<parameters>) <body>` 定义匿名函数。参数列表可以为空，多个参数用逗号分隔。函数体是块表达式，正常执行到末尾时，块的值就是函数的返回值。

```mira
let add = fn (x, y) {
  x + y
}; // add 是一个 `function` 类型的值
```

单参数函数可以省略整个参数列表，此时用 `it` 引用这个参数。

```mira
let add_one = fn {
  it + 1
};
```

### 模式

模式描述要匹配的值或结构，也可以为匹配到的值命名。`let`、赋值语句、`match`、`for` 和 `is` 都可以使用模式。

#### 字面量模式

字面量模式直接匹配指定的值。可以使用 `nil`、`true`、`false`、`nan`、`inf`、数字或不含插值的字符串，也可以在数字前加正号或负号。

字面量模式按相同值匹配。例如，`nan is nan` 的结果为 `true`，而 `nan == nan` 的结果为 `false`。

```mira
fn is_nan { it is nan }
```

#### 常量模式

以 `@` 开头的名称引用已声明的常量。常量模式将待匹配的值与该常量的值进行匹配。

```mira
fn is_pi {
  const @pi = PI;
  it is @pi
}
```

#### 关系模式

关系模式写成 `<relation> <value>`。`<relation>` 可以是 `>`、`>=`、`<`、`<=`、`==`、`!=`、`=~` 或 `!~`，`<value>` 是字面量或常量。

待匹配的值必须与 `<value>` 类型相同，然后才进行比较。只有比较结果为 `true` 才匹配成功。例如，`>= 3.5` 能匹配数字 `4`，不能匹配字符串 `"4"`。

```mira
fn gpa {
  match it {
    case >= 3.5 { "A" }
    case >= 3.0 { "B" }
    case >= 2.5 { "C" }
    case >= 2.0 { "D" }
    case _ { "F" }
  }
}
```

#### 范围模式

范围模式只匹配数字，不会把待匹配的字符串转换为数字。范围两端可以是字面量或常量，比较时会转换为数字。例如，`1.5 is "1".."2"` 为 `true`，而 `"1.5" is 1..2` 为 `false`。

- `start..end` 匹配大于等于 `start` 且小于等于 `end` 的数字。
- `start..<end` 匹配大于等于 `start` 且小于 `end` 的数字。

```mira
fn season {
  match it {
    case 1..3 { "Spring" }
    case 4..6 { "Summer" }
    case 7..9 { "Fall" }
    case 10..12 { "Winter" }
    case _ { "Unknown" }
  }
}
```

#### 变量模式

变量模式 `[mut] <variable>` 匹配任意值，并把它绑定到指定的变量。变量名不能以 `@` 开头。声明新变量时，在名称前加上 `mut` 即可创建可变绑定。

```mira
let x = 1; // 变量 x 的值为 1
let mut y = 2; // 变量 y 的值为 2

if x is (mut z and not nan) {
  z += 1; // z 的值为 2
  debug_print(z);
} else {
  debug_print("not a number");
}
```

#### 弃元模式

弃元模式 `_` 匹配任意值，不创建绑定。解构数组或记录时，可以用它跳过不需要的值。

```mira
let x = 1;
let y = 2;
_ = x + y; // 匹配 x + y 的值，但不绑定该值
```

#### 记录模式

记录模式用圆括号包围各个子模式，按键匹配字段。默认情况下，字段必须与模式一一对应。要允许额外的字段，在末尾加上 `..`。

```mira
(1, 2, 3) is (..); // 匹配成功
[1, 2, 3] is (..); // 匹配失败
"string" is (..);  // 匹配失败
```

记录模式支持以下四种子模式。

- 具名模式

  `<key>: <pattern>` 用子模式 `<pattern>` 匹配指定字段的值。键名可以是标识符、序数或字符串字面量。

  `key: pattern` 要求字段存在。`key?: pattern` 允许字段缺失。字段缺失时，子模式会匹配 `nil`。因此 `key?: _` 能匹配缺失的字段，也能匹配值为 `nil` 的字段。

  ```mira
  let record = (key1: "value1", key2: 2, key3: true);
  record is (key1: "value1", key2: 2, ..); // 匹配成功
  record is (no_exist: _, ..); // 匹配失败
  record is (no_exist?: v, ..); // 匹配成功，v 的值为 nil
  ```

- 略名模式

  `:name` 是 `name: name` 的简写，`?:name` 是 `name?: name` 的简写。省略键名时，冒号后必须是变量模式，字段名由变量名推断。

  ```mira
  let record = (key1: "value1", key2: 2, key3: true);
  record is (key1: "value1", :mut key2, ?:no_exist, ..); // 匹配成功，key2 的值为 2，no_exist 的值为 nil
  record is (:missing, ..) // 匹配失败，缺少必需的键 missing
  ```

- 展开模式

  `..rest` 将其余字段收集为一条记录，保留原来的键名。只写 `..` 表示忽略这些字段。

  展开模式只能出现一次，且必须放在记录模式的末尾。

  ```mira
  let record = (key1: "value1", key2: 2, key3: true);
  record is (key1: "value1", ..rest1); // 匹配成功，rest1 的值为 (key2: 2, key3: true)

  let unnamed_record = (1, 2, 3);
  unnamed_record is (1, ..rest2); // 匹配成功，注意 rest2 的值为 (1: 2, 2: 3)

  (:rest1, :rest2)
  ```

- 未命名模式

  未命名模式按位置匹配序数键。从 `0` 开始，第一个子模式匹配键 `0`，第二个匹配键 `1`，以此类推。

  具名模式也占一个位置。例如，`(a: 1, 2)` 中的 `2` 匹配键 `1` 对应的值。

  ```mira
  let record = (1, 2, 3);
  record is (1, _, ..); // 匹配成功，相当于 (0: 1, 1: _, ..)
  ```

#### 数组模式

数组模式用方括号包围各个子模式，按位置匹配元素。没有展开模式时，数组长度必须与子模式的个数相同。

```mira
[1, 2, 3] is [..]; // 匹配成功
(1, 2, 3) is [..]; // 匹配失败
```

数组模式支持两种子模式。

- 元素模式

  每个元素模式匹配数组中的一个元素。用 `_` 可以跳过一个元素。

  匹配范围时，用圆括号括起范围模式。例如，`[(1..10)]` 匹配只含一个元素且该元素在 `1` 到 `10` 之间的数组。

  ```mira
  let array = [1, 2, 3];
  array is [1, x, y];       // 匹配成功，x 的值为 2，y 的值为 3
  array is [_, _, _, _];    // 匹配失败，元素数量不足
  array is [];              // 匹配失败，元素数量过多
  array is [(1..10), 2, _]  // 匹配成功，范围模式须添加括号
  ```

- 展开模式

  `..rest` 把其余元素收集为数组。这个数组可以为空。只写 `..` 表示忽略其余元素。一个数组模式只能包含一个展开模式，`[.., 2, ..]` 会导致编译错误。

  ```mira
  let array = [1, 2, 3];
  array is [1, ..tail];       // 匹配成功，tail 的值为 [2, 3]
  array is [..head, 1, 2, 3]; // 匹配成功，head 的值为 []
  array is [_, .., _, _, _];  // 匹配失败，元素数量不足
  (:tail, :head)
  ```

#### 逻辑模式

用 `not` 对模式取反，用 `and` 要求两个模式都匹配，用 `or` 要求至少一个模式匹配。

```mira
fn not_nil { it is not nil }

fn is_on_axis { it is (_, 0) or (0, _) }

fn discount {
  match it {
    case (items: > 100, ..) or (cost: > 500, ..) { 0.2 }
    case (items: > 50, ..) or (cost: > 200, ..) { 0.15 }
    case (items: > 10, ..) or (cost: > 100, ..) { 0.1 }
    case _ { 0 }
  }
}
```

逻辑模式不短路。即使第一个子模式已经决定了匹配结果，第二个子模式仍会参与匹配并绑定变量。

```mira
let value = [1, 2, 3];
let matched1 = value is [x, y, 5] and [0, 0, z];
// 第一个子模式失败，仍然绑定 z。x、y、z 分别为 1、2、3，matched1 为 false
let matched2 = value is [a, b, 3] or [1, 2, c];
// 第一个子模式成功，仍然绑定 c。a、b、c 分别为 1、2、3，matched2 为 true
```

### 语句

语句用于声明名称、执行操作或改变控制流。大多数语句以分号 `;` 结尾。

#### `const` 语句

`const` 声明常量。常量名必须以 `@` 开头，声明后不能重新赋值。

```miradoc
const <constant> = <expression>;
```

#### `let` 语句

`let` 用模式声明变量。模式可以是单个变量名，也可以是数组或记录等结构。

```miradoc
let <pattern> = <expression>;
```

MiraScript 先计算右侧表达式，再用左侧模式匹配结果，将相应的值绑定到变量。解构时，可以用 `mut` 分别指定哪些变量允许重新赋值。

```mira
let x = 1; // 初始化变量 x 的值为 1
let mut y = "hello"; // 初始化变量 y 的值为 "hello"，可以对 y 进行赋值
let (a, mut b) = (1, 2); // 记录模式，变量的可变性可以分别设置
let [first, _, ..mut rest] = [1, 2, 3, 4]; // 数组模式，first 初始化为 1，rest 初始化为 [3, 4]
```

即使模式匹配失败，`let` 语句本身也不会因此抛出异常。

#### 赋值语句

赋值语句可以给可变变量重新赋值，也可以修改 `extern` 对象的可写属性。

- ```miradoc
  <pattern> = <expression>;
  ```

  用模式给已有变量重新赋值。模式中的变量必须已声明为可变变量，赋值时不能再写 `mut`。

- ```miradoc
  <variable> <compound_assignment> <expression>;
  ```

  给单个变量赋值时，`<compound_assignment>` 可以是 `=`，也可以是 `+=`、`-=`、`*=` 或 `/=` 等复合赋值运算符。

- ```miradoc
  <extern>.<property_id> <compound_assignment> <expression>;
  <extern>[<property_expr>] <compound_assignment> <expression>;
  ```

  用 `.` 指定属性名，或用 `[]` 计算属性名。方括号内表达式的值会转换为字符串。

```mira
let mut x = 1; // 绑定变量 x 的值为 1
x += 2; // 重新绑定变量 x 的值为 3
(x, _) = ("hello", "world"); // 重新绑定变量 x 的值为 "hello"
x
```

下面的示例要求宿主提供 `extern` 对象 `ex`，并将属性 `"3"` 初始化为数字。

```miradoc
ex.foo = 1; // 对 extern 对象 ex 的属性 "foo" 赋值
ex[1 + 2] += 1; // 对 extern 对象 ex 的属性 "3" 复合赋值
```

给对象属性赋值时，如果 `.` 或 `[]` 左侧的值不是 `extern` 对象，运行时会报错。

#### 表达式语句

表达式语句 `<expression>;` 对表达式求值并忽略结果。

块表达式、`if`、`match` 和循环单独作为语句时，省略末尾的分号。

#### 函数声明语句

函数声明用 `fn` 定义具名函数。

```miradoc
fn <name>(<parameters>) <body>
```

`<name>` 是函数名。参数列表和函数体的写法与函数表达式相同。

```mira
fn add(x, y) {
  x + y
}

fn add_one {
  it + 1
}
```

函数声明会提升到当前作用域的开头，因此可以在声明之前调用函数。

#### 控制流语句

`return` 结束函数或脚本，`break` 退出循环，`continue` 跳过本次迭代的剩余部分。

##### `return` 语句

```miradoc
return <expression>;
```

`return` 立即结束当前函数或脚本，返回表达式的值。省略表达式时，`return;` 返回 `nil`。

```mira
fn add(x, y) {
  return x + y;
}
```

##### `break` 语句

```miradoc
break <expression>;
```

`break` 退出当前循环，将表达式的值作为循环结果。省略表达式时，循环结果为 `nil`。

```mira
let mut i = 0;
let result = while i < 10 {
  i += 1;
  if i == 5 {
    break i; // 跳出循环，返回 5
  }
};
debug_print(result); // 输出 5
```

##### `continue` 语句

```miradoc
continue;
```

`continue` 跳过本次迭代的剩余部分，进入下一次迭代。

```mira
let mut i = 0;
while i < 10 {
  i += 1;
  if i % 2 == 0 {
    continue; // 跳过偶数
  }
  debug_print(i); // 输出奇数
}
```

#### `mod` 语句

`mod` 声明模块。模块名称写在 `mod` 后面，模块内的语句写在花括号中。

```miradoc
mod <name> {
  <statements>
}
```

在模块内的 `let`、`const`、`fn` 或 `mod` 声明前加上 `pub`，即可将相应的变量、常量、函数或子模块导出为公共成员。

```mira
mod math {
  pub const @pi = 3.14159;
  pub fn add(x, y) {
    x + y
  }
}
```

每次访问 `counter.value` 都会读取该成员的当前值。解构声明 `let (:value) = counter;` 只读取一次，之后调用 `counter.increment()` 不会改变局部变量 `value` 的值。

```mira
mod counter {
  pub let mut value = 0;
  pub fn increment() {
    value += 1;
  }
}

let (:value) = counter;
debug_print(counter.value); // 输出 0
counter.increment();
debug_print(counter.value); // 输出 1
debug_print(value);         // 输出 0
```

#### 空语句

单独的分号 `;` 表示空语句，不执行任何操作。
