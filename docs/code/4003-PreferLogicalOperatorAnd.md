# PreferLogicalOperatorAnd

等级：**提示**

逻辑运算中更推荐使用 `&&` 而非 `and`

## 如何修复

在逻辑表达式中，用 `&&` 替换 `and`。组合模式时，仍用 `and`。

### 修改前

```mira
let ready = loaded and valid;
```

### 修复后

```mira
let ready = loaded && valid;
```
