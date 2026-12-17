# 模式匹配

模式描述要匹配的值或数据结构。通过模式匹配，可以选择要执行的分支，也可以把数组元素或记录字段的值绑定到变量。

## `match` 表达式基础

`match` 按顺序检查各个 `case` 分支，执行第一个匹配成功的分支，并返回该分支的值。

```mira
let x = 2;
let result = match x {
  case 1 { "一" }
  case 2 { "二" }
  case 3 { "三" }
  case _ { "其他" }
};
debug_print(result);
```

这里 `x` 的值为 `2`，因此 `result` 的值为 `"二"`。末尾的 `_` 是**弃元模式**，可以匹配任意值，但不创建绑定。如果省略这个分支且其余分支都不匹配，`match` 返回 `nil`。

## 字面量模式

要区分几个具体的值，可以直接用字面量作为模式。例如，`case 0` 匹配数字 `0`，`case ""` 匹配空字符串。

```mira
fn describe(value) {
  match value {
    case nil { "空值" }
    case true { "真" }
    case false { "假" }
    case 0 { "零" }
    case "" { "空字符串" }
    case _ { "其他: $value" }
  }
}

debug_print(describe(nil));
debug_print(describe(true));
debug_print(describe(0));
debug_print(describe(42));
```

## 变量模式

变量模式匹配任意值，并将它绑定到指定的变量。

```mira
let data = 42;
match data {
  case x { debug_print("捕获到:", x) }
};
```

这里的 `case x` 将 `42` 绑定到 `x`。在数组模式或记录模式中，变量还可以只绑定其中的一部分。

## 关系模式

关系模式用比较运算符判断一个值是否满足条件。下面的函数按温度从低到高依次检查各个上限。例如，`22` 首先匹配 `case < 25`，因此返回 `"舒适"`。

```mira
fn classify_temp(temp) {
  match temp {
    case < 0 { "冰冻" }
    case < 15 { "寒冷" }
    case < 25 { "舒适" }
    case < 35 { "炎热" }
    case _ { "极热" }
  }
}

debug_print("10°C:", classify_temp(10));
debug_print("22°C:", classify_temp(22));
debug_print("38°C:", classify_temp(38));
```

关系模式支持 `>`、`>=`、`<`、`<=`、`==`、`!=`、`=~` 和 `!~`。

:::warning

