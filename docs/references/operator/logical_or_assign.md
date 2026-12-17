---
title: '||='
---

`||=` 是逻辑或赋值运算符。仅当 `x` 为 `false` 时，`x ||= y` 才对 `y` 求值并将结果赋给 `x`。

```mira
let mut b = false;
b ||= true;
// b == true
```
