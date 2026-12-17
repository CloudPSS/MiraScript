# UnterminatedInterpolation

等级：**错误**

插值表达式未终止

## 如何修复

在字符串的结束引号前，为 `$(` 补上 `)`，或为 `${` 补上 `}`。

### 修改前

```mira
let text = "total: $(price";
```

### 修复后

```mira
let price = 10;
let text = "total: $(price)";
```
