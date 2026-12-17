# MissingSemicolon

等级：**错误**

语句末尾缺少 `;`

## 如何修复

在 `let` 声明、赋值等语句末尾补上 `;`。用脚本或块的最后一个表达式返回结果时，末尾不加分号。

### 修改前

```mira
let answer = 42
answer
```

### 修复后

```mira
let answer = 42;
answer
```
