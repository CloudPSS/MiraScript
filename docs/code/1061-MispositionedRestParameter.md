# MispositionedRestParameter

等级：**错误**

函数声明中剩余参数应为最后一个参数

## 如何修复

将 `..rest` 等剩余参数移到参数列表的末尾。

### 修改前

```mira
fn collect(..rest, last) { rest }
```

### 修复后

```mira
fn collect(first, ..rest) { rest }
```
