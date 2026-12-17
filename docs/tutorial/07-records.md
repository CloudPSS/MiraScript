# 记录

记录 `record` 用一组键值对表示数据。每个键值对称为一个字段，键是字符串，值可以是任意类型。记录和数组一样，创建后就不能修改。

## 创建记录

用圆括号 `()` 括起字段，字段之间用逗号分隔。下面的 `person` 有 `name`、`age` 和 `city` 三个字段。

```mira
let person = (name: "小明", age: 20, city: "北京");
debug_print(person);
```

### 命名字段与未命名字段

字段可以显式指定键名，也可以省略键名。未命名字段以所在位置的序数为键，从 `0` 开始计数。

```mira
let named = (x: 10, y: 20);           // 命名键
let unnamed = ("hello", 42, true);    // 未命名键，等价于 (0: "hello", 1: 42, 2: true)
let empty = ();                       // 空记录

debug_print("命名:", named);
debug_print("未命名:", unnamed);
debug_print("空记录:", empty);
```

:::info[单元素记录]

记录只含一个字段且该字段未命名时，要在值后加上逗号。`(42)` 是分组表达式，`(42,)` 是记录。

```mira
let group = (42);
let record = (42,);
debug_print(type(group));   // "number"
debug_print(type(record));  // "record"
```

:::

### 用变量名作为键名

键名与变量名相同时，`name: name` 可以简写为 `:name`。

```mira
let name = "小红";
let age = 19;
let student = (:name, :age);  // 等价于 (name: name, age: age)
debug_print(student);
```

### JSON 语法

用 JSON 对象语法创建记录时，键名必须加引号。

```mira
let data = { "name": "小华", "score": 95 };
debug_print(data);
debug_print(data.name);
```

## 访问字段

用 `.` 或 `[]` 读取字段。如果键名由表达式计算得出，就把表达式放在 `[]` 中。读取不存在的字段会得到 `nil`。

```mira
let person = (name: "小明", age: 20, city: "北京");

// 点号访问
debug_print("姓名:", person.name);
debug_print("年龄:", person.age);

// 方括号访问（支持动态键名）
debug_print("城市:", person["city"]);

// 记录中没有 phone 字段
debug_print("电话:", person.phone);  // nil
```

用序数读取未命名字段。`point.0` 读取第一个字段，`point[1]` 读取第二个字段。

```mira
let point = (3, 4);
debug_print("x:", point.0);
debug_print("y:", point[1]);
```

## 展开与更新

用 `..` 把已有记录的字段展开到新记录中。如果键名重复，后面的值会覆盖前面的值，原记录保持不变。

```mira
let base = (name: "小明", age: 20, city: "北京");

// 添加新字段
let with_email = (..base, email: "xiaoming@example.com");
debug_print("添加字段:", with_email);

// 更新字段（后面的覆盖前面的）
let older = (..base, age: 21);
debug_print("原记录:", base);     // age 仍为 20
debug_print("更新后:", older);    // age 为 21
```

## 省略值为 `nil` 的字段

创建记录时，`key?: value` 只在 `value` 不为 `nil` 时添加字段。下面的 `phone` 为 `nil`，因此 `contact` 只有 `name` 和 `email` 两个字段。

```mira
let name = "小明";
let phone = nil;
let email = "test@example.com";

let contact = (name?: name, phone?: phone, email?: email);
debug_print(contact); // phone 字段不会出现
```

## 检查键是否存在

`in` 检查记录中是否存在指定的键。即使字段值为 `nil`，只要键存在，结果就是 `true`。这可以区分字段缺失和字段值为 `nil` 两种情况。

```mira
let config = (host: "localhost", port: 8080);
debug_print("有 host:", "host" in config);       // true
debug_print("有 timeout:", "timeout" in config); // false
```

## 遍历记录

遍历记录时，可以根据需要选择键、值或键值对。

- [`keys()`](../lib/00-global.md#fn-keysdata) 返回所有键组成的数组。
- [`values()`](../lib/00-global.md#fn-valuesdata) 返回所有值组成的数组。
- [`entries()`](../lib/00-global.md#fn-entriesdata) 返回键值对组成的数组，每一项都是形如 `(key, value)` 的记录。

```mira
let person = (name: "小明", age: 20, city: "北京");

debug_print("所有键:", keys(person));
debug_print("所有值:", values(person));
debug_print("键值对:", entries(person));
```

## 嵌套记录

字段值也可以是记录。用连续的 `.` 逐层读取字段，例如 `student.scores.math` 读取数学成绩。中间某一层缺少字段时，继续访问仍然得到 `nil`。

```mira
let student = (
  name: "小明",
  scores: (math: 92, physics: 88, english: 76),
  address: (city: "北京", district: "海淀区"),
);

debug_print("数学成绩:", student.scores.math);
debug_print("所在区:", student.address.district);

// 安全地访问深层数据
debug_print("不存在的属性:", student.contact.phone); // nil，不会报错
```

## 实际应用

用未命名字段保存向量的两个分量，用命名字段保存商品名称、单价和库存。把多条商品记录放进数组，就能逐项计算库存总值。

```mira
// 二维向量运算
let v1 = (3, 4);
let v2 = (1, 2);

// 向量加法
let v_add = (v1.0 + v2.0, v1.1 + v2.1);
debug_print("$v1 + $v2 =", v_add);

// 向量模
let magnitude = sqrt(v1.0^2 + v1.1^2);
debug_print("|$v1| =", magnitude);

// 使用记录模拟简单的数据表
let products = [
  (name: "笔记本", price: 5800, stock: 15),
  (name: "鼠标", price: 129, stock: 50),
  (name: "键盘", price: 299, stock: 30),
];

// 计算总库存价值
let mut total = 0;
for p in products {
  total += p.price * p.stock;
}
debug_print("总库存价值: $total 元");
```

## 小结

- 用 `(key: value)` 创建记录，也可以使用 JSON 对象语法。
- `:name` 是 `name: name` 的简写。`key?: value` 会省略值为 `nil` 的字段。
- 用 `.key` 或 `["key"]` 读取字段，用 `in` 判断键是否存在。
- 用 `..` 展开记录，再添加或覆盖字段，原记录保持不变。
- `keys()`、`values()` 和 `entries()` 分别返回键、值和键值对组成的数组。
