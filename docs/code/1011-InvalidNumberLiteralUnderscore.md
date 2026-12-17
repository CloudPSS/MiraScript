# InvalidNumberLiteralUnderscore

等级：**错误**

数字字面量不能以下划线开头或结尾

## 如何修复

删除开头或结尾的下划线。需要分组时，把下划线放在数字之间，如 `1_000`。

### 修改前

```mira
let size = 1000_;
```

### 修复后

```mira
let size = 1_000;
```
