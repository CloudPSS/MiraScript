# 字符串

字符串表示文本。把变量或计算结果插入文本时，用 `$` 标出插入位置。

## 字符串字面量

用单引号、双引号或反引号括起文本。三种写法都支持换行。

```mira
let s1 = 'hello';     // 单引号
let s2 = "world";     // 双引号
let s3 = `多行
字符串`;              // 反引号

debug_print(s1);
debug_print(s2);
debug_print(s3);
```

选用哪种引号取决于文本本身。例如，`"It's a test"` 用双引号包围，里面的单引号就不需要转义。

```mira
debug_print("It's a test");       // 双引号中直接用单引号
debug_print('She said "hi"');     // 单引号中直接用双引号
```

## 转义字符

在普通字符串中，用反斜杠 `\` 引入转义字符。

| 转义字符 | 含义                                     |  转义字符  | 含义                                                 |
| :------: | ---------------------------------------- | :--------: | ---------------------------------------------------- |
|   `\'`   | 单引号                                   |    `\t`    | 制表符                                               |
|   `\"`   | 双引号                                   |    `\b`    | 退格符                                               |
| `` \` `` | 反引号                                   |    `\f`    | 换页符                                               |
|   `\\`   | 反斜杠                                   |    `\v`    | 垂直制表符                                           |
|   `\n`   | 换行符                                   |    `\0`    | 空字符                                               |
|   `\r`   | 回车符                                   |    `\$`    | 美元符号                                             |
|  `\xXX`  | ASCII 字符，`XX` 是小于 128 的十六进制数 | `\u{XXXX}` | Unicode 字符，`XXXX` 是合法 Unicode 码点的十六进制数 |

```mira
debug_print("第一行\n第二行");
debug_print("名字\t年龄");
debug_print("价格：\$99");
```

## 字符串插值

插值时，MiraScript 先计算 `$` 后的变量或表达式，再把结果转换为文本。

### 插入变量

在变量名前加上 `$`。例如，`$name` 会替换为变量 `name` 的值。

```mira
let name = "小明";
let age = 20;
debug_print("我叫 $name，今年 $age 岁");
```

### 插入表达式

用 `$(表达式)` 插入计算结果。下面的 `$(a + b)` 会替换为 `7`。

```mira
let a = 3;
let b = 4;
debug_print("$a + $b = $(a + b)");
debug_print("$a × $b = $(a * b)");
debug_print("√($a² + $b²) = $(sqrt(a^2 + b^2))");
```

### 插入块表达式

用 `${ ... }` 插入块表达式的值。下面的 `if` 根据分数选择要插入的等级。

```mira
let score = 85;
debug_print("成绩：$score，等级：${ if score >= 90 { "优" } else if score >= 60 { "及格" } else { "不及格" } }");
```

### 格式化输出

在右括号前加上 `:格式`，就能控制插值的显示方式。下面的 `$(pi:.2)` 保留两位小数，显示为 `3.14`。

```mira
let pi = PI;
debug_print("π ≈ $(pi:.4)");       // 保留 4 位小数
debug_print("π ≈ $(pi:.2)");       // 保留 2 位小数
```

## 逐字字符串

逐字字符串 `@"..."@` 保留反斜杠，适合书写文件路径。下面两种写法得到相同的字符串。

```mira
let path = @"C:\Users\name\file.txt"@;
debug_print(path);  // 输出：C:\Users\name\file.txt

// 普通字符串中需要转义反斜杠
let path2 = "C:\\Users\\name\\file.txt";
debug_print(path2); // 输出相同
```

逐字字符串也支持插值。下面的 `$name` 会替换为 `Alice`。

```mira
let name = "Alice";
debug_print(@"Hello, $name! Path: C:\Users"@);
```

如果文本本身包含 `"@` 或需要保留单个 `$`，可以在两端各写两个 `@`。这时要用 `$$` 触发插值。一般来说，触发插值的 `$` 数量与开头的 `@` 数量相同。

```mira
// 使用与 @ 数量相同的 $ 来插值
let name = "Bob";
debug_print(@@"Hello, $$name! This is a literal @""@ and $ symbol."@@);
```

## 常用字符串函数

### 查找与判断

`contains` 在整个字符串中查找子串，`starts_with` 和 `ends_with` 分别检查开头和结尾。

```mira
let sentence = "Hello, MiraScript!";
debug_print("包含 'Mira':", contains(sentence, "Mira"));           // true
debug_print("以 'Hello' 开头:", starts_with(sentence, "Hello"));   // true
debug_print("以 '!' 结尾:", ends_with(sentence, "!"));             // true
```

### 拆分与连接

`split` 按分隔符把字符串拆成数组，`join` 用指定的分隔符把数组元素连接成字符串。

```mira
// 拆分字符串为数组
let csv = "apple,banana,cherry";
let fruits = split(csv, ",");
debug_print("拆分结果:", fruits);

// 连接数组为字符串
let joined = join(fruits, " | ");
debug_print("连接结果:", joined);
```

### 去除空白与替换

```mira
let messy = "  hello, world  ";
debug_print("去除两端空白:", trim(messy));
debug_print("去除开头空白:", trim_start(messy));
debug_print("去除结尾空白:", trim_end(messy));

let text = "Hello, World!";
debug_print("替换:", replace(text, "World", "MiraScript"));
```

### 转为字符数组

```mira
let word = "Hi!";
let characters = chars(word);
debug_print("字符数组:", characters);  // ["H", "i", "!"]
```

:::tip
`chars(str)` 把字符串拆成字符数组，`len(chars(str))` 返回数组中的字符数。
:::

## 类型转换

用 [`to_string()`](../lib/00-global.md#fn-to_stringdata-fallback) 显式转换为字符串。`nil` 会转换为空字符串。

```mira
debug_print(to_string(42));      // "42"
debug_print(to_string(true));    // "true"
debug_print(to_string(nil));     // ""（空字符串）
debug_print(to_string([1,2,3])); // "1, 2, 3"
```

## 小结

- 单引号、双引号和反引号都可以定义多行字符串。
- 用 `$name` 插入变量，用 `$(expr)` 插入表达式的值，用 `${ ... }` 插入块表达式的值。
- 逐字字符串 `@"..."@` 保留反斜杠，也支持插值。
- 用 `split()` 拆分字符串，用 `join()` 连接数组元素。
