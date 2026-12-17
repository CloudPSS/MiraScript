# UnmatchedCloseParen

等级：**错误**

发现未匹配的 `)`

## 如何修复

删除多余的 `)`。如果缺少左圆括号，在分组表达式或参数列表的开头补上 `(`。

### 修改前

```mira
let value = 1;
)
```

### 修复后

```mira
let value = (1);
```
