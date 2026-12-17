# 实战练习

本章通过六个示例，介绍如何用循环、函数、模式匹配和模块处理数据、实现算法。

:::tip
每个示例都可以直接编辑和运行。试着修改输入，先预测结果，再运行代码核对。
:::

## 示例一：统计分析

先用 `sum(..data)` 求和，再除以数据个数 `n` 得到均值。把每个数与均值之差的平方累加起来，除以 `n` 得到总体方差。对方差开平方就得到标准差。

```mira
let data = [72, 85, 90, 68, 76, 93, 82, 88, 79, 95];

// 平均值
let n = len(data);
let avg = sum(..data) / n;

// 总体方差
let mut variance = 0;
for x in data {
  variance += (x - avg)^2;
}
variance = variance / n;

// 标准差：方差的平方根
let std_dev = sqrt(variance);

debug_print("数据:", data);
debug_print("样本数:", n);
debug_print("均值: $(avg:.2)");
debug_print("方差: $(variance:.2)");
debug_print("标准差: $(std_dev:.2)");
```

这组数据的均值为 `82.80`，总体方差为 `73.36`，标准差约为 `8.57`。

## 示例二：斐波那契数列

本例的前两项是 `1` 和 `2`，从第三项起，每一项都是前两项之和。分别用递归、迭代和尾递归计算第 `n` 项，比较三种写法的结果。

```mira
// 方式一：简单递归
fn fib_recursive(n) {
  if n <= 2 { n }
  else { fib_recursive(n - 1) + fib_recursive(n - 2) }
}

// 方式二：迭代
fn fib_iterative(n) {
  if n <= 2 { return n; }
  let mut a = 1;
  let mut b = 2;
  for _ in 3..n {
    let temp = a + b;
    a = b;
    b = temp;
  }
  b
}

// 方式三：用模式匹配和尾递归计算
fn fib_tail(n) {
  fn helper(n, a, b) {
    match n {
      case <= 2 { b }
      case _ { helper(n - 1, b, a + b) }
    }
  }
  if n <= 2 { n } else { helper(n, 1, 2) }
}

// 对比结果
for i in [1, 5, 10, 15] {
  debug_print("fib($i) = $(fib_recursive(i)) (递归) = $(fib_iterative(i)) (迭代) = $(fib_tail(i)) (尾递归)" );
}
```

三种写法算出的第 10 项都是 `89`。直接递归会重复计算相同的项，迭代和尾递归则用 `a` 和 `b` 保存相邻两项，每次向后推进一项。

## 示例三：统计学生成绩

用扩展调用 `::` 处理成绩记录。先用 `map` 为每条记录添加总分字段 `total`，再用 `sort` 按总分从高到低排序。计算各班平均总分时，用 `filter` 筛选出同一班级的学生。

```mira
// 学生成绩分析
let students = [
  (name: "张三", class: "A", math: 92, physics: 88),
  (name: "李四", class: "B", math: 78, physics: 85),
  (name: "王五", class: "A", math: 95, physics: 91),
  (name: "赵六", class: "B", math: 60, physics: 72),
  (name: "孙七", class: "A", math: 88, physics: 76),
  (name: "周八", class: "B", math: 73, physics: 68),
];

// 给每个学生计算总分
let with_total = students::map(fn {
  (..it, total: it.math + it.physics)
});

// 按总分排名
let ranked = with_total::sort(fn (a, b) { b.total - a.total });

debug_print("=== 成绩排名 ===");
let mut rank = 1;
for s in ranked {
  debug_print("第 $rank 名: $(s.name)（$(s.class)班）总分 $(s.total)");
  rank += 1;
}

// 按班级统计平均分
debug_print("\n=== 班级统计 ===");
for class in ["A", "B"] {
  let class_students = with_total::filter(fn { it.class == class });
  let class_avg = sum(..class_students::map(fn { it.total })) / len(class_students);
  debug_print("$class 班平均总分: $(class_avg:.1)");
}
```

王五以 186 分排在第一位。A 班的平均总分约为 176.7 分，B 班约为 145.3 分。

## 示例四：矩阵运算

用 `matrix.size` 检查矩阵的行数和列数。矩阵 `a` 的列数与矩阵 `b` 的行数相等，调用 `matrix.multiply(a, b)` 得到一个两行两列的矩阵。

```mira
// 定义两个矩阵
let a = [[1, 2, 3],
         [4, 5, 6]];

let b = [[7, 8],
         [9, 10],
         [11, 12]];

debug_print("A 的大小:", matrix.size(a));
debug_print("B 的大小:", matrix.size(b));

// 矩阵乘法 A(2×3) × B(3×2) = C(2×2)
let c = matrix.multiply(a, b);
debug_print("A × B =", c);

// 右乘列数相同的单位矩阵，结果保持不变
let eye = matrix.identity(2, 2);
let d = [[3, 1], [2, 4]];
debug_print("D × I =", matrix.multiply(d, eye));

// 转置
debug_print("A 的转置:", matrix.transpose(a));
```

乘积为 `[[58, 64], [139, 154]]`。其中左上角的 `58` 来自 `a` 的第一行和 `b` 的第一列，即 `1 * 7 + 2 * 9 + 3 * 11`。

## 示例五：判断回文

回文是从左向右和从右向左读都相同的字符串。用 `chars` 将字符串拆成字符数组，再用数组模式取出首尾字符。守卫条件 `first == last` 成立时，递归检查中间部分。

```mira
fn is_palindrome(text) {
  let ch = text::chars();

  fn check(arr) {
    match arr {
      // 空数组或单个字符：是回文
      case [] or [_] { true }
      // 首尾相同：去掉首尾继续检查
      case [first, ..middle, last] if first == last {
        check(middle)
      }
      // 首尾不同：不是回文
      case _ { false }
    }
  }

  check(ch)
}

let test_words = ["racecar", "hello", "madam", "level", "world", "noon"];
for word in test_words {
  let result = is_palindrome(word) ? "✓ 是" : "✗ 不是";
  debug_print("'$word' $result 回文");
}
```

例如，`"noon"` 去掉首尾相同的字符后得到 `"oo"`，再去掉首尾字符就得到空数组，因此它是回文。

## 示例六：插入排序

依次将元素插入已排序的数组。内层循环找到第一个大于 `item` 的元素时，用 `break i;` 返回它的索引。找不到时，`else` 分支返回数组长度，表示插入末尾。

```mira
fn insertion_sort(arr) {
  let mut sorted = [];
  for item in arr {
    // 在 sorted 中找到合适的插入位置
    let pos = for i in 0..<len(sorted) {
      if item < sorted[i] {
        break i;
      }
    } else {
      len(sorted) // 没有找到更大的，插到末尾
    };

    // 构建插入后的新数组
    sorted = [..sorted[..<pos], item, ..sorted[pos..]];
  }
  sorted
}

let data = [38, 27, 43, 3, 9, 82, 10];
debug_print("排序前:", data);
debug_print("排序后:", insertion_sort(data));
```

插入时，用切片取出插入位置前后的元素，再用 `..` 将两段切片展开到新数组中。最终得到 `[3, 9, 10, 27, 38, 43, 82]`。

## 下一步

查阅[速查手册](../99-cheatsheet.md)可以快速回顾常用语法。有关表达式、语句和模式的详细规则，请参阅[语言规范](../references/00-spec.md)。
