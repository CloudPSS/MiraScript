# UnexpectedUnderscore

等级：**错误**

意外的 `_`；它是用于丢弃值的保留关键字

## 如何修复

`_` 会丢弃值。后续需要读取这个值时，用变量名替换 `_`。

### 修改前

```mira
let _ = 1;
_;
```

### 修复后

```mira
let value = 1;
value
```
