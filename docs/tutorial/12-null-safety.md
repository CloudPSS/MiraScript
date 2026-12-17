# 空安全与错误处理

读取不完整的数据时，可以用 `nil` 表示缺失的值。根据数据是否必填，选择提供默认值、单独处理空值或抛出异常。

## 空值 `nil`

数组索引越界或记录缺少指定字段时，访问结果都是 `nil`。下面的 `find_even` 找不到偶数时，循环正常结束，函数返回 `nil`。

```mira
let arr = [1, 2, 3];
debug_print(arr[10]);       // nil，索引越界

let record = (name: "小明");
debug_print(record.age);    // nil，字段不存在

fn find_even(arr) {
  for n in arr {
    if n % 2 == 0 { return n; }
  }
}
debug_print(find_even([1, 3, 5])); // nil，没找到偶数
```

## 空安全访问

MiraScript 的字段访问默认是**空安全**的。对 `nil` 继续访问字段，结果仍为 `nil`。

```mira
let user = (name: "小明", profile: (age: 20));
let empty = nil;

debug_print(user.name);             // "小明"
debug_print(user.profile.age);      // 20
debug_print(empty.name);            // nil，不会报错
debug_print(empty.profile.age);     // nil，连续访问也安全
debug_print(user.address.street);   // nil，中间字段不存在
```

例如，`user` 中没有 `address` 字段，所以 `user.address` 的值为 `nil`。继续读取 `street` 时，无须先检查 `address` 是否存在。

## 空值合并运算符 `??`

用 `??` 为缺失的值提供默认值。只有左侧的值为 `nil` 时，才会计算并返回右侧的值。左侧为 `0`、`false` 或空字符串时，保留原值。

```mira
let config = (host: "localhost");

let host = config.host ?? "0.0.0.0";
let port = config.port ?? 8080;
let timeout = config.timeout ?? 30;

debug_print("host:", host);       // "localhost"（使用实际值）
debug_print("port:", port);       // 8080（使用默认值）
debug_print("timeout:", timeout); // 30（使用默认值）
```

### 依次尝试多个默认值

连续使用 `??` 时，表达式返回从左到右第一个非空值。下面的两个用户名都为 `nil`，所以最终使用 `"anonymous"`。

```mira
// 依次尝试多个来源
let user_name = nil;
let env_name = nil;
let name = user_name ?? env_name ?? "anonymous";
debug_print("用户名:", name);
```

## 非空断言 `!`

在表达式后加上 `!`，断言它的值不为 `nil`。非空断言保留原值，遇到 `nil` 时抛出异常。

```mira
let value = 42;
debug_print(value!);  // 42

// let empty = nil;
// debug_print(empty!);  // 非空断言失败，抛出异常
```

:::warning
只有在缺少该值就无法继续执行时，才使用 `!`。如果允许使用默认值，可以用 `??`。
:::

## 带默认值的类型转换

`to_number` 等内置函数接受第二个参数，指定转换失败时的返回值。例如，`"abc"` 无法转换为数字，`to_number("abc", 0)` 返回 `0`。

```mira
// 正常转换
debug_print(to_number("42"));            // 42

// 转换失败时使用默认值
debug_print(to_number("abc", 0));        // 0
debug_print(to_number(nil, -1));         // -1
debug_print(to_number("not a number", 0)); // 0
```

## 使用模式匹配处理错误

如果需要对空值和有效值执行不同的操作，可以用 `match` 分别处理。

### 安全除法

下面的 `safe_divide` 在除数为零时返回 `nil`。用 `case nil` 处理这种情况，其余结果保留两位小数。

```mira
fn safe_divide(a, b) {
  if b == 0 { nil } else { a / b }
}

let result = safe_divide(10, 3);
match result {
  case nil { debug_print("除法失败") }
  case r { debug_print("结果: $(r:.2)") }
};

// 只需提供默认值时，可以用 ??
let display = safe_divide(10, 0) ?? "无法计算";
debug_print(display);
```

### 按类型处理输入

用 `type(input)` 获取类型名称，再用 `match` 选择处理方式。最后一个分支把未列出的类型名称绑定到 `t`，用于输出提示。

```mira
fn process(input) {
  match type(input) {
    case "number" { "数字 $input 的平方是 $(input^2)" }
    case "string" { "字符串 '$input' 的长度是 ${ len(input::chars()) }" }
    case "array" { "数组有 ${ len(input) } 个元素" }
    case "nil" { "空值" }
    case t { "不支持的类型: $t" }
  }
}

debug_print(process(5));
debug_print(process("hello"));
debug_print(process([1, 2, 3]));
debug_print(process(nil));
```

## 使用 `is` 检查 `nil`

用 `value is nil` 判断值是否为空，用 `value is not nil` 判断值是否非空。两者都返回布尔值。

```mira
let value = nil;

if value is nil {
  debug_print("值为空");
}

if value is not nil {
  debug_print("值不为空:", value);
} else {
  debug_print("值为空，使用默认值");
}
```

## 实际应用

### 补全用户信息

用 `??` 补全缺失的字段，用 `to_number` 转换年龄。示例中的年龄从字符串 `"20"` 转为数字 `20`，缺失的邮箱和角色则使用默认值。

```mira
// 从可能不完整的数据中安全地提取信息
fn create_user(input) {
  (
    name: input.name ?? "匿名用户",
    age: to_number(input.age, 0),
    email: input.email ?? "未设置",
    role: input.role ?? "普通用户",
  )
}

let partial_data = (name: "小明", age: "20");
let user = create_user(partial_data);
debug_print("用户:", user);
```

### 读取嵌套字段

遍历用户列表时，可以连续访问 `user.contact.email`。当 `contact` 为 `nil` 或缺少 `email` 字段时，`??` 提供默认值 `"无邮箱"`。

```mira
// 处理深层嵌套数据
let response = (
  data: (
    users: [
      (name: "Alice", contact: (email: "alice@example.com")),
      (name: "Bob", contact: nil),
    ]
  )
);

// 安全地获取每个用户的邮箱
for user in response.data.users {
  let email = user.contact.email ?? "无邮箱";
  debug_print("$(user.name): $email");
}
```

## 小结

- 访问缺失的字段或对 `nil` 继续访问字段，结果都是 `nil`。
- 空值合并运算符 `??` 在左侧为 `nil` 时提供默认值。
- 非空断言 `!` 在值为 `nil` 时抛出异常。
- `to_number` 的第二个参数指定转换失败时的返回值。
- 用 `is` 检查空值，用 `match` 分别处理不同情况。
