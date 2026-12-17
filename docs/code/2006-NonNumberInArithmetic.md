# NonNumberInArithmetic

等级：**警告**

算术表达式中不能使用非数字字面量

## 如何修复

用数字进行算术运算。要把布尔值用于计算，先用 `if` 明确指定 `true` 和 `false` 分别对应的数字。

### 修改前

```mira
let value = true + 1;
```

### 修复后

```mira
let value = 1 + 1;
```
