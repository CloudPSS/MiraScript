# LiteralNotIndexable

等级：**警告**

字面量不能作为记录或数组访问

## 如何修复

检查 `[]` 前的值。要读取数组元素，写成 `values[0]`。要读取记录字段，写成 `record["name"]`。

### 修改前

```mira
let value = 42[0];
```

### 修复后

```mira
let value = [42][0];
```
