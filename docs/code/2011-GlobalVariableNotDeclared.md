# GlobalVariableNotDeclared

等级：**警告**

全局变量 `$0` 未声明

## 如何修复

检查全局变量名的拼写，确认宿主环境已声明该变量。

### 修改前

```mira
let user = global.uesr;
```

### 修复后

```mira
let user = global.user;
```
