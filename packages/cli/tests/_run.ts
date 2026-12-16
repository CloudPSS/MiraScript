import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { ExecutionContext } from 'ava';

const packageDir = path.dirname(import.meta.dirname);
const cli = path.join(packageDir, 'cli.js');

interface RunResult {
    readonly code: number | null;
    readonly stdout: string;
    readonly stderr: string;
}

interface ReplInput {
    readonly home: string;
    readonly lines: readonly string[];
}

/** 为每个文件测试分配独立目录，断言失败时也会清理。 */
export async function createTestDirectory(t: ExecutionContext): Promise<string> {
    const directory = await mkdtemp(path.join(tmpdir(), 'mirascript-cli-'));
    t.teardown(() => rm(directory, { recursive: true, force: true }));
    return directory;
}

/** 在独立进程中运行 CLI，以覆盖真实参数解析、标准流和退出码。 */
export function run(args: readonly string[], input: string | ReplInput = ''): Promise<RunResult> {
    return new Promise((resolve, reject) => {
        const repl = typeof input === 'string' ? undefined : input;
        const child = spawn(process.execPath, [cli, ...args], {
            cwd: packageDir,
            env: repl ? { ...process.env, HOME: repl.home, USERPROFILE: repl.home } : process.env,
            timeout: repl ? 30000 : undefined,
        });
        let stdout = '';
        let stderr = '';
        let next = 0;
        child.stdout.setEncoding('utf8').on('data', (chunk: string) => {
            stdout += chunk;
            // REPL 异步求值，收到普通或续行提示符后才能发送下一行。
            if (!repl || !/(?:>|\||\.\.\.) $/u.test(stdout)) return;
            const line = repl.lines[next++];
            if (line == null) child.stdin.end('.exit\n');
            else child.stdin.write(line + '\n');
        });
        child.stderr.setEncoding('utf8').on('data', (chunk: string) => (stderr += chunk));
        child.on('error', reject);
        child.on('close', (code) => resolve({ code, stdout, stderr }));
        if (typeof input === 'string') child.stdin.end(input);
    });
}
