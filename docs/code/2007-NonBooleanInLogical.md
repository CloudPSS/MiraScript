# NonBooleanInLogical

等级：**警告**

逻辑表达式中不能使用非布尔字面量

## 如何修复

`&&`、`||` 和前缀 `!` 的操作数应为布尔值。要判断数字是否非零，写成 `value != 0`。

### 修改前

```mira
let allowed = 1 && true;
```

### 修复后

```mira
let allowed = true && true;
```
