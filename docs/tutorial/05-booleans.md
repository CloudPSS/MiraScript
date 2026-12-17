# 布尔与条件

比较两个值会得到一个布尔值。`if` 根据这个值决定执行哪个分支。

## 布尔值

布尔类型 `boolean` 只有两个值，[`true`](../references/keyword/true.md) 表示真，[`false`](../references/keyword/false.md) 表示假。

```mira
let is_student = true;
let has_graduated = false;
debug_print("是学生:", is_student);
debug_print("已毕业:", has_graduated);
```

## 比较运算符

用 `>`、`<`、`>=` 和 `<=` 比较大小，用 `==` 和 `!=` 判断两个值是否相等。

```mira
debug_print("3 > 2:", 3 > 2);     // true
debug_print("3 < 2:", 3 < 2);     // false
debug_print("3 >= 3:", 3 >= 3);   // true
debug_print("3 <= 2:", 3 <= 2);   // false
debug_print("3 == 3:", 3 == 3);   // true
debug_print("3 != 4:", 3 != 4);   // true
```

### 严格相等

[`==`](../references/operator/equal.md) 比较两个值时不转换类型。类型不同，结果就为 `false`。

```mira
debug_print(1 == "1");     // false，数字和字符串的类型不同
debug_print(0 == false);   // false，数字和布尔值的类型不同
```

### 近似相等

[`=~`](../references/operator/tilde_equal.md) 判断两个值是否近似相等。比较数字时允许微小的浮点误差，比较字符串时忽略大小写。

```mira
debug_print(0.1 + 0.2 == 0.3);   // false，浮点精度问题
debug_print(0.1 + 0.2 =~ 0.3);   // true，近似相等
debug_print("Hello" =~ "hello"); // true，忽略大小写
```

### 隐式类型转换

比较大小或判断近似相等时，MiraScript 按以下顺序确定比较方式。`==` 和 `!=` 不使用这些规则。

1. 只要一侧是数字，就按数字比较。
2. 两侧都不是数字时，只要一侧是字符串，就按字符串比较。
3. 其余情况按数字比较。

如果转换失败，运行时会报错。

```mira
debug_print(1 == "1");       // false，严格相等不转换类型
debug_print(1 =~ "1");       // true，近似相等会转换 "1" 为数字 1
debug_print(0 =~ false);     // true，近似相等会转换 false 为数字 0
debug_print("0" =~ false);   // false，字符串 "0" 和 "false" 不相等
debug_print(false =~ false); // true，两侧都转换为数字 0
```

:::tip
要按数字比较两个表示数字的字符串，先用 `to_number()` 转换它们。例如，`"10" < "2"` 按字符串比较，结果为 `true`，而 `to_number("10") < to_number("2")` 的结果为 `false`。
:::

## 逻辑运算符

用 `&&` 表示逻辑与，`||` 表示逻辑或，前缀 `!` 表示逻辑非。参与运算的值必须是布尔值。

```mira
let a = true;
let b = false;

// 逻辑与：两者都为 true 才是 true
debug_print("true && false:", a && b);   // false

// 逻辑或：至少一个为 true 就是 true
debug_print("true || false:", a || b);   // true

// 逻辑非：取反
debug_print("!true:", !a);               // false
debug_print("!false:", !b);              // true
```

`and`、`or` 和 `not` 也能表示这三种逻辑运算。写布尔表达式时，推荐使用 `&&`、`||` 和 `!`，把关键字留给模式匹配。

```mira
debug_print(true and false);  // false
debug_print(true or false);   // true
debug_print(not true);        // false
```

### 短路求值

如果左侧的值已经能确定结果，`&&` 和 `||` 就会跳过右侧表达式。这称为**短路求值**。

- `false && expr` 直接返回 `false`。
- `true || expr` 直接返回 `true`。

```mira
let x = false;
let y = true;
let result = x && y; // y 不会被求值，结果为 false
debug_print(result);
```

## `if` 表达式

`if` 的条件为 `true` 时执行后面的代码块。条件为 `false` 且没有 `else` 分支时，整个表达式的值为 `nil`。

```mira
let score = 85;

if score >= 60 {
  debug_print("及格了！")
}
```

### 用 `else` 处理另一种情况

`if` 表达式的值取决于实际执行的分支。下面的气温超过了 30 度，`advice` 的值为 `"天气很热，注意防暑"`。

```mira
let temperature = 35;

let advice = if temperature > 30 {
  "天气很热，注意防暑"
} else {
  "天气不错"
};

debug_print(advice);
```

### 用 `else if` 依次判断多个条件

条件按书写顺序求值。第一个成立的条件决定执行哪个分支，后续条件不再求值。

```mira
let score = 78;

let grade = if score >= 90 {
  "优秀"
} else if score >= 80 {
  "良好"
} else if score >= 60 {
  "及格"
} else {
  "不及格"
};

debug_print("成绩 $score 分，评级：$grade");
```

:::warning[条件必须是布尔值]

MiraScript 不会把数字、字符串或 `nil` 自动转换为布尔值。下面三个条件都会导致运行时错误。

```mira
if 0 { }          // 错误，条件是数字
if "" { }         // 错误，条件是字符串
if nil { }        // 错误，条件是空值
```

用比较运算符或 `is` 明确写出要检查的条件。

```mira
let x = 0;
if x == 0 { debug_print("x 是零") }
if x is nil { debug_print("x 是 nil") }
```

:::

## 条件运算符

从两个值中选择一个时，可以写成 `条件 ? 值一 : 值二`。条件为 `true` 时选择第一个值，否则选择第二个值。

```mira
let age = 20;
let status = age >= 18 ? "成年" : "未成年";
debug_print(status);
```

## 实际应用

```mira
// 判断一个年份是否是闰年
let year = 2024;
let is_leap = (year % 4 == 0 && year % 100 != 0) || (year % 400 == 0);
debug_print("$year 年是闰年吗？", is_leap);

// BMI 计算与评估
let weight = 70;   // 体重（kg）
let height = 1.75; // 身高（m）
let bmi = weight / height^2;

let category = if bmi < 18.5 {
  "偏瘦"
} else if bmi < 24 {
  "正常"
} else if bmi < 28 {
  "偏胖"
} else {
  "肥胖"
};

debug_print("BMI = $(bmi:.1)，体型：$category");
```

## 小结

- `if` 的条件必须是布尔值。`if` 表达式的结果取决于实际执行的分支。
- `==` 判断严格相等，`=~` 判断近似相等。比较大小和判断近似相等时可能发生类型转换。
- `&&` 和 `||` 支持短路求值，前缀 `!` 对布尔值取反。
