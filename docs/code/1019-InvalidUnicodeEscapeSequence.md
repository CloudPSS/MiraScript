# InvalidUnicodeEscapeSequence

等级：**错误**

Unicode 转义序列的值不是有效的 Unicode 码点

## 如何修复

在 `\u{...}` 中填写 `0` 到 `10FFFF` 之间的十六进制数，避开代理码点 `D800` 到 `DFFF`。

### 修改前

```mira
let face = "\u{110000}";
```

### 修复后

```mira
let face = "\u{1F600}";
```
