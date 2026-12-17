# LiteralNotCallable

等级：**警告**

字面量不能作为函数调用

## 如何修复

直接使用字面量时，去掉后面的 `()`。需要调用函数时，将字面量换成函数名。

### 修改前

```mira
let value = 42();
```

### 修复后

```mira
fn answer() { 42 }
let value = answer();
```
