# MissingBindOperator

等级：**错误**

在 bind 或 const 语句中需要 `=` 运算符

## 如何修复

在初始值前补上 `=`，如 `let answer = 42;` 或 `const @ANSWER = 42;`。

### 修改前

```mira
let answer 42;
```

### 修复后

```mira
let answer = 42;
```
