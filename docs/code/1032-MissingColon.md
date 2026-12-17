# MissingColon

等级：**错误**

条件表达式中缺少 `:`

## 如何修复

在条件表达式的两个分支之间补上 `:`，或改用 `if ... else ...` 表达式。

### 修改前

```mira
let label = true ? "yes" "no";
```

### 修复后

```mira
let label = if true { "yes" } else { "no" };
```
