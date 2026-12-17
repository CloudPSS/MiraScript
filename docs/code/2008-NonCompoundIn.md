# NonCompoundIn

等级：**警告**

`in` 运算符右侧必须为复合类型

## 如何修复

检查元素是否存在时，在 `in` 或 `not in` 右侧写数组。检查键是否存在时，在右侧写记录、模块或外部对象。检查全局变量时使用 `global`。

### 修改前

```mira
let found = 1 in 2;
```

### 修复后

```mira
let found = 1 in [1, 2];
```
