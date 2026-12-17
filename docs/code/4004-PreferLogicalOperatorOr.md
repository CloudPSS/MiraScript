# PreferLogicalOperatorOr

等级：**提示**

逻辑运算中更推荐使用 `||` 而非 `or`

## 如何修复

在逻辑表达式中，用 `||` 替换 `or`。组合模式时，仍用 `or`。

### 修改前

```mira
let ready = cached or loaded;
```

### 修复后

```mira
let ready = cached || loaded;
```
