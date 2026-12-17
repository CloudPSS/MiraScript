---
title: '=='
---

`==` 判断两个值是否严格相等，比较时不进行隐式类型转换。

---

比较数字、字符串、布尔值和空值时，只有类型和值都相同，结果才为 `true`。

```mira
5 == 5             // true
```

```mira
"hello" == "hello" // true
```

```mira
true == true       // true
```

```mira
5 == "5"           // false
```

直接比较时，`nan` 与任何值都不相等，包括它自身。

```mira
nan == nan // false
```

---

数组按顺序比较元素，记录按键比较字段值，字段顺序不影响结果。比较数组元素或记录字段值时，两个 `nan` 视为相同。

```mira
[1, 2, 3] == [1, 2, 3]       // true
```

```mira
(a: 1, b: 2) == (a: 1, b: 2) // true
```

```mira
[1, 2, 3] == [1, 2, 4]       // false
```

---

函数、模块和外部对象（`extern`）按引用比较。只有引用同一个对象时，结果才为 `true`。

```mira
let fn1 = fn() { return 1; };
let fn2 = fn() { return 1; };
(fn1 == fn1, fn1 == fn2) // (true, false)
```
