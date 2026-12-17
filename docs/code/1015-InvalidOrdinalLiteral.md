# InvalidOrdinalLiteral

等级：**错误**

无效的序数字面量；请移除前导零和下划线，或改用 `[$0]`

## 如何修复

去掉序数中的前导零和下划线，或改用方括号索引。例如，将 `point.01` 改为 `point.1` 或 `point[1]`。

### 修改前

```mira
let second = point.01;
```

### 修复后

```mira
let second = point[1];
```
