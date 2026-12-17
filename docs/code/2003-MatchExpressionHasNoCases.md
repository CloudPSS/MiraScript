# MatchExpressionHasNoCases

等级：**警告**

该 `match` 表达式没有分支；它永远不会匹配任何值

## 如何修复

为 `match` 添加至少一个 `case` 分支。需要默认值时，在最后用 `case _` 匹配其余情况。

### 修改前

```mira
let label = match value { };
```

### 修复后

```mira
let label = match value {
  case nil { "empty" }
  case _ { "value" }
};
```
