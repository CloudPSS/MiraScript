# MissingOpenBrace

等级：**错误**

缺少 `{` 以打开花括号

## 如何修复

在条件分支、循环体、函数体或模块体的开头补上 `{`。

### 修改前

```mira
if true 1 }
```

### 修复后

```mira
if true { 1 }
```
