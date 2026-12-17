# ImmutableVariableAssignment

等级：**错误**

不能对不可变变量赋值...

## 如何修复

需要重新赋值时，将声明改为 `let mut`。要保留原值，用 `let` 将新值绑定到另一个变量。

### 修改前

```mira
let count = 0;
count = 1;
```

### 修复后

```mira
let mut count = 0;
count = 1;
```
