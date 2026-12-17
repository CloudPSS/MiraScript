# InvalidNumberLiteral

等级：**错误**

无效的数字字面量

## 如何修复

检查数字的整数、小数和指数部分是否完整。例如，将 `1e+` 补全为 `1e+2`。

### 修改前

```mira
let rate = 1e+;
```

### 修复后

```mira
let rate = 1e+2;
```
