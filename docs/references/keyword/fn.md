---
title: 'fn'
---

使用 `fn` 关键字定义一个函数或函数表达式。

---

在 `fn` 后写出函数名和参数列表，声明具名函数。

```mira
fn add(a, b) {
  return a + b;
}
```

---

省略函数名即可创建匿名函数。这里将匿名函数绑定到变量 `multiply`。

```mira
let multiply = fn (x, y) {
  return x * y;
};
```

---

函数只有一个参数时，可以省略整个参数列表，在函数体中用 `it` 引用该参数。

```mira
fn square {
  return it * it;
}
```
