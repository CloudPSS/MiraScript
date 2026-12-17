# BadInterpolation

等级：**错误**

无效的插值表达式

## 如何修复

补全插值表达式。表达式较复杂时，先把结果保存到变量 `total` 中，再用 `$total` 插入结果。

### 修改前

```mira
let text = "total: $(1 + )";
```

### 修复后

```mira
let total = 1 + 2;
let text = "total: $total";
```
