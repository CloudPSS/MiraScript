# UnmatchedCloseBrace

等级：**错误**

发现未匹配的 `}`

## 如何修复

删除多余的 `}`。如果缺少左花括号，在代码块的开头补上 `{`。

### 修改前

```mira
let value = 1;
}
```

### 修复后

```mira
let value = 1;
```
