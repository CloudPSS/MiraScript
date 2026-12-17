# MutInDiscardPattern

等级：**错误**

弃元模式中不能使用 `mut`

## 如何修复

删除 `_` 前的 `mut`。弃元 `_` 只丢弃值，不创建变量绑定。

### 修改前

```mira
let mut _ = compute();
```

### 修复后

```mira
let _ = compute();
```
