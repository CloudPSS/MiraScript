# MissingOpenParenAfterExtension

等级：**错误**

扩展调用必须以参数列表结尾；请在此处添加 `(`

## 如何修复

在扩展调用的函数名后补上参数列表。没有额外参数时也要写 `()`。

### 修改前

```mira
" text "::trim;
```

### 修复后

```mira
" text "::trim();
```