关系模式先检查类型，再执行比较。如果类型不同，匹配就会失败，即使使用 `!=` 或 `!~` 也是如此。直接使用[比较运算符](./05-booleans.md#比较运算符)时，结果可能不同。

```mira
let v = '42';

debug_print(v != 42); // true，因为 '42' 和 42 类型不同
debug_print(v =~ 42); // true，隐式转换后 '42' 等于 42

debug_print(v is != 42); // false，类型不一致导致匹配失败
debug_print(v is =~ 42); // false，类型不一致导致匹配失败
```

:::

## 范围模式

范围模式只匹配数字。`..` 包含两个端点，`..<` 包含起点但不包含终点。例如，`90` 匹配 `90..100`，不会匹配 `80..<90`。

```mira
fn score_grade(score) {
  match score {
    case 90..100 { "优秀" }
    case 80..<90 { "良好" }
    case 60..<80 { "及格" }
    case 0..<60 { "不及格" }
    case _ { "无效分数" }
  }
}

debug_print("95 分:", score_grade(95));
debug_print("82 分:", score_grade(82));
debug_print("59 分:", score_grade(59));
```

## 数组模式

数组模式按位置匹配元素。没有展开模式时，数组的长度必须与模式中的元素个数相同。

```mira
fn describe_array(arr) {
  match arr {
    case [] { "空数组" }
    case [only] { "单元素: $only" }
    case [a, b] { "两个元素: $a 和 $b" }
    case [first, ..rest] { "首元素 $first，还有 ${ len(rest) } 个" }
  }
}

debug_print(describe_array([]));
debug_print(describe_array([42]));
debug_print(describe_array([1, 2]));
debug_print(describe_array([1, 2, 3, 4, 5]));
```

展开模式 `..rest` 将剩余元素收集为数组。它可以放在开头、中间或末尾。下面的 `..middle` 收集首尾两个元素之间的所有元素。

```mira
let arr = [1, 2, 3, 4, 5];
let [first, ..middle, last] = arr;
debug_print("首:", first);     // 1
debug_print("中间:", middle);  // [2, 3, 4]
debug_print("尾:", last);      // 5
```

## 记录模式

用 `键名: 模式` 匹配记录中的字段。下面的第一个分支将 `name` 字段的值绑定到 `n`，将 `age` 字段的值绑定到 `a`。

```mira
fn greet_person(person) {
  match person {
    case (name: n, age: a) { "你好 $n，你 $a 岁了" }
    case (name: n) { "你好 $n" }
    case _ { "你好，陌生人" }
  }
}

debug_print(greet_person((name: "小明", age: 20)));
debug_print(greet_person((name: "小红")));
debug_print(greet_person(42));
```

### 简写形式

变量名与键名相同时，可以将 `name: name` 简写为 `:name`。末尾的 `..` 忽略其余字段。

```mira
let person = (name: "小明", age: 20, city: "北京");
let (:name, :age, ..) = person;
debug_print("$name，$age 岁");
```

### 嵌套解构

在记录模式中嵌套其他模式，可以一次提取多个层级的数据。下面的代码从 `user` 中取出姓名，从 `scores` 中取出第一门成绩。

```mira
let data = (
  user: (name: "小明", age: 20),
  scores: [85, 92, 78],
);

let (user: (:name, ..), scores: [first, ..]) = data;
debug_print("$name 的第一门成绩:", first);
```

## 逻辑组合模式

`and` 要求两个模式都匹配，`or` 要求至少有一个模式匹配。两者都不会短路，两个子模式都会参与匹配。

```mira
fn classify(n) {
  match n {
    // 既大于 0 又小于 100
    case > 0 and < 100 { "0 到 100 之间" }
    // 等于 0 或等于 100
    case 0 or 100 { "边界值" }
    case _ { "范围外" }
  }
}

debug_print(classify(50));
debug_print(classify(0));
debug_print(classify(200));
```

`not` 对匹配结果取反。例如，`not nil` 匹配所有非空值。

```mira
fn not_nil(value) {
  match value {
    case not nil { "有值: $value" }
    case _ { "空" }
  }
}

debug_print(not_nil(42));
debug_print(not_nil(nil));
```

## 守卫条件

在 `case` 的模式后加上 `if` 和一个布尔表达式，就可以用**守卫条件**进一步筛选。模式匹配成功且守卫条件为 `true` 时才执行该分支。

```mira
fn fizzbuzz(n) {
  match n {
    case n if n % 15 == 0 { "FizzBuzz" }
    case n if n % 3 == 0 { "Fizz" }
    case n if n % 5 == 0 { "Buzz" }
    case n { "$n" }
  }
}

for i in 1..15 {
  debug_print("$(i):", fizzbuzz(i));
}
```

`15` 同时是 3 和 5 的倍数。因为第一个分支先检查能否被 15 整除，所以 `fizzbuzz(15)` 返回 `"FizzBuzz"`。

## `let` 中的解构

在 `let` 中用数组模式或记录模式，可以一次绑定多个变量。对已经声明的可变变量，也可以通过解构赋值交换它们的值。

```mira
// 数组解构
let [x, y, z] = [10, 20, 30];
debug_print("x=$x, y=$y, z=$z");

// 记录解构
let (name: name, age: age) = (name: "小明", age: 20);
debug_print("$name，$age 岁");

// 交换变量
let mut a = 1;
let mut b = 2;
debug_print("交换前: a=$a, b=$b");
(a, b) = (b, a);
debug_print("交换后: a=$a, b=$b");
```

## `is` 运算符

用 `is` 检查左侧的值是否匹配右侧的模式。匹配成功时返回 `true`，否则返回 `false`。

```mira
debug_print(42 is > 0);          // true
debug_print("hello" is "hello"); // true
debug_print(nil is nil);         // true
debug_print([1, 2] is [_, _]);   // true
debug_print(5 is 1..10);         // true
```

`is` 返回布尔值，可以直接用作 `if` 的条件。下面的模式要求记录恰好包含 `name` 和 `age` 两个字段，且年龄大于 18。要允许其他字段，在模式末尾加上 `..`。

```mira
let value = (name: "小明", age: 20);
if value is (name: _, age: > 18) {
  debug_print("成年人的记录");
}
```

## 实际应用

根据记录中的 `type` 字段选择面积公式，并在同一个模式中提取需要的尺寸。以矩形为例，`w` 和 `h` 分别绑定到 `4` 和 `6`，面积为 `24`。

```mira
// 根据形状计算面积
fn area(shape) {
  match shape {
    case (type: "circle", r: r) {
      PI * r^2
    }
    case (type: "rectangle", w: w, h: h) {
      w * h
    }
    case (type: "triangle", base: b, height: h) {
      0.5 * b * h
    }
    case _ { nil }
  }
}

let shapes = [
  (type: "circle", r: 5),
  (type: "rectangle", w: 4, h: 6),
  (type: "triangle", base: 3, height: 8),
];

for shape in shapes {
  debug_print("$(shape.type) 面积:", area(shape));
}
```

## 小结

- `match` 按顺序选择第一个匹配成功且满足守卫条件的分支。没有匹配的分支时返回 `nil`。
- 字面量模式、关系模式和范围模式用于判断值，数组模式和记录模式还可以提取数据。
- `and`、`or` 和 `not` 可以组合模式或对匹配结果取反。
- 在 `let` 中使用模式，可以一次绑定多个变量。
- `is` 用布尔值表示匹配是否成功。
