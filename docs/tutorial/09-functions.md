# 函数

把需要重复执行的代码写成函数，调用时传入不同的参数，就能复用同一段逻辑。

## 声明函数

用 [`fn` 关键字](../references/keyword/fn.md) 声明函数。函数名后的圆括号中列出参数，花括号中的块表达式是函数体。函数体末尾不带分号的表达式决定返回值。

```mira
fn greet(name) {
  "你好，$name！"
}

debug_print(greet("小明"));
debug_print(greet("小红"));
```

### 多参数函数

用逗号分隔多个参数。调用时，传入的值按顺序绑定到对应参数。下面的 `distance` 函数接收两个点的坐标，返回两点之间的距离。

```mira
fn add(x, y) {
  x + y
}

fn distance(x1, y1, x2, y2) {
  sqrt((x2 - x1)^2 + (y2 - y1)^2)
}

debug_print("3 + 4 =", add(3, 4));
debug_print("距离:", distance(0, 0, 3, 4));
```

### 单参数简写

单参数函数可以省略参数列表，在函数体中用 `it` 引用这个参数。

```mira
fn double { it * 2 }
fn square { it^2 }
fn is_even { it % 2 == 0 }

debug_print("double(5) =", double(5));
debug_print("square(4) =", square(4));
debug_print("is_even(6) =", is_even(6));
```

:::tip
`fn double { it * 2 }` 等价于 `fn double(it) { it * 2 }`。无参数函数需要保留空括号，例如 `fn greet() { "你好" }`。
:::

## 函数表达式

省略函数名即可写出**函数表达式**。它的值是一个匿名函数，可以绑定到变量，也可以直接传给其他函数。

```mira
let multiply = fn (x, y) { x * y };
let cube = fn { it^3 };

debug_print("3 × 4 =", multiply(3, 4));
debug_print("3³ =", cube(3));
```

:::info[函数声明与函数表达式]
函数声明会**提升**到所在作用域的开头，因此可以在声明之前调用函数。用 `let` 把函数表达式绑定到变量时，必须等到变量初始化后才能通过它调用函数。

```mira
// 函数声明可以在定义之前调用
debug_print(say_hello());

fn say_hello() { "Hello!" }
```

:::

## `return` 语句

用 `return` 可以提前结束函数并返回结果。下面的函数遇到正数或负数时直接返回。传入 `0` 时，函数执行到末尾，返回 `"零"`。

```mira
fn classify(n) {
  if n > 0 {
    return "正数";
  }
  if n < 0 {
    return "负数";
  }
  "零"  // 最后一个表达式，自动返回
}

debug_print(classify(5));
debug_print(classify(-3));
debug_print(classify(0));
```

## 高阶函数

如果一个函数接受另一个函数作为参数，或者返回一个函数，就称它为**高阶函数**。

### 函数作为参数

`apply_twice` 连续调用两次传入的函数 `func`，并将第一次调用的结果作为第二次调用的参数。

```mira
fn apply_twice(func, value) {
  func(func(value))
}

fn add_one { it + 1 }
fn double { it * 2 }

debug_print("add_one 两次:", apply_twice(add_one, 5));   // 7
debug_print("double 两次:", apply_twice(double, 3));     // 12
```

### 与 `map`、`filter` 配合

把匿名函数传给内置函数 `filter` 和 `map`，用 `it` 引用当前元素。先筛选出偶数，再将每个偶数乘以 2，得到 `[4, 8, 12, 16]`。

```mira
let numbers = [1, 2, 3, 4, 5, 6, 7, 8];

// 过滤偶数，然后翻倍
let result = filter(numbers, fn { it % 2 == 0 });
let doubled = map(result, fn { it * 2 });
debug_print("结果:", doubled);
```

## 收集与展开参数

### 收集参数

在参数列表末尾用 `..rest` 收集剩余参数。下面的调用将 `"a"` 绑定到 `first`，将 `["b", "c", "d"]` 绑定到 `rest`。

