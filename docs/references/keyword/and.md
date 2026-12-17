---
title: 'and'
---

`and` 用于在模式匹配中组合多个模式，也可以作为 `&&` 运算符的替代写法。

---

`and` 要求两侧的模式都匹配。即使左侧匹配失败，仍会检查右侧的模式。

```mira
fn is_month(month) {
  month is >= 1 and <= 12
}
```

---

在布尔表达式中，`and` 等价于 `&&`。左侧为 `false` 时，右侧不会求值。

```mira
fn is_adult(age) {
  // 等同于 age >= 18 && age <= 65
  age >= 18 and age <= 65
}
```
