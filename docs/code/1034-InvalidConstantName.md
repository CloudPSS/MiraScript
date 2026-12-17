# InvalidConstantName

等级：**错误**

常量名必须以 `@` 开头

## 如何修复

在常量名前加上 `@`。常量名通常用大写字母，如 `@LIMIT`。

### 修改前

```mira
const LIMIT = 10;
```

### 修复后

```mira
const @LIMIT = 10;
```
