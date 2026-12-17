---
title: 'in'
---

`in` 用于“包含/存在”判断，以及 `for` 循环。

---

`value in array` 判断数组是否包含指定的值。

```mira
fn is_spring(month) {
  month in [3, 4, 5]
}
```

---

对于记录、模块和外部对象（`extern`），`in` 判断指定的键是否存在。

```mira
let record = (a: 1, b: 2, c: 3);
let a_exists = 'a' in record; // true
```

---

`name in global` 判断指定名称的全局变量是否存在。

```mira
if 'my_global' in global {
  debug_print('my_global exists');
}
```

---

在 `for` 循环中，`in` 右侧指定要遍历的范围或可迭代对象。

```mira
for i in 1..3 {
  // i: 1, 2, 3
}
```
