# InvalidConstantLiteral

等级：**错误**

此处只允许常量或字面量

## 如何修复

在关系模式中用字面量或 `@` 常量指定比较值。范围模式的两个端点也遵循这条规则。

### 修改前

```mira
let limit = 10;
20 is > limit
```

### 修复后

```mira
const @LIMIT = 10;
20 is > @LIMIT
```
