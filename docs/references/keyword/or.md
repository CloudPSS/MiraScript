---
title: 'or'
---

`or` 用于在模式匹配中组合多个模式，也可以作为 `||` 运算符的替代写法。

---

`or` 要求两侧的模式中至少有一个匹配。即使左侧匹配成功，仍会检查右侧的模式。

```mira
fn is_weekend(day) {
  day is 6 or 7
}
```

---

在布尔表达式中，`or` 等价于 `||`。左侧为 `true` 时，右侧不会求值。

```mira
fn is_superuser(role) {
  // 等同于 role == "admin" || role == "superuser"
  role == "admin" or role == "superuser"
}
```
