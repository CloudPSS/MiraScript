---
title: 'for'
---

`for` 用于遍历可迭代对象。

---

遍历范围时，`1..3` 和 `1..<4` 都依次产生 `1`、`2`、`3`。

```mira
let mut sum = 0;
for i in 1..3 { // 或者 1..<4
  sum += i;
}
// sum == 6
```

---

遍历数组时，循环变量依次绑定到各个元素。

```mira
let arr = [10, 20, 30];
let mut sum = 0;
for value in arr {
  sum += value;
}
// sum == 60
```

---

遍历记录时，循环变量依次绑定到各个键。用 `record[key]` 读取对应的字段值。

```mira
let record = (a: 1, b: 2, c: 3);
let mut sum = 0;
for key in record {
  sum += record[key];
}
// sum == 6
```
