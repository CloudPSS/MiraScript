import test from 'ava';
import { CompileError, VmError } from '@mirascript/mirascript';
import { ReplSession } from '@mirascript/mirascript/subtle';

function session() {
    const repl = new ReplSession();
    return {
        repl,
        run: (source: string) => {
            const result = repl.evaluate(source);
            if (result.incomplete) throw new Error(`Unexpected continuation for ${source}`);
            return result.value;
        },
    };
}

test('closures share mutable bindings across inputs and retain shadowed bindings', (t) => {
    const { run } = session();
    run('let a = 1; let mut n = 0; fn read() { [a,n] }');
    run('let inc = fn { n += it; n }');
    t.is(run('n += 2'), 2);
    t.is(run('inc(3)'), 5);
    t.deepEqual(run('read()'), [1, 5]);
    run('let a = 2; let mut n = 100');
    t.is(run('inc(1)'), 6);
    t.deepEqual(run('read()'), [1, 6]);
    t.deepEqual(run('[a,n]'), [2, 100]);
    t.throws(() => run('a = 4'), { message: /ImmutableVariableAssignment/u });
    t.throws(() => run('missing = 4'), { message: /UndefinedVariableAssignment/u });
    t.throws(() => run('let x=1; let x=2'), { message: /DuplicateVariableDeclaration/u });
});

test('destructuring, patterns, const and multiple statements preserve only root bindings', (t) => {
    const { repl, run } = session();
    t.is(run('const @K = 4 // comment'), 4);
    t.is(run('let [mut x, mut y, ..rest] = [1, 2, 3]'), undefined);
    t.is(run('[x, y] = [y, x]'), undefined);
    t.is(run('$'), 4);
    t.deepEqual(run('[x, y, rest]'), [2, 1, [3]]);
    run('let (:名, age: age, ..) = (名: "Mira", age: 12)');
    t.deepEqual(run('[名, age]'), ['Mira', 12]);
    t.true(run('(a: 4) is (a: captured)'));
    t.true(run('captured is @K'));
    t.is(run('let first = 12; let second = 30; first + second'), 42);
    t.is(run('second - first'), 18);
    t.is(run('{ let inner = 6; inner }'), 6);
    t.false(repl.keys().includes('inner'));
    t.is(run('let saved = 9; return 42; let skipped = 4;'), 42);
    t.is(repl.get('saved'), 9);
    t.false(repl.keys().includes('skipped'));
    t.is(run('if true { return nil; } let skipped = 2;'), null);
    t.false(repl.keys().includes('skipped'));
});

test('hoisted functions, recursion and live module members work without replaying prior inputs', (t) => {
    const { repl, run } = session();
    run('let mut n = 0');
    run('let value = once(); fn once() { n += 1; n }');
    run('fn fact(i) { if i <= 1 { 1 } else { i * fact(i - 1) } }');
    t.is(run('fact(5)'), 120);
    t.is(run('n'), 1);
    run('mod m { let hidden = 3; pub let mut count = 0; pub fn add() { count += hidden; n += 1; } }');
    run('m.add()');
    t.deepEqual(run('[value, n, m.count, m.hidden]'), [1, 2, 3, null]);
    for (const name of ['i', 'hidden', 'count', 'add']) t.false(repl.keys().includes(name));
    run('let sin = 123');
    t.is(run('global.sin(0)'), 0);
    t.false(run('"n" in global'));
});

test('only successful echoes change $ and failed declarations never hide previous bindings', (t) => {
    const { repl, run } = session();
    t.is(run('$'), null);
    t.is(run('let n = 9'), 9);
    t.is(run('$'), 9);
    t.is(run('42'), 42);
    t.is(run('// ignored'), undefined);
    t.is(run('1;'), undefined);
    t.true(repl.evaluate('let n =').incomplete);
    t.throws(() => run('let n = ;'), { instanceOf: CompileError });
    t.throws(() => run('let n = missing()'), { instanceOf: VmError });
    t.throws(() => run('let mut n = n'), { message: /Uninitialized/u });
    t.throws(() => run('let n = n; n'), { message: /Uninitialized/u });
    t.is(run('$'), 42);
    t.is(run('n'), 9);
    t.is(run('let $ = 12'), 12);
    t.is(run('7'), 7);
    t.is(run('$'), 7);
    t.is(run('nil'), null);
    t.is(run('$'), null);
    repl.clear();
    t.false(repl.keys().includes('n'));
});

test('wide registers and nested loops can update a captured binding', (t) => {
    const { run } = session();
    run(Array.from({ length: 260 }, (_, i) => `let mut a${i} = ${i};`).join('\n'));
    run('fn update() { for i in [1,2] { a259 += i; } }');
    run('update()');
    t.deepEqual(run('[a0, a259]'), [0, 262]);
});
