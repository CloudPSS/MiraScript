# PreferLogicalOperatorNot

等级：**提示**

逻辑运算中更推荐使用 `!` 而非 `not`

## 如何修复

在逻辑表达式中，用 `!` 替换 `not`。对模式取反时，仍用 `not`。

### 修改前

```mira
let hidden = not visible;
```

### 修复后

```mira
let hidden = !visible;
```
