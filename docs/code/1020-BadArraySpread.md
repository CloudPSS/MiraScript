# BadArraySpread

等级：**错误**

在 `..` 之后需要表达式

## 如何修复

在 `..` 后写出要展开的数组。如果没有要展开的元素，删除 `..`。

### 修改前

```mira
let values = [1, ..];
```

### 修复后

```mira
let more = [2, 3];
let values = [1, ..more];
```
