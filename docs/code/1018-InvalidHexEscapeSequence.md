# InvalidHexEscapeSequence

等级：**错误**

十六进制转义序列的值不是有效的 ASCII 字符

## 如何修复

在 `\x` 后写两位十六进制数字，取值范围为 `00` 到 `7F`。超出 ASCII 范围的字符用 Unicode 转义表示，如 `\u{FF}`。

### 修改前

```mira
let letter = "\xFF";
```

### 修复后

```mira
let letter = "\x41";
```
