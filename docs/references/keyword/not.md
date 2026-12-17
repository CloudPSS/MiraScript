---
title: 'not'
---

`not` 用于在模式匹配中取反一个模式，也可以作为 `!` 运算符的替代写法。

---

`not pattern` 匹配所有不符合 `pattern` 的值。下面的模式排除 `6` 和 `7`。

```mira
fn is_not_weekend(day) {
  day is not 6 and not 7
}
```

---

在布尔表达式中，`not` 等价于前缀运算符 `!`。

```mira
fn is_minor(age) {
  // 等同于 !(age >= 18)
  not (age >= 18)
}
```
