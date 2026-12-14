---
title: '!'
---

`!` 既可以作为前缀逻辑非，也可以作为后缀非空断言。

---

逻辑非的操作数必须是布尔值。

```mira
let x = false;
!x // true
```

---

非空断言会返回原值。如果操作数为 `nil`，断言就会失败。

```mira
let sample = (mass: 0);
sample.mass! // 0
```

下面的反例会触发非空断言错误。

```mira
let x = nil;
x!
```
