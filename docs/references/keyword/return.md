---
title: 'return'
---

`return` 用于从函数中返回值。

`return value;` 立即结束当前函数或脚本，并返回 `value`。省略返回值时，`return;` 返回 `nil`。

```mira
fn abs {
  if it < 0 { return -it; }
  return it;
}
```
