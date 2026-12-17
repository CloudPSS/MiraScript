# 循环

MiraScript 提供三种循环。`for` 遍历一组值，`while` 在条件成立时重复执行，`loop` 则持续执行，直到显式退出。三种循环都是表达式，可以把结果赋给变量。

## `for` 循环

在 `for … in …` 中，`in` 后面指定要遍历的范围、数组或记录。每次循环都会把当前值绑定到 `in` 前面的变量。

### 遍历范围

[`..`](../references/operator/spread_range.md) 指定的范围包含终点，[`..<`](../references/operator/half_open_range.md) 指定的范围不包含终点。下面两个循环都执行 5 次。

```mira
// 1 到 5（包含 5）
for i in 1..5 {
  debug_print("i =", i);
}
```

```mira
// 0 到 4（不包含 5）
for i in 0..<5 {
  debug_print("i =", i);
}
```

### 遍历数组

遍历数组时，循环变量依次绑定到每个元素。下面的循环按顺序输出三种水果的名称。

```mira
let fruits = ["苹果", "香蕉", "橘子"];
for fruit in fruits {
  debug_print("水果:", fruit);
}
```

### 遍历记录

遍历记录时，循环变量 `key` 依次绑定到各个键名。用 `person[key]` 读取对应的字段值。

```mira
let person = (name: "小明", age: 20, city: "北京");
for key in person {
  debug_print("$key:", person[key]);
}
```

## `while` 循环

`while` 在每次执行循环体前检查条件。条件必须是布尔值，为 `true` 时执行循环体，为 `false` 时结束循环。

```mira
let mut count = 1;
while count <= 5 {
  debug_print("第 $count 次");
  count += 1;
}
```

### 累加求和

从 1 开始，每次把 `i` 加到 `sum` 上，再将 `i` 加 1。当 `i` 增至 101 时，循环结束，`sum` 的值为 `5050`。

```mira
let mut sum = 0;
let mut i = 1;
while i <= 100 {
  sum += i;
  i += 1;
}
debug_print("1 + 2 + ... + 100 =", sum);
```

## `loop` 循环

`loop` 不检查循环条件。下面的循环依次输出 1 到 5，等到 `n` 大于 5 时用 `break` 退出。

```mira
let mut n = 1;
loop {
  if n > 5 {
    break;
  }
  debug_print("n =", n);
  n += 1;
}
```

## `break` 和 `continue`

`continue` 跳过本次循环剩余的语句，进入下一次循环。下面的代码跳过偶数，只输出奇数。

```mira
// 使用 continue 跳过偶数
for i in 1..10 {
  if i % 2 == 0 {
    continue; // 跳过偶数
  }
  debug_print("奇数:", i);
}
```

`break` 立即退出当前循环。下面的代码在 `i` 等于 6 时退出，只输出前 5 个数字。

```mira
for i in 1..100 {
  if i > 5 {
    break; // 只处理前 5 个
  }
  debug_print("处理:", i);
}
```

## 循环作为表达式

用循环查找数据时，可以直接把循环的值赋给变量，保存查找结果。

### 用 `break` 返回结果

`break n;` 退出循环，并将 `n` 的值作为循环表达式的值。下面的数组中，第一个大于 5 的数字是 `7`，找到它后就不再遍历剩余元素。

```mira
let numbers = [3, 7, 2, 8, 1, 9, 4];

// 查找第一个大于 5 的数字
let found = for n in numbers {
  if n > 5 {
    break n;
  }
};

debug_print("找到:", found); // 7
```

### `else` 分支

`for` 遍历完所有值或 `while` 的条件变为 `false` 时，循环正常结束，结果取自 `else` 分支。没有 `else` 分支时，结果为 `nil`。用 `break` 退出循环会跳过 `else` 分支。

```mira
// 查找偶数，如果没找到返回默认值
let result = for n in [1, 3, 5, 7] {
  if n % 2 == 0 {
    break n;
  }
} else {
  "没有找到偶数"
};

debug_print(result); // "没有找到偶数"
```

```mira
// while 也支持 else
let mut count = 0;
let msg = while count < 3 {
  count += 1;
} else {
  "循环正常结束"
};
debug_print(msg); // "循环正常结束"
```

## 实际应用

### 找出数组中的最大值

用非空数组的第一个元素初始化 `max_val`，遇到更大的值时就更新它。遍历结束后，`max_val` 的值为 `89`。

```mira
let data = [34, 12, 67, 23, 89, 45, 56];
let mut max_val = data[0];
for val in data {
  if val > max_val {
    max_val = val;
  }
}
debug_print("最大值:", max_val);
```

### 构建新数组

数组不可变。每次遇到正数时，用 `[..squares, n^2]` 创建一个新数组，再赋给 `squares`。最终得到 `[1, 16, 25]`。

```mira
// 筛选出正数并求平方
let numbers = [-3, 1, -2, 4, 0, 5, -1];
let mut squares = [];
for n in numbers {
  if n > 0 {
    squares = [..squares, n^2];
  }
}
debug_print("正数的平方:", squares);
```

### 在矩阵中查找元素

外层循环遍历行，内层循环遍历列。找到目标值后，`return` 直接退出函数，返回包含行索引和列索引的记录。遍历完整个矩阵仍未找到时，函数返回 `nil`。

```mira
fn find_in_matrix(matrix, target) {
  for row in 0..<len(matrix) {
    for col in 0..<len(matrix[row]) {
      if matrix[row][col] == target {
        return (row: row, col: col);
      }
    }
  }
  nil
}

let matrix = [
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
];

let pos = find_in_matrix(matrix, 5);
debug_print("5 的位置:", pos);
```

## 小结

- `for` 可以遍历数字范围、数组元素或记录的键名。
- `while` 在条件为 `true` 时重复执行，`loop` 则不检查条件。
- `continue` 跳过本次循环剩余的语句，`break` 退出当前循环。
- `break value;` 将 `value` 作为循环表达式的值。
- `for` 和 `while` 正常结束时，结果取自 `else` 分支。省略该分支时，结果为 `nil`。
