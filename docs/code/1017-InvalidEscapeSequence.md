# InvalidEscapeSequence

等级：**错误**

字符串中的转义序列无效

## 如何修复

检查反斜杠后的字符。要保留反斜杠本身，写成 `\\`，或改用逐字字符串。

### 修改前

```mira
let path = "C:\q";
```

### 修复后

```mira
let path = @"C:\q"@;
```
