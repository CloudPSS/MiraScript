# 变量

变量把名称和值关联起来，这种关联称为**绑定**。声明变量时，先考虑后续是否需要给它重新赋值。

## 不可变变量 `let`

用 `let` 声明变量。默认情况下，绑定不可变。

```mira
let name = "小明";
let age = 20;
let pi = 3.14159;

debug_print("$name 今年 $age 岁");
debug_print("π ≈ $pi");
```

下面的 `x` 绑定到 `10`。取消第二行的注释，编译器就会提示不能给不可变变量重新赋值。

```mira
let x = 10;
// x = 20; // 错误，不能给不可变变量重新赋值
debug_print(x);
```

## 可变变量 `let mut`

计数器需要反复更新。用 `let mut` 声明 `count` 后，就可以给它重新赋值。

```mira
let mut count = 0;
debug_print("初始值:", count);

count = 10;
debug_print("赋值后:", count);
```

### 复合赋值运算符

复合赋值运算符把运算和赋值合并为一步。例如，`x += 5` 表示把 `x + 5` 的结果赋给 `x`。

```mira
let mut x = 10;
x += 5;   // 等价于 x = x + 5
debug_print("x += 5:", x);

x -= 3;   // 等价于 x = x - 3
debug_print("x -= 3:", x);

x *= 2;   // 等价于 x = x * 2
debug_print("x *= 2:", x);

x /= 4;   // 等价于 x = x / 4
debug_print("x /= 4:", x);

x %= 3;   // 等价于 x = x % 3
debug_print("x %= 3:", x);
```

## 常量 `const`

用 `const` 声明常量。常量名必须以 `@` 开头。

```mira
const @MAX_SIZE = 100;
const @GREETING = "你好";

debug_print(@MAX_SIZE);
debug_print(@GREETING);
```

常量不能重新赋值。在模式匹配中，`@MAX_SIZE` 匹配已有的常量值，普通变量名则会绑定匹配到的值。

## 块作用域

用花括号 `{ ... }` 括起的代码块会创建新的作用域。块内可以读取外层变量，块外无法访问块内声明的变量。

```mira
let x = "外层";
{
  let y = "内层";
  debug_print(x); // 可以访问外层变量
  debug_print(y); // 可以访问内层变量
}
// debug_print(y); // 错误，y 在块外不可见
debug_print(x);
```

内层声明与外层变量同名时，块内的这个名称指向内层变量。这称为**遮蔽**。离开代码块后，同一名称又指向外层变量。

```mira
let value = 10;
debug_print("外层:", value);   // 10
{
  let value = 20;              // 遮蔽外层的 value
  debug_print("内层:", value); // 20
}
debug_print("外层:", value);   // 10，不受内层影响
```

## 查看类型

`type(value)` 返回表示值类型的字符串。

```mira
debug_print(type(42));         // "number"
debug_print(type("hello"));    // "string"
debug_print(type(true));       // "boolean"
debug_print(type(nil));        // "nil"
debug_print(type([1, 2]));     // "array"
debug_print(type((a: 1)));     // "record"
debug_print(type(fn { }));     // "function"
```

## 类型转换

用 `to_number()` 把值转换为数字，用 `to_string()` 把值转换为字符串。给 `to_number()` 传入第二个参数，可以指定转换失败时返回的默认值。

```mira
// 转为数字
debug_print(to_number("42"));      // 42
debug_print(to_number(true));      // 1
debug_print(to_number(false));     // 0

// 转为字符串
debug_print(to_string(42));        // "42"
debug_print(to_string(true));      // "true"

// 带默认值的转换（转换失败时返回默认值而非报错）
debug_print(to_number("abc", 0));  // 0
```

## 小结

- 用 `let` 声明变量。需要重新赋值时，用 `let mut`。
- 用 `const` 声明常量，常量名以 `@` 开头。
- 块内的同名变量会遮蔽外层变量，离开代码块后遮蔽就会结束。
- `type()` 返回类型名，`to_number()` 和 `to_string()` 用于显式转换类型。
