# @mirascript/website

`@mirascript/website` 是 MiraScript 官方文档站点，基于 Docusaurus 构建，文档内容来自仓库中的 `docs/`、`blog/` 与 `examples/`。

## 能力概览

- 构建中文文档站点
- 构建前自动抽取示例代码与参考文档
- 集成本地搜索
- 提供在线编辑体验组件

## 本地开发

在线编辑器的 Python 源码页需要两个 wheel。构建脚本会在 `crates/python/dist` 中查找与网站
`package.json` 版本一致的 `mirascript-<版本>-*-pyemscripten_2026_0_wasm32.whl` 和一个
`typing_extensions-*-none-any.whl`。预发布版本按 PEP 440 匹配，例如网站版本 `0.1.93-alpha.2`
对应 wheel 版本 `0.1.93a2`。默认目录缺少匹配文件时，脚本会尝试下载主分支的
`website-wheels` 制品。两种来源都会检查包版本，并在 Pyodide 中试编译脚本和模板。

如需本地构建 wheel，可在 `crates/python` 中执行 `uv run --frozen pyodide build`，并将
`typing_extensions` 的纯 Python wheel 下载到 `crates/python/dist`。也可以把环境变量
`MIRASCRIPT_PYODIDE_WHEELS` 设为包含这两个 wheel 的目录的绝对路径。单独运行
`pnpm --filter @mirascript/website prepare-pyodide <目录>` 时，命令行参数优先于环境变量。
显式指定目录时只使用该目录，缺失或重复的匹配项会导致构建失败。

站点会一并发布当前安装的 Pyodide 运行时。打开「Python 源代码」页签时，浏览器才会从本站加载运行时和这两个 wheel。

```bash
pnpm --filter @mirascript/website start
```

## 构建与预览

```bash
pnpm --filter @mirascript/website build
pnpm --filter @mirascript/website serve
```

`start` 和 `build` 会先执行 `generate`，依次完成以下步骤。

- `extract-code`
- `extract-doc`
- `prepare-pyodide`

## 目录说明

- `docusaurus.config.ts`：站点配置
- `src/`：页面与主题逻辑
- `static/`：静态资源
- `scripts/`：文档与示例抽取脚本
