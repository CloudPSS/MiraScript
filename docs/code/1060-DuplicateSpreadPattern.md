# DuplicateSpreadPattern

等级：**错误**

数组模式中展开模式只能使用一次

## 如何修复

在同一个数组模式中只保留一个展开模式。需要进一步拆分剩余元素时，再对它们解构。

### 修改前

```mira
let [..head, middle, ..tail] = values;
```

### 修复后

```mira
let [first, ..rest] = values;
```
