# UnexpectedGlobal

等级：**错误**

意外的 `global`；它是用于全局变量的保留关键字

## 如何修复

在 `global` 后指定全局变量名，如 `global.answer` 或 `global["answer"]`。

### 修改前

```mira
let value = global;
```

### 修复后

```mira
let value = global.answer;
```
