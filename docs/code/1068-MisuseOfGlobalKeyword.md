# MisuseOfGlobalKeyword

等级：**错误**

`global` 关键字只能用作 `global.<name>`、`global[<name>]` 或 `in` 运算符右侧

## 如何修复

用 `global.name` 或 `global["name"]` 读取全局变量，用 `"name" in global` 检查变量是否存在。`global` 不支持切片。

### 修改前

```mira
let values = global[1..2];
```

### 修复后

```mira
let value = global["value"];
```
