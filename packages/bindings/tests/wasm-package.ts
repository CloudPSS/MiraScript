import test from 'ava';
import { execFile } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

test('WASM declarations resolve with only the published dependencies', async (t) => {
    const root = path.resolve(import.meta.dirname, '../../..');
    const directory = await mkdtemp(path.join(tmpdir(), 'mirascript-wasm-'));
    t.teardown(() => rm(directory, { recursive: true, force: true }));
    const packages = path.join(directory, 'node_modules/@mirascript');
    const copyPackage = async (name: string) => {
        const from = path.join(root, 'packages', name);
        const to = path.join(packages, name);
        await mkdir(to, { recursive: true });
        await cp(path.join(from, 'package.json'), path.join(to, 'package.json'));
        await cp(path.join(from, 'dist'), path.join(to, 'dist'), { recursive: true });
        return to;
    };
    const wasm = await copyPackage('wasm');
    await cp(path.join(root, 'packages/wasm/lib'), path.join(wasm, 'lib'), { recursive: true });
    const manifest = JSON.parse(await readFile(path.join(wasm, 'package.json'), 'utf8')) as {
        dependencies?: Record<string, string>;
    };
    if (manifest.dependencies?.['@mirascript/constants']) await copyPackage('constants');
    await writeFile(
        path.join(directory, 'consumer.mts'),
        `import { init, compileSync } from '@mirascript/wasm';
await init();
if (!compileSync('1 + 2', {}).chunk) throw new Error('Expected bytecode');
`,
    );
    const run = promisify(execFile);
    await run(
        process.execPath,
        [
            path.join(root, 'node_modules/typescript/bin/tsc'),
            '--ignoreConfig',
            '--module',
            'NodeNext',
            '--target',
            'esnext',
            '--strict',
            '--skipLibCheck',
            'false',
            'consumer.mts',
        ],
        { cwd: directory },
    );
    await run(process.execPath, ['consumer.mjs'], { cwd: directory });
    t.pass();
});
