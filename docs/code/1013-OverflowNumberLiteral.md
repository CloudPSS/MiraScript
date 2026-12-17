# OverflowNumberLiteral

等级：**错误**

数字字面量过大

## 如何修复

检查小数点位置和指数大小。要表示无穷大，使用 `inf` 或 `-inf`。

### 修改前

```mira
let distance = 1e9999;
```

### 修复后

```mira
let distance = inf;
```
