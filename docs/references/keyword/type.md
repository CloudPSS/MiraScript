---
title: 'type'
---

`type` 用于获得值的类型名字符串。

```mira
type(1)       // "number"
```

```mira
nil::type()   // "nil"（扩展调用写法）
```

---

`type` 是上下文关键字，也可以用作变量名。要调用变量 `type` 绑定的函数，可以写成 `type!()`，以区别于类型查询 `type(value)`。

```mira
let type = fn { 1 }; // 不支持 fn type { .. }
type!() // 1 （通过添加 ! 避免与 type 关键字混淆）
```
