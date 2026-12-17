# InvalidTypeCall

等级：**错误**

`type` 调用必须恰好有一个参数

## 如何修复

只向 `type` 传入一个参数。要查看多个值的类型，分别调用 `type`。

### 修改前

```mira
let kind = type(1, 2);
```

### 修复后

```mira
let kind = type(1);
```
