---
title: 'break'
---

`break` 用于提前退出 `for` / `while` / `loop`。

---

`break;` 退出当前循环，循环表达式的值为 `nil`。

```mira
let mut i = 0;
loop {
  i += 1;
  break;
}
```

---

`break value;` 退出当前循环，并将 `value` 作为循环表达式的值。

```mira
let mut i = 0;
let result = loop {
  i += 1;
  if i == 10 {
    break i * 2;
  }
};
// result 的值是 20
```
