# MissingOpenParenAfterType

等级：**错误**

`type` 是类函数关键字；请在此处添加 `(`

## 如何修复

把要查询类型的表达式放在圆括号内，如 `type(1)`。

### 修改前

```mira
let kind = type 1;
```

### 修复后

```mira
let kind = type(1);
```
