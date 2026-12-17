# DuplicateVariableDeclaration

等级：**错误**

该变量已...

## 如何修复

为同一作用域中的不同变量使用不同的名称。要更新已有的可变变量，直接赋值。

### 修改前

```mira
let value = 1;
let value = 2;
```

### 修复后

```mira
let first = 1;
let second = 2;
```
