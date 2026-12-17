---
title: '?'
---

`?` 和 `:` 组成条件表达式 `cond ? a : b`。`cond` 为 `true` 时只对 `a` 求值，为 `false` 时只对 `b` 求值。

```mira
fn sign { it > 0 ? 1 : it < 0 ? -1 : 0 }
```
