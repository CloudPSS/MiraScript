# PreferParenthesesForRecordLiteral

等级：**提示**

记录字面量声明中更推荐使用 `()` 而非 `{}`

## 如何修复

用圆括号 `()` 表示记录，便于与使用花括号 `{}` 的代码块区分。

### 修改前

```mira
let user = { "name": "Mira" };
```

### 修复后

```mira
let user = (name: "Mira");
```
