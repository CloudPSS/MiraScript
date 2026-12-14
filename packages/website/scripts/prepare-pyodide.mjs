// @ts-check
import { cp, glob, mkdtemp, rename, rm, writeFile } from 'node:fs/promises';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { unzipSync } from 'fflate';
import { loadPyodide } from 'pyodide';

const DEFAULT_WHEEL_DIR = resolve(import.meta.dirname, '../../../crates/python/dist');

const websiteDir = resolve(import.meta.dirname, '..');
const outputDir = resolve(websiteDir, 'pyodide.g.assets');
const wheelDir = resolve(process.argv[2] || DEFAULT_WHEEL_DIR);

/**
 * 查找 Pyodide 可用的 wheel。
 * @param {string} directory
 * @returns {Promise<string[] | null>} 如果没有找到 mirascript wheel，则返回 null
 */
async function findWheels(directory) {
  let hasMirascript = false;
  const wheels = [];
  for await (const wheel of glob('*.whl', { cwd: directory })) {
    if (!wheel.endsWith('-any.whl') && !wheel.endsWith('-pyemscripten_2026_0_wasm32.whl')) {
      continue;
    }
    if (wheel.startsWith('mirascript-')) {
      hasMirascript = true;
    }
    wheels.push(wheel);
  }
  if (!hasMirascript) {
    return null;
  }
  return wheels;
}

/**
 * 只提取 GitHub Actions 制品根目录下的 wheel。
 * @param {string} directory
 */
async function downloadWheels(directory) {
  const artifactsUrl = 'https://nightly.link/CloudPSS/MiraScript/workflows/ci/main/website-wheels.zip';
  const res = await fetch(artifactsUrl);
  if (!res.ok) {
    throw new Error(`Failed to download wheels from ${artifactsUrl}: ${res.status} ${res.statusText}`);
  }
  const files = unzipSync(await res.bytes(), {
    filter: ({ name }) => /^[\w.+!-]+-(?:any|pyemscripten_2026_0_wasm32)\.whl$/.test(name),
  });
  for (const [name, contents] of Object.entries(files)) {
    await writeFile(resolve(directory, name), contents);
  }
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
from mirascript import compile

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

// 输入目录只读。所有制品均在临时目录中验证，通过后才替换生成目录。
const inputPath = relative(outputDir, wheelDir);
if (inputPath !== '..' && !isAbsolute(inputPath) && !inputPath.startsWith('..' + sep)) {
  throw new Error(`Wheel input directory must be outside ${outputDir}`);
}
const stagingDir = await mkdtemp(resolve(websiteDir, 'pyodide.g.staging-'));
try {
  const local = await findWheels(wheelDir);
  if (local) {
    for (const name of local) {
      await cp(resolve(wheelDir, name), resolve(stagingDir, name));
    }
  } else {
    // eslint-disable-next-line no-console
    console.warn(`No wheels found in ${wheelDir}, downloading from GitHub Actions artifacts...`);
    await downloadWheels(stagingDir);
  }
  const wheels = await findWheels(stagingDir);
  if (!wheels) throw new Error('No Pyodide wheels found in GitHub Actions artifacts.');
  await verifyWheels(wheels.map((name) => resolve(stagingDir, name)));
  await rm(outputDir, { recursive: true, force: true });
  await rename(stagingDir, outputDir);
} finally {
  await rm(stagingDir, { recursive: true, force: true });
}
