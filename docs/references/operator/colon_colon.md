---
title: '::'
---

`::` 用于扩展调用，将左侧的值作为右侧函数的第一个参数。

```mira
"Hello"::chars()::join("|")
// 相当于 join(chars("Hello"), "|")
```
