# MiraScript 示例 · 跟随寻星号探索月球

在这次模拟科考中，月球车「寻星号」从月港基地出发，穿过星尘谷，登上望地岭，最后抵达 12.5 公里外的静海站。你可以按编号一路读下去，也可以挑一个感兴趣的示例单独运行。

## 先试一段

寻星号要传回月面照片。附近有四座中继站，哪些能用？

在[在线编辑器中打开 Extension Calls](https://mira.cloudpss.net/playground/#example=21_extension_calls.mira)，点击「运行」或按 Ctrl+Enter。最近的谷底中继站没有空闲信道，最远的远岫中继站在 500 米通信范围外。剩下两座按距离排列，东岭中继站（250 米）排在北坡中继站（500 米）前面。

把 `<= radius` 改成 `< radius` 再运行一次。北坡中继站正好在边界上，这次结果里就只剩东岭中继站了。

也可以在仓库根目录用 CLI 运行示例。在线编辑器会自动读取同名 JSON，CLI 需要用 `-v` 逐项传入全局变量。第二条命令传入空数组，可以看到还没有巡视记录时的周报。

```sh
pnpm exec mirascript run examples/01_hello_world.mira
pnpm exec mirascript run examples/75_weekly_report.miratpl -v goal_km=20 -v 'runs=[]'
```

## 示例索引

| 示例                                                    | 动手做什么                   | 主要写法                          | 输入                                        |
| ------------------------------------------------------- | ---------------------------- | --------------------------------- | ------------------------------------------- |
| [01 Hello World](01_hello_world.mira)                   | 接收寻星号的着陆消息         | `debug_print`、插值               | —                                           |
| [02 Comments Identifiers](02_comments_identifiers.mira) | 计算星尘谷到望地岭的距离     | 注释、中文标识符、常量            | —                                           |
| [03 Literals](03_literals.mira)                         | 制作月面科考任务卡           | 数字、数组、记录、`nil`           | —                                           |
| [05 Data Types](05_data_types.mira)                     | 区分零车速和缺失的温度读数   | `type`、布尔表达式                | —                                           |
| [06 Variables](06_variables.mira)                       | 逐段扣减到静海站的剩余里程   | 解构、`let mut`、复合赋值         | —                                           |
| [10 String](10_string.mira)                             | 清理地名并生成巡视往返路线   | `split`、`trim`、`join`           | —                                           |
| [11 Interpolation](11_interpolation.mira)               | 报告均速和抵达时间偏差       | 小数格式、块插值                  | —                                           |
| [12 Template](12_template.miratpl)                      | 生成 HTML 月面巡视路线表     | 模板、列表渲染                    | [任务和站点](12_template.json)              |
| [15 Array](15_array.mira)                               | 在两站之间插入月壤采样点     | 切片、展开、负索引                | —                                           |
| [16 Records](16_records.mira)                           | 调整采样位置，保留原计划     | `with`、记录展开                  | —                                           |
| [20 Operators](20_operators.mira)                       | 估算传回照片所需的通信窗口数 | 向上取整、条件表达式              | —                                           |
| [21 Extension Calls](21_extension_calls.mira)           | 按距离列出可用的中继站       | `::filter`、`::sort_by`、`::map`  | [通信半径和中继站](21_extension_calls.json) |
| [25 Control Flow](25_control_flow.mira)                 | 寻找下一处月壤采样点         | `for … else`、`continue`、`break` | —                                           |
| [30 Pattern](30_pattern.mira)                           | 提取巡视起点、途经点和终点   | 数组模式、剩余元素                | —                                           |
| [31 Advanced Patterns](31_advanced_patterns.mira)       | 从遥测事件判断巡视状态       | 记录模式、守卫、`or`              | —                                           |
| [40 Functions](40_functions.mira)                       | 对比两种车速下的分段用时     | 闭包、高阶函数                    | —                                           |
| [41 Fib](41_fib.mira)                                   | 计算月面机器人的跳跃方案数   | 递归、迭代                        | —                                           |
| [45 Modules](45_modules.mira)                           | 封装月球车的里程计           | `mod`、`pub`、私有状态            | —                                           |
| [50 Null Safety](50_null_safety.mira)                   | 补全信标开关和启动延时       | 空安全访问、`??`                  | [信标设置](50_null_safety.json)             |
| [55 Error Handling](55_error_handling.mira)             | 逐行校验遥测日志并计算车速   | `from_json`、提前返回             | —                                           |
| [60 Math](60_math.mira)                                 | 统计穿越星尘谷时的高度变化   | 相邻差值、`max`                   | —                                           |
| [65 Matrix](65_matrix.mira)                             | 将星图逆时针旋转 90°         | 矩阵乘法、转置                    | —                                           |
| [70 Algorithms](70_algorithms.mira)                     | 查找中继卫星下次过境的时刻   | 二分查找、`while`                 | —                                           |
| [75 Weekly Report](75_weekly_report.miratpl)            | 汇总各辆月球车的巡视里程     | 文本模板、`group_by`、`fold`      | [里程目标和巡视记录](75_weekly_report.json) |

## 添加示例

- 脚本命名为 `序号_英文名称.mira`，模板使用 `.miratpl`。在线编辑器按数字序号排序，并将名称中的下划线替换为空格。
- 需要宿主输入时，在同一目录放一个仅替换扩展名的 JSON 文件。例如 `21_extension_calls.mira` 配 `21_extension_calls.json`。顶层必须是对象，每个键就是一个全局变量名。无需注入时省略 JSON。
- 在线编辑器会同时加载源码、模式和输入。修改源码后仍可使用这些变量，切换到「自定义」可保留源码并移除示例输入。
- 原样分享时，链接只记录示例文件名。修改后的草稿还会保存源码和输入版本。打开时使用当前同名 JSON，若输入已更新或旧草稿缺少版本信息，编辑器会提示核对变量名。