```mira
fn print_all(first, ..rest) {
  debug_print("第一个:", first);
  debug_print("其余:", rest);
}

print_all("a", "b", "c", "d");
```

### 将数组展开为参数

调用函数时，用 `..` 将数组元素依次传给函数。

```mira
fn add(x, y) { x + y }

let pair = [3, 4];
debug_print("展开调用:", add(..pair)); // 等价于 add(3, 4)
```

## 默认参数值

调用函数时，省略的参数取值为 `nil`。在参数名前加上 `mut`，就可以用空值合并赋值运算符 `??=` 指定默认值。下面的 `greet` 仅在 `greeting` 为 `nil` 时使用 `"你好"`。

```mira
fn greet(name, mut greeting) {
  greeting ??= "你好";
  "$greeting，$name！"
}

debug_print(greet("小明", "早上好"));
debug_print(greet("小红"));            // greeting 为 nil，使用默认值
```

## 闭包

函数可以捕获外层作用域中的绑定，形成**闭包**。即使外层函数已经返回，闭包仍能访问这些绑定。

```mira
fn create_counter(start) {
  let mut count = start;
  return fn () {
    count += 1;
    count
  };
}

let counter = create_counter(0);
debug_print(counter()); // 1
debug_print(counter()); // 2
debug_print(counter()); // 3

// 每个计数器是独立的
let another = create_counter(100);
debug_print(another()); // 101
debug_print(counter()); // 4，不受影响
```

每次调用 `create_counter` 都会创建新的 `count` 绑定。`counter` 和 `another` 各自更新自己的计数，互不影响。

### 函数工厂

`create_multiplier` 根据传入的系数 `factor` 创建并返回一个闭包。调用 `times3` 时，闭包把输入值乘以 3，调用 `times5` 时则乘以 5。

```mira
fn create_multiplier(factor) {
  return fn { it * factor };
}

let times3 = create_multiplier(3);
let times5 = create_multiplier(5);

debug_print("times3(4) =", times3(4));   // 12
debug_print("times5(4) =", times5(4));   // 20
```

## 递归

函数调用自身称为**递归**。计算正整数 `n` 的阶乘时，将问题分解为 `n` 乘以 `n - 1` 的阶乘，直到 `n` 减至 1。

```mira
fn factorial(n) {
  if n <= 1 { 1 }
  else { n * factorial(n - 1) }
}

debug_print("5! =", factorial(5));   // 120
debug_print("10! =", factorial(10)); // 3628800
```

## 实际应用

先用 `filter` 筛选出成绩不低于 90 分的学生，再用 `map` 提取姓名。计算全班平均分时，从原数组中提取所有成绩，展开后传给 `sum` 求和，再除以人数。

```mira
// 使用高阶函数进行数据处理
let students = [
  (name: "小明", score: 85),
  (name: "小红", score: 92),
  (name: "小华", score: 78),
  (name: "小李", score: 95),
  (name: "小张", score: 60),
];

// 提取成绩不低于 90 分的学生姓名
let excellent = filter(students, fn { it.score >= 90 });
let names = map(excellent, fn { it.name });
debug_print("优秀学生:", names);

// 计算平均分
let total = map(students, fn { it.score });
let avg = sum(..total) / len(total);
debug_print("平均分: $(avg:.1)");
```

## 小结

- 用 `fn` 声明函数或编写函数表达式。单参数函数省略参数列表时，参数名为 `it`。
- 函数默认返回函数体末尾表达式的值，省略该表达式时返回 `nil`。用 `return` 可以提前返回。
- 高阶函数可以接收或返回函数。
- `..` 在声明函数时收集剩余参数，在调用函数时展开数组。
- 闭包可以在外层函数返回后继续访问捕获的绑定。
- 递归函数通过调用自身求解更小的问题。
