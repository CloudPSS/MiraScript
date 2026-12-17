# ExclamationInLiteralPattern

等级：**错误**

字面量模式中不允许 `!` 运算符

## 如何修复

在模式中取反时，用 `not` 替换 `!`。

### 修改前

```mira
value is !true
```

### 修复后

```mira
value is not true
```
