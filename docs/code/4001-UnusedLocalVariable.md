# UnusedLocalVariable

等级：**提示**

局部变量未使用；请考虑删除它或使用 `_` 忽略

## 如何修复

使用变量保存的结果，或删除不需要的声明。只需保留函数调用时，用 `_` 忽略返回值。

### 修改前

```mira
let result = compute();
42
```

### 修复后

```mira
let result = compute();
result
```
