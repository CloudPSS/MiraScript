# OverflowIntegerLiteral

等级：**错误**

整数字面量过大

## 如何修复

二进制、八进制和十六进制整数字面量的最大值是 `0xFFFFFFFFFFFFFFFF`。更大的数可改用十进制科学计数法，但浮点数可能损失精度。

### 修改前

```mira
let value = 0xFFFFFFFFFFFFFFFFFFFFFFFF;
```

### 修复后

```mira
let value = 7.922_816_251_426_434e+28;
```
