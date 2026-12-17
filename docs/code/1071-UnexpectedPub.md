# UnexpectedPub

等级：**错误**

在模块声明之外出现意外的 `pub`

## 如何修复

将需要导出的声明移到模块内。无需导出时，删除 `pub`。

### 修改前

```mira
pub let version = "1.0";
```

### 修复后

```mira
mod config {
  pub let version = "1.0";
}
```
