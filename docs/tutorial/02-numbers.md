# 数值与运算

MiraScript 用同一种数字类型 `number` 表示整数和小数，底层使用 64 位浮点数。

## 数字字面量

### 基本写法

写小数时，小数点两侧都要有数字。较长的数字可以用下划线分组，方便阅读。

```mira
debug_print(42);        // 整数
debug_print(3.14);      // 小数
debug_print(0.5);       // 小数点前后都不能省略
debug_print(1_000_000); // 可以用下划线分隔，提高可读性
```

### 科学计数法

`e` 后的整数表示 10 的指数。`1.5e3` 就是 1.5 乘以 10 的三次方。

```mira
debug_print(1.5e3);    // 1500
debug_print(2.0e-4);   // 0.0002
```

### 不同进制

用 `0x`、`0o` 和 `0b` 分别表示十六进制、八进制和二进制整数。

```mira
debug_print(0xFF);     // 十六进制，值为 255
debug_print(0o77);     // 八进制，值为 63
debug_print(0b1010);   // 二进制，值为 10
```

### 特殊数值

```mira
debug_print(inf);      // 正无穷大
debug_print(-inf);     // 负无穷大
debug_print(nan);      // 非数（Not a Number）
```

## 算术运算符

两个数字相除时，结果可以是小数。要取余数，用 `%`。

```mira
debug_print("加法:", 3 + 5);       // 8
debug_print("减法:", 10 - 4);      // 6
debug_print("乘法:", 6 * 7);       // 42
debug_print("除法:", 15 / 4);      // 3.75
debug_print("取余:", 17 % 5);      // 2
debug_print("幂运算:", 2^10);      // 1024
```

:::info
`^` 表示幂运算。`2^10` 表示 2 的 10 次方，结果为 `1024`。
:::

### 运算优先级

算术运算符按优先级从高到低排列如下。

1. 幂运算 `^`（从右到左结合）
2. 乘法 `*`、除法 `/` 和取余 `%`
3. 正负号与加减运算 `+`、`-`

幂运算的优先级高于负号，因此 `-2^2` 等价于 `-(2^2)`。要计算负数的平方，用括号把负数括起来。

```mira
debug_print(2 + 3 * 4);      // 14，先乘后加
debug_print((2 + 3) * 4);    // 20，括号内先算
debug_print(2^3^2);          // 512，即 2^(3^2) = 2^9，幂运算从右到左
debug_print(-2^2);           // -4，先算 2^2 再取负
debug_print((-2)^2);         // 4，先取负再平方
```

## 常用数学函数

内置数学函数可以直接调用。下面按用途介绍常用的函数。

### 取整与舍入

```mira
debug_print("floor(3.7) =", floor(3.7));   // 3，向下取整
debug_print("ceil(3.2) =", ceil(3.2));     // 4，向上取整
debug_print("round(3.5) =", round(3.5));   // 4，四舍五入
debug_print("trunc(3.9) =", trunc(3.9));   // 3，截断小数部分
```

### 绝对值、符号与开方

```mira
debug_print("abs(-7) =", abs(-7));         // 7，绝对值
debug_print("sign(-3) =", sign(-3));       // -1，符号
debug_print("sqrt(16) =", sqrt(16));       // 4，平方根
debug_print("cbrt(27) =", cbrt(27));       // 3，立方根
```

### 聚合函数

`max`、`min` 和 `sum` 分别返回一组数字的最大值、最小值和总和。

```mira
debug_print("max(3, 7, 1) =", max(3, 7, 1));  // 7
debug_print("min(3, 7, 1) =", min(3, 7, 1));  // 1
debug_print("sum(1, 2, 3) =", sum(1, 2, 3));  // 6
```

### 三角函数

三角函数使用弧度表示角度。

```mira
debug_print("sin(PI / 6) =", sin(PI / 6));  // 约为 0.5
debug_print("cos(PI / 3) =", cos(PI / 3));  // 约为 0.5
debug_print("atan2(1, 1) =", atan2(1, 1));  // π/4
```

### 指数与对数

```mira
debug_print("exp(1) =", exp(1));           // e ≈ 2.718...
debug_print("log(E) =", log(E));           // 1，自然对数
debug_print("log2(8) =", log2(8));         // 3
debug_print("log10(1000) =", log10(1000)); // 3
```

## 数学常量

```mira
debug_print("π =", PI);      // 3.141592653589793
debug_print("e =", E);       // 2.718281828459045
debug_print("√2 =", SQRT2);  // 1.4142135623730951
```

## 实际应用

下面用 `sqrt` 和 `^` 计算斜边长度，用 `PI` 计算圆的面积，再用四则运算换算温度。

```mira
// 勾股定理：计算直角三角形的斜边
let a = 3;
let b = 4;
let c = sqrt(a^2 + b^2);
debug_print("直角三角形斜边:", c); // 5

// 圆的面积
let r = 5;
let area = PI * r^2;
debug_print("半径 $r 的圆面积:", area);

// 温度转换：摄氏度转华氏度
let celsius = 36.5;
let fahrenheit = celsius * 9 / 5 + 32;
debug_print("$(celsius)°C = $(fahrenheit)°F");
```

## 小结

- 整数和小数都用 64 位浮点数表示。数字字面量支持科学计数法和多种进制。
- `^` 从右到左结合，优先级高于正负号。用括号可以改变运算顺序。
- `sqrt()`、`sin()`、`max()` 等内置函数和 `PI`、`E` 等数学常量可以直接使用。
