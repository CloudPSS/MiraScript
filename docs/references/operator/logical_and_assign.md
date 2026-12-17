---
title: '&&='
---

`&&=` 是逻辑与赋值运算符。仅当 `x` 为 `true` 时，`x &&= y` 才对 `y` 求值并将结果赋给 `x`。

```mira
let mut b = true;
b &&= false;
// b == false
```
