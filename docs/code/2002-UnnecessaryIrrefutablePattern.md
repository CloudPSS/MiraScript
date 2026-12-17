# UnnecessaryIrrefutablePattern

等级：**警告**

不可失败匹配中的该模式是多余的；请考虑移除它或改为在 `is` 表达式中使用

## 如何修复

`let` 解构只绑定变量。要检查元素是否匹配，用 `is` 或 `match`。只需提取部分元素时，用 `_` 忽略其余位置。

### 修改前

```mira
let [x, 1, 2] = arr;
```

### 修复后

```mira
let succeed = arr is [x, 1, 2];
```

```mira
let [x, _, _] = arr;
```
