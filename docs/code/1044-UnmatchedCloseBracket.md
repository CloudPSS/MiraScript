# UnmatchedCloseBracket

等级：**错误**

发现未匹配的 `]`

## 如何修复

删除多余的 `]`。如果缺少左中括号，在数组或索引的开头补上 `[`。

### 修改前

```mira
let value = 1;
]
```

### 修复后

```mira
let values = [1];
```
