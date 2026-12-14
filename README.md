# Code Execution Visualizer

Step through JavaScript one statement at a time and watch the call stack, recursion tree, variables and memory change as it runs. Built with React to make recursion and sorting algorithms easier to understand.

**Live demo:** https://code-execution-visualizer-react-js.vercel.app

![Code Execution Visualizer stepping through recursive Fibonacci](docs/screenshot.png)

## Features

- **Editor + presets**: write your own JavaScript, or load Fibonacci, factorial, binary search, merge sort, Tower of Hanoi or bubble sort.
- **Step-by-step playback**: play, pause, step forward or back, change speed. The current line is highlighted.
- **Call stack**: frames are pushed on every call and popped on return, with the arguments of each call.
- **Recursion tree**: every call becomes a node, and its return value shows up when it resolves.
- **Variables and memory**: values in the current scope, with stack frames and arrays/objects shown separately.
- **Execution profile**: statements executed and call-stack depth at each step, measured from the actual run.
- **Console output**: `console.log`, `console.warn`, `console.info` and `console.error` are captured; errors that stop the run are shown here with their line.
- **Errors**: syntax and runtime errors are shown with the line that caused them. Infinite loops stop at a step limit instead of freezing the tab.

## Design

The interface uses an editorial look: warm cream and brown colours, large serif section headings (Cormorant Garamond), Manrope for interface text and JetBrains Mono for code. The code editor and console are dark so code stands out. The recursion tree marks the call that is running now, the calls waiting for a result, and the calls that have returned. You can click anywhere on the progress track to jump to that step. Fonts are bundled with the app, and animations are skipped if your system asks for reduced motion.

## How the engine works

`src/engine/executionEngine.js` does not simulate anything. It runs your code and records what happens:

1. **Parse.** The code is parsed into an abstract syntax tree with [acorn](https://github.com/acornjs/acorn), so the engine knows exactly where each statement, function and `return` is.
2. **Instrument.** Small tracing calls are inserted into the source at those positions:

   | Inserted call | Where | Records |
   |---|---|---|
   | `__line(n)` | before every statement | current line, statement count |
   | `__enter(name, args)` | first thing in every function body | new stack frame and tree node |
   | `__ret(id, value)` | wraps every `return` value | the function's result |
   | `__exit(id)` | in a `finally` block at the end of every function | pops the frame (also when an error is thrown) |
   | `__var(name, value)` | after declarations, assignments, `i++`, `arr.push(...)` | variable values |
   | `__loop()` | start of every loop body | stops infinite loops |

   Brace-less bodies like `if (n <= 1) return n;` are wrapped in `{ }` first, and arrow functions with an expression body (`x => x * 2`) are turned into block bodies.
3. **Run.** The instrumented code runs with `new Function()`. Each tracing call saves a snapshot (stack, tree, variables, memory, output) as one step, and the UI plays those steps back.

Limitations: it runs synchronous JavaScript in the browser tab, so `await`/timers are not visualised step by step. The code also runs with normal page permissions, which is fine for a local learning tool but would need a sandboxed iframe or worker before running other people's code.

## Tech stack

React 19 · Zustand (state) · acorn (parser) · Recharts (chart) · Framer Motion (animation) · Fontsource (self-hosted fonts) · Jest + React Testing Library (tests)

## Getting started

```bash
git clone https://github.com/poornimajoshi24/Code-Execution-Visualizer-react.js.git
cd Code-Execution-Visualizer-react.js
npm install
npm start        # http://localhost:3000
npm test         # engine + UI tests
npm run build    # production build
```

## Project structure

```
src/
├── engine/executionEngine.js        # parse → instrument → run → record steps
├── engine/executionEngine.test.js   # tests for every preset and edge case
├── store/useVisualizerStore.js      # Zustand store: steps, current step, playback
├── hooks/useExecutionPlayer.js      # play / pause / restart logic
├── components/
│   ├── Editor/        # code editor + highlighted read-only view during playback
│   ├── Controls/      # execute, step, play, speed
│   ├── Visualizers/   # call stack, recursion tree, memory, execution profile
│   └── Layout/
└── data/presetAlgorithms.js
```

## Tests

`npm test` runs 20 tests. They cover every preset (for example, Fibonacci(5) makes exactly 15 calls and factorial(5) reaches stack depth 5), plus if/else chains, arrow functions, syntax and runtime errors, infinite loops, and a UI test that picks a preset, executes it and checks the result on screen. CI runs them on every push.
