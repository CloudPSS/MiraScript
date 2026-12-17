# 数组

数组 `array` 按顺序保存一组值。每个值称为一个元素，同一数组中的元素可以有不同的类型。

## 创建数组

用方括号 `[]` 括起数组元素，元素之间用逗号分隔。`[]` 表示空数组。

```mira
let numbers = [1, 2, 3, 4, 5];
let names = ["Alice", "Bob", "Charlie"];
let mixed = [1, "hello", true, nil]; // 可以混合不同类型

debug_print("数字:", numbers);
debug_print("名字:", names);
debug_print("混合:", mixed);
debug_print("空数组:", []);
```

### 范围填充

用范围生成连续的数字。`..` 包含结束值，`..<` 不包含结束值。比较下面的 `a` 和 `b`，它们只相差最后一个元素 `5`。

```mira
let a = [1..5];         // [1, 2, 3, 4, 5]，包含 5
let b = [1..<5];        // [1, 2, 3, 4]，不包含 5
let c = [0..4, 10..12]; // [0, 1, 2, 3, 4, 10, 11, 12]

debug_print("1..5:", a);
debug_print("1..<5:", b);
debug_print("组合范围:", c);
```

### 展开

在数组前加上 `..`，就能把它的元素依次放入新数组。这样既能合并多个数组，也能在开头或末尾添加元素。

```mira
let first = [1, 2, 3];
let second = [4, 5, 6];
let combined = [..first, ..second];
let with_extra = [0, ..first, 99];

debug_print("合并:", combined);
debug_print("添加元素:", with_extra);
```

## 访问元素

### 索引访问

索引从 `0` 开始，`fruits[1]` 和 `fruits.1` 都读取第二个元素。负索引从末尾计数，`-1` 表示最后一个元素。

```mira
let fruits = ["苹果", "香蕉", "橘子", "葡萄"];

debug_print("第一个:", fruits[0]);    // "苹果"
debug_print("第二个:", fruits.1);     // "香蕉"
debug_print("最后一个:", fruits[-1]); // "葡萄"，负索引从尾部开始
debug_print("倒数第二:", fruits[-2]); // "橘子"
```

索引越界时，读取结果为 `nil`。

```mira
let arr = [1, 2, 3];
debug_print("arr[10]:", arr[10]);  // nil
```

### 切片

在方括号里写一个范围，就能取出一段连续的元素，称为**切片**。省略起始索引时从数组开头取，省略结束索引时取到末尾。

```mira
let arr = [10, 20, 30, 40, 50];

debug_print("arr[1..3]:", arr[1..3]);    // [20, 30, 40]
debug_print("arr[1..<3]:", arr[1..<3]);  // [20, 30]
debug_print("arr[2..]:", arr[2..]);      // [30, 40, 50]，从索引 2 到末尾
debug_print("arr[..2]:", arr[..2]);      // [10, 20, 30]，从开头到索引 2
debug_print("arr[..]:", arr[..]);        // [10, 20, 30, 40, 50]，完整复制
debug_print("arr[1..-2]:", arr[1..-2]);  // [20, 30, 40]，支持负索引
```

## 不可变性

数组创建后就不能修改。要替换元素，用 `with()` 返回一个新数组。要追加元素，可以把原数组展开到新数组中。

```mira
let original = [1, 2, 3];

// original[0] = 10; // 错误，不能直接修改数组元素

// 在新数组中把第一个元素替换为 10
let modified = with(original, 0, 10);
debug_print("原数组:", original);   // [1, 2, 3] 不变
debug_print("新数组:", modified);   // [10, 2, 3]

// 也可以通过展开构造新数组
let appended = [..original, 4];
debug_print("追加元素:", appended); // [1, 2, 3, 4]
```

## 获取长度

`len()` 返回数组的元素个数。空数组的长度为 `0`。

```mira
let arr = [10, 20, 30];
debug_print("长度:", len(arr));      // 3
debug_print("空数组长度:", len([])); // 0
```

## 常用数组函数

### 用 `map` 转换元素

