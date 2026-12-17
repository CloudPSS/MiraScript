# MissingFunctionName

等级：**错误**

声明中缺少函数名

## 如何修复

在 `fn` 后补上函数名。需要匿名函数时，将函数表达式赋给变量，如 `let double = fn (x) { x * 2 };`。

### 修改前

```mira
fn (x) { x * 2 }
```

### 修复后

```mira
fn double(x) { x * 2 }
```
