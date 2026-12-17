# NonNumberOrStringInComparison

等级：**警告**

比较表达式中不能使用非数字或字符串字面量

## 如何修复

比较大小时，使用数字或字符串。例如，判断 `value` 是否为正数时，写成 `value is > 0`。

### 修改前

```mira
value is > true
```

### 修复后

```mira
value is > 0
```
