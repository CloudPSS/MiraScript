# InvalidKeyword

等级：**错误**

`$0` 是关键字，不能用作标识符

## 如何修复

为变量或函数换一个名称，避开关键字。例如，将函数名 `true` 改为 `is_enabled`。

### 修改前

```mira
fn true() { 1 }
```

### 修复后

```mira
fn is_enabled() { true }
```
