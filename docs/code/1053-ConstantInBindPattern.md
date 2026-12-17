# ConstantInBindPattern

等级：**错误**

名称以 `@` 开头的变量不允许被重绑定

## 如何修复

需要重新赋值时，去掉名称开头的 `@`，用 `let mut` 声明可变变量。声明常量时，保留 `@` 并使用 `const`。

### 修改前

```mira
let mut @LIMIT = 10;
```

### 修复后

```mira
let mut limit = 10;
limit = 20;
```
