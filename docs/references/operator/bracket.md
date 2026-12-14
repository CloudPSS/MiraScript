---
title: '[ ]'
token: ['[', ']']
---

`[ ]` 用于数组字面量、索引访问与切片。

---

用数组字面量创建数组。

```mira
[1, 2, 3]
```

---

用索引读取数组元素，用键名读取记录字段。负索引从数组末尾计数。

```mira
let arr = [1, 2, 3];
let record = (key: "月壤");
let first = arr[0];
let last = arr[-1];
let value = record["key"];
(:first, :last, :value) // (first: 1, last: 3, value: "月壤")
```

---

切片范围 `..` 包含结束位置，`..<` 排除结束位置。

```mira
let arr = [1, 2, 3, 4];
let first_two = arr[0..1];
let without_last = arr[..<-1];
[first_two, without_last] // [[1, 2], [1, 2, 3]]
```
