# BadOmitKeyRecordPattern

等级：**错误**

省略记录字段名时需要绑定模式

## 如何修复

省略字段名时，在 `:` 后写出同名变量。例如，`:name` 等价于 `name: name`。

### 修改前

```mira
let (:1) = record;
```

### 修复后

```mira
let (:name) = record;
```
