---
title: 'case'
---

`case` 是 `match` 表达式中的分支。

分支按书写顺序匹配。把 `case _` 放在最后，可以处理前面各分支都未匹配的值。

```mira
fn age_group(age) {
  match age {
    case 0..12 { "child"}
    case 13..19 { "teenager" }
    case 20..64 { "adult" }
    case _ { "senior" }
  }
}
```
