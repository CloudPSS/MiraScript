// @ts-check
import { existsSync } from 'node:fs';
import { cp, glob, mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { unzipSync } from 'fflate';
import { loadPyodide } from 'pyodide';
import runtime from 'pyodide/package.json' with { type: 'json' };
import website from '../package.json' with { type: 'json' };

const DEFAULT_WHEEL_DIR = resolve(import.meta.dirname, '../../../crates/python/dist');
const PLATFORM = 'pyemscripten_2026_0_wasm32';
// maturin 在 wheel 文件名和元数据中使用 PEP 440 版本号，例如 0.1.93-alpha.2 对应 0.1.93a2。
const pythonVersion = website.version
  .replace(/-alpha\.(\d+)$/, 'a$1')
  .replace(/-beta\.(\d+)$/, 'b$1')
  .replace(/-rc\.(\d+)$/, 'rc$1');

const websiteDir = resolve(import.meta.dirname, '..');
const outputDir = resolve(websiteDir, 'pyodide.g.assets');
const override = process.argv[2] || process.env['MIRASCRIPT_PYODIDE_WHEELS'];
const wheelDir = resolve(override || DEFAULT_WHEEL_DIR);

/**
 * 只选取一个同版本的编译器和一个纯 Python 依赖，避免将其它平台或旧版包传给浏览器。
 * @param {string[]} names
 * @param {string} source
 * @param {boolean} [allowMissing] 默认目录缺少文件时允许改用 CI 制品。
 * @returns {string[]} 需要的 wheel 文件名。默认目录缺少文件时返回空数组。
 */
function selectWheels(names, source, allowMissing = false) {
  const compiler = names.filter(
    (name) => name.startsWith(`mirascript-${pythonVersion}-`) && name.endsWith(`-${PLATFORM}.whl`),
  );
  const typing = names.filter((name) => name.startsWith('typing_extensions-') && name.endsWith('-none-any.whl'));
  if (compiler.length === 1 && typing.length === 1) return [...compiler, ...typing];
  if (allowMissing && compiler.length <= 1 && typing.length <= 1) return [];
  throw new Error(
    `Expected one mirascript-${pythonVersion}-*-${PLATFORM}.whl and one typing_extensions-*-none-any.whl in ${source}. ` +
      `Found: ${names.join(', ') || 'none'}. Set MIRASCRIPT_PYODIDE_WHEELS to a directory containing both wheels.`,
  );
}

/**
 * 将本地目录或下载制品中的指定 wheel 放入临时目录。
 * @param {string} directory
 * @returns {Promise<string[]>} 已准备好的 wheel 文件名。
 */
async function stageWheels(directory) {
  const names = [];
  for await (const name of glob('*.whl', { cwd: wheelDir })) names.push(name);
  const local = selectWheels(names, wheelDir, !override);
  if (local.length) {
    for (const name of local) {
      await cp(resolve(wheelDir, name), resolve(directory, name));
    }
    return local;
  }

  // eslint-disable-next-line no-console
  console.warn(`No matching wheels for ${pythonVersion} in ${wheelDir}, downloading from GitHub Actions artifacts...`);
  const artifactsUrl = 'https://nightly.link/CloudPSS/MiraScript/workflows/ci/main/website-wheels.zip';
  const res = await fetch(artifactsUrl);
  if (!res.ok) {
    throw new Error(`Failed to download wheels from ${artifactsUrl}: ${res.status} ${res.statusText}`);
  }
  const files = unzipSync(await res.bytes(), {
    filter: ({ name }) => /^[\w.+!-]+\.whl$/.test(name),
  });
  const downloaded = selectWheels(Object.keys(files), artifactsUrl);
  for (const name of downloaded) {
    await writeFile(resolve(directory, name), files[name]);
  }
  return downloaded;
}

/**
 * 在 Pyodide 中试编译脚本和模板。
 * @param {string[]} wheels
 */
async function verifyWheels(wheels) {
  const pyodide = await loadPyodide();
  await pyodide.loadPackage(wheels.map((wheel) => wheel.replaceAll(sep, '/')));
  const output = pyodide.runPython(String.raw /* python */ `
import ast
from importlib.metadata import version
from mirascript import compile

if version("mirascript") != "${pythonVersion}":
    raise RuntimeError(f"Expected mirascript ${pythonVersion}, got {version('mirascript')}")

outputs = []
for source, mode in [('return 1 + 2;', 'script'), ('Hello ${1 + 2}', 'template')]:
    script, diagnostics = compile(source, input_mode=mode, filename=f'smoke.{mode}')
    if script is None:
        raise RuntimeError(f'Compilation failed: {diagnostics}')
    outputs.append(ast.unparse(script.ast))
'\n'.join(outputs)
`);

  if (typeof output !== 'string' || !output.includes('def script')) {
    throw new Error('Pyodide smoke test did not produce Python source.');
  }
}

/**
 * 将运行时资源放在同一目录，让加载器按原始文件名解析依赖。
 * @param {string} directory
 */
async function stageRuntime(directory) {
  const destination = resolve(directory, 'static', 'pyodide', runtime.version);
  await mkdir(destination, { recursive: true });
  for (const name of ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']) {
    await cp(fileURLToPath(import.meta.resolve(`pyodide/${name}`)), resolve(destination, name));
  }
}

/**
 * Windows 上，新写入的运行时文件可能短暂被占用。
 * @param {string} from
 * @param {string} to
 */
async function moveAssets(from, to) {
  for (let attempt = 0; ; attempt++) {
    try {
      await rename(from, to);
      return;
    } catch (error) {
      const code = error instanceof Error && 'code' in error && error.code;
      if (process.platform !== 'win32' || attempt >= 3 || (code !== 'EPERM' && code !== 'EBUSY')) throw error;
      await delay(100 * (attempt + 1));
    }
  }
}

// 输入目录只读。所有制品均在临时目录中验证，通过后才替换生成目录。
const inputPath = relative(outputDir, wheelDir);
if (inputPath !== '..' && !isAbsolute(inputPath) && !inputPath.startsWith('..' + sep)) {
  throw new Error(`Wheel input directory must be outside ${outputDir}`);
}
const stagingDir = await mkdtemp(resolve(websiteDir, 'pyodide.g.staging-'));
try {
  const wheels = await stageWheels(stagingDir);
  await verifyWheels(wheels.map((name) => resolve(stagingDir, name)));
  await stageRuntime(stagingDir);
  // eslint-disable-next-line no-console
  console.log(`Verified Pyodide wheels: ${wheels.join(', ')}`);
  // 仅在新目录就位后清理旧产物，替换失败时恢复上一次可用的版本。
  const previous = existsSync(outputDir) ? stagingDir + '.previous' : null;
  if (previous) await moveAssets(outputDir, previous);
  try {
    await moveAssets(stagingDir, outputDir);
  } catch (error) {
    if (previous) await moveAssets(previous, outputDir);
    throw error;
  }
  if (previous) await rm(previous, { recursive: true, maxRetries: 3 });
} finally {
  await rm(stagingDir, { recursive: true, force: true, maxRetries: 3 });
}
