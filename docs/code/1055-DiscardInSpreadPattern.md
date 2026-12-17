# DiscardInSpreadPattern

等级：**错误**

展开模式中应省略丢弃弃元

## 如何修复

要忽略剩余元素，将 `.._` 改为 `..`。

### 修改前

```mira
let [first, .._] = [1, 2, 3];
```

### 修复后

```mira
let [first, ..] = [1, 2, 3];
```
