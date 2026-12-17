# InvalidReservedKeyword

等级：**错误**

`$0` 是保留关键字，不能用作标识符

## 如何修复

将保留关键字换成能说明用途的名称，例如将 `op` 改为 `operation`。

### 修改前

```mira
let op = "add";
```

### 修复后

```mira
let operation = "add";
```
