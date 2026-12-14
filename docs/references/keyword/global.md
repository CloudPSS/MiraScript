---
title: 'global'
---

`global` 关键字用于读取全局变量或判断某个全局变量是否存在。

---

局部变量与全局变量同名时，用 `global.` 指定要读取的全局变量。

```mira
let PI = 3.14;
(local: PI, builtin: global.PI) // (local: 3.14, builtin: 3.141592653589793)
```

---

如果宿主提供了名为 `if` 的全局变量，可以用 `global.if` 读取。也可以先用 `in` 检查变量是否存在，再按名称读取。

```mira
fn get_global(name, fallback) {
  if name in global { global[name] } else { fallback }
}

[get_global("PI", 0), get_global("if", 0)]
```
