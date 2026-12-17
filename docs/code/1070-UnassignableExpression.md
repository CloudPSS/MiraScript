# UnassignableExpression

等级：**错误**

只能对变量或字段访问赋值

## 如何修复

先用 `let mut` 将表达式的值绑定到变量，再给变量赋值。给对象属性赋值时，目标必须是 `extern` 对象的可写属性。

### 修改前

```mira
(1 + 2) = 3;
```

### 修复后

```mira
let mut value = 1 + 2;
value = 3;
```
