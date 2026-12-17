# 模块

模块把相关的变量、常量和函数组织在同一个名称下。不同模块可以使用相同的成员名。

## 定义模块

用 `mod` 关键字定义模块，用 `pub` 关键字标记公开成员。没有 `pub` 的成员只能在模块内部访问。

```mira
mod math_utils {
  // pub 标记的成员可以从外部访问
  pub fn square { it^2 }
  pub fn cube { it^3 }
  pub const @PI_APPROX = 3.14;

  // 没有 pub 的成员是私有的，只能在模块内部使用
  fn helper { it * 2 }

  // 内部可以使用私有成员
  pub fn double_square { helper(it)::square() }
}

debug_print("square(5) =", math_utils.square(5));
debug_print("cube(3) =", math_utils.cube(3));
debug_print("PI ≈", math_utils.@PI_APPROX);
debug_print("double_square(3) =", math_utils.double_square(3));
```

`helper` 是私有函数，公开函数 `double_square` 可以调用它。`math_utils.double_square(3)` 先将 `3` 加倍，再计算平方，得到 `36`。

## 访问模块成员

在模块名后加上 `.` 和成员名，读取模块的公开成员。例如，`config.port` 的值为 `8080`。

```mira
mod config {
  pub let host = "localhost";
  pub let port = 8080;
  pub let version = "1.0.0";
}

debug_print("服务器: $(config.host):$(config.port)");
debug_print("版本:", config.version);
```

## 模块中的可变状态

用 `pub let mut` 声明公开的可变变量。模块外部可以读取它的值，也可以调用模块提供的函数来更新它。

```mira
mod counter {
  pub let mut value = 0;

  pub fn increment() {
    value += 1;
  }

  pub fn reset() {
    value = 0;
  }
}

debug_print("初始值:", counter.value);
counter.increment();
counter.increment();
counter.increment();
debug_print("加三次:", counter.value);
counter.reset();
debug_print("重置后:", counter.value);
```

:::info
在模块外直接给成员赋值会报错，例如 `counter.value = 10`。这里调用三次 `counter.increment()` 后，`counter.value` 增至 `3`。调用 `counter.reset()` 后，它的值恢复为 `0`。
:::

## 嵌套模块

在模块中用 `pub mod` 定义公开的子模块。外部代码可以逐层访问成员，例如用 `app.database.connection` 读取数据库连接地址。

```mira
mod app {
  pub mod database {
    pub let connection = "mysql://localhost:3306";
    pub fn query(sql) { "执行查询: $sql" }
  }

  pub mod cache {
    pub let mut size = 0;
    pub fn add() { size += 1; }
  }
}

debug_print(app.database.connection);
debug_print(app.database.query("SELECT * FROM users"));

app.cache.add();
debug_print("缓存大小:", app.cache.size);
```

## 遍历模块

用 `for` 遍历模块时，循环变量依次绑定到公开成员的名称。用 `settings[key]` 读取对应的值。

```mira
mod settings {
  pub let theme = "dark";
  pub let language = "zh-CN";
  pub let font_size = 14;
}

for key in settings {
  debug_print("$key:", settings[key]);
}
```

## 解构模块

用记录模式解构模块，可以将公开成员绑定到局部变量。下面的代码提取了 `add` 和 `mul`，调用时可以省略模块名。

```mira
mod utils {
  pub fn add(x, y) { x + y }
  pub fn mul(x, y) { x * y }
}

let (:add, :mul) = utils;
debug_print("add(3, 4) =", add(3, 4));
debug_print("mul(3, 4) =", mul(3, 4));
```

## 内置模块：`matrix`

[`matrix` 模块](../lib/20-matrix.md) 用二维数组表示矩阵，每个内层数组表示一行。`matrix.size` 返回 `[行数, 列数]`，`matrix.transpose` 交换矩阵的行和列。

```mira
let m = [[1, 2], [3, 4]];

debug_print("大小:", matrix.size(m));
debug_print("转置:", matrix.transpose(m));
```

用 `matrix.add` 将两个矩阵的对应元素相加，用 `matrix.multiply` 计算矩阵乘积。

```mira
let a = [[1, 2], [3, 4]];
let b = [[5, 6], [7, 8]];

debug_print("矩阵加法:", matrix.add(a, b));
debug_print("矩阵乘法:", matrix.multiply(a, b));
```

`matrix.identity(3)` 创建三阶单位矩阵，`matrix.zeros(2, 3)` 创建两行三列的零矩阵。

```mira
debug_print("3×3 单位矩阵:", matrix.identity(3));
debug_print("2×3 零矩阵:", matrix.zeros(2, 3));
```

## 内置模块：`complex`

[`complex` 模块](../lib/10-complex.md) 用记录 `(实部, 虚部)` 表示复数。虚数单位 `complex.I` 的值为 `(0, 1)`。

```mira
let z = (3, 4);

debug_print("实部:", complex.real(z)); // 3
debug_print("虚部:", complex.imag(z)); // 4
debug_print("模:", complex.abs(z));    // 5
debug_print("共轭:", complex.conj(z)); // (3, -4)
```

用 `complex.from` 将输入转换为复数。其他函数接收复数参数时也按以下规则转换。

- 如果记录同时包含键为 `0` 和 `1` 的字段，就按 `to_number` 的规则分别将两个值转换为实部和虚部，忽略其余字段。
- 对于其他输入，先将整个值转换为数字作为实部，虚部取 `0`。转换失败时会报错。例如，数组 `[3, 4]` 不能转换为复数。

```mira
debug_print(complex.from(3));                        // (3, 0)
debug_print(complex.from(('3', '4', name: '示例'))); // (3, 4)
debug_print(complex.add(1, 2));                      // (3, 0)
debug_print(complex.multiply((1, 2), (3, 4)));       // (-5, 10)
debug_print(complex.multiply(complex.I, complex.I)); // (-1, 0)
```

用 `complex.add`、`complex.multiply` 等函数进行复数运算，`+`、`*` 等运算符的含义保持不变。即使结果的虚部为零，复数运算仍返回记录。`real`、`imag`、`abs` 和 `arg` 等求实数结果的函数返回数字。

`complex` 还提供乘方、开方、指数、对数、三角函数和双曲函数等运算。多值函数返回主值。用 `complex.polar(r, theta)` 从模和辐角构造复数，角度以弧度为单位。

```mira
debug_print(complex.sqrt(-4));        // (0, 2)
debug_print(complex.log(-1));         // (0, PI)
debug_print(complex.polar(2, 0));     // (2, 0)
debug_print(complex.arg(complex.I));  // PI / 2
```

## 小结

- 用 `mod` 定义模块，用 `pub` 标记公开成员。
- 用 `.` 逐层访问公开成员，也可以遍历或解构模块。
- 在模块外部，通过调用模块提供的函数更新可变成员。
- `matrix` 模块用二维数组表示矩阵，`complex` 模块用记录 `(实部, 虚部)` 表示复数。