`map` 依次对每个元素调用函数，把返回值组成新数组。下面的 `fn { it * 2 }` 是一个匿名函数，`it` 表示当前元素。

```mira
let numbers = [1, 2, 3, 4, 5];
let doubled = map(numbers, fn { it * 2 });
debug_print("翻倍:", doubled); // [2, 4, 6, 8, 10]
```

### 用 `filter` 筛选元素

`filter` 只保留使条件成立的元素。下面用取余运算筛选偶数。

```mira
let numbers = [1, 2, 3, 4, 5, 6, 7, 8];
let evens = filter(numbers, fn { it % 2 == 0 });
debug_print("偶数:", evens); // [2, 4, 6, 8]
```

### 用 `sort` 排序

`sort` 默认按升序排列数字。传入比较函数 `fn (a, b) { b - a }` 可以改为降序。

```mira
let unsorted = [3, 1, 4, 1, 5, 9, 2, 6];
debug_print("升序:", sort(unsorted));

// 使用自定义比较函数降序排列
let desc = sort(unsorted, fn (a, b) { b - a });
debug_print("降序:", desc);
```

### 用 `find` 查找元素

`find` 返回第一个满足条件的元素的索引和值。如果没有符合条件的元素，就返回 `nil`。下面的第一个偶数是 `8`，索引为 `3`，因此结果是 `(3, 8)`。

```mira
let numbers = [1, 3, 5, 8, 9, 12];
let first_even = find(numbers, fn { it % 2 == 0 });
debug_print("第一个偶数:", first_even); // (3, 8)
```

### 用 `reverse` 反转顺序

```mira
let arr = [1, 2, 3, 4, 5];
debug_print("反转:", reverse(arr)); // [5, 4, 3, 2, 1]
```

### 用 `flatten` 展平嵌套数组

下面的数组包含三个子数组。`flatten` 把其中的数字依次放入一个新数组。

```mira
let nested = [[1, 2], [3, 4], [5, 6]];
debug_print("展平:", flatten(nested)); // [1, 2, 3, 4, 5, 6]
```

### 用 `all` 和 `any` 判断条件

`all` 检查是否所有元素都满足条件，`any` 检查是否至少有一个元素满足条件。

```mira
let numbers = [2, 4, 6, 8];
debug_print("全部是偶数:", all(numbers, fn { it % 2 == 0 }));  // true
debug_print("存在大于 5:", any(numbers, fn { it > 5 }));       // true
```

## 检查元素是否存在

用 [`in`](../references/keyword/in.md) 检查数组是否包含指定的值。

```mira
let colors = ["red", "green", "blue"];
debug_print("包含 green:", "green" in colors);   // true
debug_print("包含 yellow:", "yellow" in colors); // false
```

## 实际应用

`sum(..scores)` 把成绩展开为多个参数并求和。要给及格的学生排名，先用 `filter` 筛选，再用 `sort` 按分数降序排列。

```mira
// 计算一组成绩的平均分
let scores = [85, 92, 78, 95, 88, 76, 90];
let avg = sum(..scores) / len(scores);
debug_print("平均分: $(avg:.1)");

// 找出及格的同学并排序
let students = [
  (name: "小明", score: 85),
  (name: "小红", score: 55),
  (name: "小华", score: 92),
  (name: "小李", score: 48),
  (name: "小张", score: 76),
];

let passed = filter(students, fn { it.score >= 60 });
let ranked = sort(passed, fn (a, b) { b.score - a.score });

debug_print("及格学生（按分数降序）:");
for s in ranked {
  debug_print("  $(s.name): $(s.score) 分");
}
```

## 小结

- 用 `[]` 创建数组。`[1..5]` 包含 `5`，`[1..<5]` 只到 `4`。
- 索引从 `0` 开始，负索引从末尾计数，索引越界时返回 `nil`。
- 数组不可变。用 `with()` 替换元素或用 `..` 追加元素时，原数组保持不变。
- 用 `map()` 转换元素，用 `filter()` 筛选元素，用 `sort()` 排序。
- `in` 判断数组是否包含某个值，`find()` 查找第一个满足条件的元素。
