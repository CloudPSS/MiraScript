# 扩展调用与链式调用

当一个函数的结果要传给下一个函数时，可以用扩展调用运算符 `::` 把调用按执行顺序写出来。

## 扩展调用运算符 `::`

`::` 把左侧的值作为右侧函数的**第一个参数**。其余参数仍写在圆括号中。

```mira
fn double { it * 2 }
fn add(x, y) { x + y }

// 这两种写法等价
debug_print(double(5));
debug_print(5::double());

// 带参数时
debug_print(add(3, 4));
debug_print(3::add(4));
```

## 链式调用

连续使用 `::` 就是链式调用。每一步都将上一步的结果作为第一个参数。

### 嵌套调用与链式调用

先用 `filter` 筛选出大于 3 的数字，再用 `map` 将每个数字乘以 10，最后用 `sort` 按升序排列。

```mira
let data = [5, 2, 8, 1, 9, 3, 7, 4, 6];

// 嵌套调用，从内向外求值
let result1 = sort(map(filter(data, fn { it > 3 }), fn { it * 10 }));

// 链式调用，从左到右求值
let result2 = data
  ::filter(fn { it > 3 })
  ::map(fn { it * 10 })
  ::sort();

debug_print("嵌套调用:", result1);
debug_print("链式调用:", result2);
```

两种写法都得到 `[40, 50, 60, 70, 80, 90]`。

### 处理字符串

先去除字符串两端的空格，再将 `"World"` 替换为 `"MiraScript"`。按逗号和空格拆分字符串后，用 `" & "` 连接各部分，得到 `"Hello & MiraScript!"`。

```mira
let raw = "  Hello, World!  ";

let result = raw
  ::trim()
  ::replace("World", "MiraScript")
  ::split(", ")
  ::join(" & ");

debug_print(result);
```

## 与匿名函数配合

将匿名函数放在 `::` 右侧时，用圆括号括起函数表达式，再加上调用所需的 `()`。第一个函数把 `42` 加倍，第二个函数将结果插入字符串。

```mira
let result = 42
  ::(fn { it * 2 })()
  ::(fn { "结果是 $it" })();

debug_print(result);
```

## 实际应用

### 统计成绩

用 `filter` 筛选出不低于 80 分的成绩，再用 `len` 统计人数。共有 6 人符合条件，他们的平均分保留一位小数后为 `88.8`。

```mira
let scores = [85, 92, 78, 95, 88, 67, 73, 91, 82, 76];

// 统计 80 分以上的人数和平均分
let high_scores = scores::filter(fn { it >= 80 });
let count = len(high_scores);
let avg = sum(..high_scores) / count;

debug_print("80分以上: $count 人");
debug_print("平均分: $(avg:.1)");
```

### 生成成绩报告

筛选出成绩不低于 80 分的学生，按分数从高到低排序。用 `map` 将每条记录转换为包含姓名和分数的字符串，再用 `join` 合并成一行。

```mira
let students = [
  (name: "小明", score: 85),
  (name: "小红", score: 92),
  (name: "小华", score: 78),
  (name: "小李", score: 95),
  (name: "小张", score: 60),
];

// 找出高分学生并格式化
let report = students
  ::filter(fn { it.score >= 80 })
  ::sort(fn (a, b) { b.score - a.score })
  ::map(fn { "$(it.name): $(it.score)分" })
  ::join(", ");

debug_print("优秀学生: $report");
```

### 组合数学运算

自定义函数也支持扩展调用。下面的表达式先计算 4 的平方，再加 1，最后除以 2，得到 `8.5`。

```mira
fn square { it^2 }
fn add_one { it + 1 }
fn halve { it / 2 }

let result = 4::square()::add_one()::halve();
debug_print("计算结果:", result);
```

### 统计词频

用 `split` 按空格拆分文本，再遍历单词数组。记录 `freq` 以单词为键，以出现次数为值。首次遇到某个单词时，`freq[word]` 为 `nil`，`freq[word] ?? 0` 提供初始值 `0`。

```mira
let text = "the quick brown fox jumps over the lazy dog the fox";

let words = text::split(" ");
let mut freq = ();

for word in words {
  let count = freq[word] ?? 0;
  freq = (..freq, `$word`: count + 1);
}

debug_print("词频统计:");
for key in freq {
  debug_print("  $key: $(freq[key])");
}
```

## 小结

- `value::func(arg)` 等价于 `func(value, arg)`。
- 链式调用按从左到右的顺序将每一步的结果传给下一个函数。
- 扩展调用既适用于 `filter`、`map` 等内置函数，也适用于自定义函数和匿名函数。
