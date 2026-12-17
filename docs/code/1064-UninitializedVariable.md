# UninitializedVariable

等级：**错误**

变量无法在此之前访问...

## 如何修复

先绑定变量，再读取它。例如，在 `&&` 左侧用 `is` 绑定 `value`，在右侧读取 `value`。

### 修改前

```mira
value == 1 && 1 is value
```

### 修复后

```mira
1 is value && value == 1
```
