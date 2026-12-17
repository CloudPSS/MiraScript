# InterpolatedNameRecordPattern

等级：**错误**

记录模式中不允许插值名称

## 如何修复

在记录模式中直接写出字段名。字段名需要动态计算时，用 `record[key]` 读取对应的值。

### 修改前

```mira
let (`$key`: value) = record;
```

### 修复后

```mira
let (name: value) = record;
```
