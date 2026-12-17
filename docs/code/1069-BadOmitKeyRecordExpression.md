# BadOmitKeyRecordExpression

等级：**错误**

无法从表达式推断键名

## 如何修复

字段值来自函数调用时，写出字段名，如 `(name: get_name())`。同名变量或字段可以简写，如 `(:name)` 或 `(:user.name)`。

### 修改前

```mira
let user = (:get_name());
```

### 修复后

```mira
let user = (name: get_name());
```
