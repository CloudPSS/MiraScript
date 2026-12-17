# EmptyInterpolation

等级：**错误**

插值表达式为空

## 如何修复

在 `$()` 中写入表达式，或直接用 `$value` 插入变量 `value` 的值。无需插值时，删除 `$()`。

### 修改前

```mira
let text = "value: $()";
```

### 修复后

```mira
let value = 42;
let text = "value: $value";
```
