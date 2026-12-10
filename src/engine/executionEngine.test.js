import ExecutionEngine, { instrument, formatValue } from './executionEngine';
import { presetAlgorithms } from '../data/presetAlgorithms';

const run = (code, opts) => new ExecutionEngine(opts).execute(code);
const last = (steps) => steps[steps.length - 1];
const errors = (steps) => steps.filter((s) => s.type === 'error');
const calls = (steps) => steps.filter((s) => s.type === 'call');

describe('presets', () => {
  test.each(presetAlgorithms.map((p) => [p.id, p]))('%s runs without errors', (_id, preset) => {
    const steps = run(preset.code);
    expect(errors(steps)).toEqual([]);
    expect(last(steps).type).toBe('done');
  });

  test('fibonacci(5) makes 15 calls and returns 5', () => {
    const steps = run(presetAlgorithms.find((p) => p.id === 'fibonacci').code);
    expect(calls(steps)).toHaveLength(15);
    expect(last(steps).recursionTree.result).toBe('5');
    expect(last(steps).output).toEqual(['5']);
  });

  test('after a call returns, the highlight goes back to the caller line', () => {
    const steps = run(presetAlgorithms.find((p) => p.id === 'fibonacci').code);
    const returns = steps.filter((s) => s.type === 'return');
    // Inside fibonacci the caller is always line 5 (return fibonacci(n - 1) + ...);
    // the last return goes back to the top-level call on line 8.
    returns.slice(0, -1).forEach((s) => expect(s.lineNumber).toBe(5));
    expect(returns[returns.length - 1].lineNumber).toBe(8);
    // Line 3 (return n) is only ever highlighted when n <= 1.
    steps.filter((s) => s.type === 'line' && s.lineNumber === 3).forEach((s) => expect(Number(s.variables.n.value)).toBeLessThanOrEqual(1));
  });

  test('factorial(5) builds a 5-deep stack and returns 120', () => {
    const steps = run(presetAlgorithms.find((p) => p.id === 'factorial').code);
    expect(Math.max(...steps.map((s) => s.callStack.length))).toBe(5);
    expect(last(steps).output).toEqual(['120']);
  });

  test('bubble sort sorts the array', () => {
    const steps = run(presetAlgorithms.find((p) => p.id === 'bubbleSort').code);
    expect(last(steps).output).toEqual(['[11, 12, 22, 25, 34, 64, 90]']);
  });

  test('tower of hanoi prints 7 moves', () => {
    const steps = run(presetAlgorithms.find((p) => p.id === 'towerOfHanoi').code);
    expect(last(steps).output).toHaveLength(7);
  });
});

describe('language features', () => {
  test('if / else on separate lines (crashed the old engine)', () => {
    const steps = run(`function f(n) {
  if (n <= 1) {
    return 1;
  } else {
    return n * f(n - 1);
  }
}
console.log(f(4));`);
    expect(errors(steps)).toEqual([]);
    expect(last(steps).output).toEqual(['24']);
  });

  test('brace-less if, arrow functions and object literals', () => {
    const steps = run(`const double = (x) => x * 2;
const make = (k) => ({ key: k });
let total = 0;
for (let i = 0; i < 3; i++) if (i % 2 === 0) total += double(i);
console.log(total, make("a"));`);
    expect(errors(steps)).toEqual([]);
    expect(last(steps).output).toEqual(['4 {key: "a"}']);
    expect(calls(steps).map((s) => s.description)).toContain('Call make(k = "a")');
  });

  test('variables panel tracks updates', () => {
    const steps = run(`let a = 1;
a = a + 5;
const arr = [];
arr.push(a);`);
    expect(last(steps).variables.a.value).toBe('6');
    expect(last(steps).variables.arr.value).toBe('[6]');
  });

  test('call stack is empty again after the function returns', () => {
    const steps = run(`function g() { return 1; }
g();`);
    expect(last(steps).callStack).toEqual([]);
  });

  test('syntax errors are reported with a line number', () => {
    const steps = run(`let x = 1;\nlet = ;`);
    expect(steps).toHaveLength(1);
    expect(steps[0].type).toBe('error');
    expect(steps[0].lineNumber).toBe(2);
  });

  test('runtime errors point at the failing line', () => {
    const steps = run(`let a = 1;\nnull.foo;`);
    expect(last(steps).type).toBe('error');
    expect(last(steps).lineNumber).toBe(2);
  });

  test('infinite loops stop at the step limit', () => {
    const steps = run(`while (true) {}\n`, { maxSteps: 200 });
    expect(last(steps).description).toMatch(/Stopped after 200 steps/);
  });

  test('instrumentation keeps the original program valid', () => {
    expect(() => new Function(instrument('let x = 1\nlet y = 2\nconsole.log(x + y)'))).not.toThrow();
  });
});

test('formatValue', () => {
  expect(formatValue([1, 'a', { b: null }])).toBe('[1, "a", {b: null}]');
  expect(formatValue(undefined)).toBe('undefined');
});

test('console.warn and console.info are captured instead of crashing', () => {
  const steps = new ExecutionEngine().execute("console.warn('low'); console.info('fyi'); console.log('ok');");
  expect(steps.some((s) => s.type === 'error')).toBe(false);
  expect(steps[steps.length - 1].output).toEqual(['Warning: low', 'fyi', 'ok']);
});
