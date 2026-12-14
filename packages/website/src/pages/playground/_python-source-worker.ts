/// <reference lib="webworker" />
import type pyodide from 'pyodide';
import type { PyProxy } from 'pyodide/ffi';
import type { PythonSourceRequest, PythonSourceResponse } from './_python-source-protocol.js';
import runtime from 'pyodide/package.json';

/** Python 字典代理。 */
type PythonNamespace = PyProxy & {
    /** 设置字典项。 */
    set(key: string, value: string): void;
};

/** 加载 Pyodide loader */
async function loadPyodideLoader(): Promise<(typeof pyodide)['loadPyodide']> {
    const publicPath = new URL(__webpack_public_path__, globalThis.location.href);

    // 在 worker 中禁用 importScripts，防止 Pyodide loader 使用 importScripts 判断环境为 classic worker
    const backup = globalThis.importScripts;
    globalThis.importScripts = () => {
        throw new Error('importScripts is disabled in this worker');
    };
    try {
        const loaderUrl = new URL(`pyodide/${runtime.version}/pyodide.mjs`, publicPath).href;
        const loader = (await import(/* webpackIgnore: true */ loaderUrl)) as typeof pyodide;
        return loader.loadPyodide;
    } finally {
        globalThis.importScripts = backup;
    }
}

/** 直接让 Pyodide 从本站加载构建时验证过的 wheel。 */
async function loadPyodide(): Promise<pyodide.PyodideInterface> {
    const files = import.meta.webpackContext('../../../pyodide.g.assets/', {
        regExp: /\.whl$/,
        mode: 'sync',
        recursive: false,
    });
    const wheels = files.keys().map((key) => new URL(files(key) as string, globalThis.location.href).href);
    const loader = await loadPyodideLoader();
    const pyodide = await loader();
    await pyodide.loadPackage(wheels);
    // 部分 wheel 下载失败时 loadPackage 仍可能成功返回。确认编译器可用后再缓存实例。
    pyodide.runPython('import ast, mirascript');
    return pyodide;
}

let pyodidePromise: Promise<pyodide.PyodideInterface> | undefined;
/** 加载 Pyodide 与 MiraScript wheel。 */
async function initialize(): Promise<pyodide.PyodideInterface> {
    pyodidePromise ??= loadPyodide();
    try {
        return await pyodidePromise;
    } catch (error) {
        pyodidePromise = undefined;
        throw error;
    }
}

/** 生成 Python 源代码，但不调用编译得到的 script。 */
async function generate(request: PythonSourceRequest): Promise<string> {
    const pyodide = await initialize();
    const namespace = pyodide.runPython('dict()') as unknown as PythonNamespace;
    try {
        namespace.set('source', request.source);
        namespace.set('input_mode', request.mode.toLowerCase());
        namespace.set('filename', request.fileName);
        const result = pyodide.runPython(
            String.raw`
script, diagnostics = mirascript.compile(source, input_mode=input_mode, filename=filename)
if script is None:
    raise RuntimeError("Compilation failed:\n" + "\n".join(map(str, diagnostics)))
if script.ast is None:
    raise RuntimeError("Compiled script does not contain a Python AST")
ast.unparse(script.ast)
`,
            { locals: namespace },
        ) as unknown;
        if (typeof result !== 'string') throw new TypeError('Python source generator returned a non-string value.');
        return result;
    } finally {
        namespace.destroy();
    }
}

const workerGlobal = globalThis as unknown as {
    /** 监听 worker 消息。 */
    addEventListener(type: 'message', listener: (event: MessageEvent<PythonSourceRequest>) => void): void;
    /** 发送 worker 消息。 */
    postMessage(message: PythonSourceResponse): void;
};

workerGlobal.addEventListener('message', (event) => {
    const request = event.data;
    void generate(request).then(
        (source) => workerGlobal.postMessage({ id: request.id, source }),
        (error: unknown) =>
            workerGlobal.postMessage({ id: request.id, error: error instanceof Error ? error.message : String(error) }),
    );
});
