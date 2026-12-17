# PreferIfExpression

等级：**提示**

更推荐使用 if 表达式而非条件表达式

## 如何修复

将条件表达式改写为 `if ... else ...`，把两个分支的结果分别写在对应的代码块中。

### 修改前

```mira
let label = ready ? "yes" : "no";
```

### 修复后

```mira
let label = if ready { "yes" } else { "no" };
```
