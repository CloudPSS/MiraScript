# MisleadingNilVariable

等级：**警告**

`$0` 不是空值；显式使用全局变量 `global.$0` 或空值 `nil`

## 如何修复

用 `nil` 表示空值。如果 `null` 是宿主提供的全局变量，用 `global.null` 读取它。

### 修改前

```mira
let fallback = null;
```

### 修复后

```mira
let fallback = nil;
```
