# UnreachableCode

等级：**提示**

此处的代码不可达。

在以下常见情形中，编译器能确定某段代码不会执行。

- 同一代码块中，语句位于 `return`、`break` 或 `continue` 之后。
- 前面的所有分支都已退出当前代码块，或前面的循环没有可达的出口。
- 根据布尔字面量及其逻辑组合，可以确定某个分支不会执行。
- 前面的 `case` 已匹配所有情况，且没有守卫条件或守卫条件恒为真。

## 如何修复

删除不需要的代码。要保留的操作应放在跳转之前。在 `match` 中，先匹配具体情况，再用 `case _` 处理其余情况。

### 修改前

```mira
fn example() {
  return 1;
  debug_print("unreachable");
}

match value {
  case _ { "fallback" }
  case 1 { "one" }
}
```

### 修复后

```mira
fn example() {
  debug_print("reachable");
  1
}

match value {
  case 1 { "one" }
  case _ { "fallback" }
}
```

编译器不会追踪变量的值或分析被调用函数的行为。如果无法确定 `case _ if condition` 的守卫条件是否成立，后续分支仍有可能执行。

函数声明会提升到所在作用域的开头。即使声明写在跳转之后，编译器也不会将声明本身标记为不可达。
