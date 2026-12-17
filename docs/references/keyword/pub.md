---
title: 'pub'
---

`pub` 用于将模块内的声明导出。

模块外可以读取 `counter.value`，也可以调用 `counter.inc()`。只有模块内部的代码才能给 `value` 重新赋值。

```mira
mod counter {
  pub let mut value = 0;
  pub fn inc(){
    value += 1;
  }
}

debug_print(counter.value); // 0
counter.inc();
debug_print(counter.value); // 1
```
