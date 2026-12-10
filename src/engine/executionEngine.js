import { parse } from 'acorn';

/**
 * ExecutionEngine
 *
 * Runs a snippet of JavaScript and records a list of "steps" the UI can play back.
 *
 * How it works:
 *   1. Parse the code into an AST with acorn (so we know exactly where every
 *      statement, function and return is, instead of guessing from lines).
 *   2. Insert small tracing calls into the source text at those positions:
 *        __line(n)        before every statement      -> highlights the line
 *        __enter(...)     at the start of a function  -> pushes a stack frame
 *        __ret(id, value) around every return value   -> records the result
 *        __exit(id)       in a finally block          -> pops the stack frame
 *        __var(name, v)   after declarations/updates  -> updates the variables panel
 *   3. Run the instrumented code with new Function() and snapshot the state
 *      (call stack, recursion tree, memory, variables, output) at every step.
 */

export const MAX_STEPS = 3000;

class StepLimitError extends Error {}

const MUTATING_METHODS = new Set([
  'push', 'pop', 'shift', 'unshift', 'splice', 'sort', 'reverse', 'fill',
  'set', 'add', 'delete', 'clear',
]);

// ---------- value formatting ----------

export function formatValue(value, depth = 0) {
  if (value === undefined) return 'undefined';
  if (value === null) return 'null';
  if (typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') {
    return String(value);
  }
  if (typeof value === 'function') return `ƒ ${value.name || 'anonymous'}()`;
  if (depth > 2) return Array.isArray(value) ? '[…]' : '{…}';
  if (Array.isArray(value)) {
    const items = value.slice(0, 20).map((v) => formatValue(v, depth + 1));
    if (value.length > 20) items.push(`…${value.length - 20} more`);
    return `[${items.join(', ')}]`;
  }
  if (value instanceof Map) return `Map(${value.size})`;
  if (value instanceof Set) return `Set(${value.size})`;
  if (typeof value === 'object') {
    const keys = Object.keys(value);
    const items = keys.slice(0, 10).map((k) => `${k}: ${formatValue(value[k], depth + 1)}`);
    if (keys.length > 10) items.push('…');
    return `{${items.join(', ')}}`;
  }
  return String(value);
}

function valueType(value) {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  return typeof value;
}

// Rough size estimate, only used for the memory panel.
function estimateSize(value) {
  if (typeof value === 'number') return 8;
  if (typeof value === 'boolean') return 4;
  if (typeof value === 'string') return value.length * 2;
  if (Array.isArray(value)) return 16 + value.length * 8;
  if (value && typeof value === 'object') return 16 + Object.keys(value).length * 16;
  return 8;
}

// ---------- AST helpers ----------

function patternNames(node, out = []) {
  if (!node) return out;
  switch (node.type) {
    case 'Identifier': out.push(node.name); break;
    case 'ObjectPattern':
      node.properties.forEach((p) => patternNames(p.type === 'RestElement' ? p.argument : p.value, out));
      break;
    case 'ArrayPattern': node.elements.forEach((e) => patternNames(e, out)); break;
    case 'RestElement': patternNames(node.argument, out); break;
    case 'AssignmentPattern': patternNames(node.left, out); break;
    default: break;
  }
  return out;
}

function rootIdentifier(node) {
  let current = node;
  while (current && current.type === 'MemberExpression') current = current.object;
  return current && current.type === 'Identifier' ? current.name : null;
}

// Names whose value changed in an expression statement like `x = 1`, `i++`, `arr[i] = v`, `arr.push(v)`.
function updatedNames(expr, out = []) {
  if (!expr) return out;
  if (expr.type === 'SequenceExpression') {
    expr.expressions.forEach((e) => updatedNames(e, out));
  } else if (expr.type === 'AssignmentExpression') {
    if (expr.left.type === 'Identifier' || expr.left.type === 'MemberExpression') {
      const name = rootIdentifier(expr.left);
      if (name) out.push(name);
    } else {
      patternNames(expr.left, out);
    }
  } else if (expr.type === 'UpdateExpression') {
    const name = rootIdentifier(expr.argument);
    if (name) out.push(name);
  } else if (
    expr.type === 'CallExpression' &&
    expr.callee.type === 'MemberExpression' &&
    !expr.callee.computed &&
    MUTATING_METHODS.has(expr.callee.property.name)
  ) {
    const name = rootIdentifier(expr.callee.object);
    if (name) out.push(name);
  }
  return out;
}

const varCall = (name) =>
  `__var(${JSON.stringify(name)}, typeof ${name} === "undefined" ? undefined : ${name});`;

const SINGLE_BODY_KEYS = {
  IfStatement: ['consequent', 'alternate'],
  ForStatement: ['body'],
  ForInStatement: ['body'],
  ForOfStatement: ['body'],
  WhileStatement: ['body'],
  DoWhileStatement: ['body'],
  LabeledStatement: ['body'],
  WithStatement: ['body'],
};

function functionName(node, parent) {
  if (node.id) return node.id.name;
  if (!parent) return 'anonymous';
  if (parent.type === 'VariableDeclarator' && parent.id.type === 'Identifier') return parent.id.name;
  if ((parent.type === 'Property' || parent.type === 'MethodDefinition') && !parent.computed) {
    return parent.key.name || String(parent.key.value);
  }
  if (parent.type === 'AssignmentExpression') return rootIdentifier(parent.left) || 'anonymous';
  return 'anonymous';
}

/**
 * Returns instrumented source code. Exported for tests.
 */
export function instrument(code) {
  const ast = parse(code, { ecmaVersion: 'latest', sourceType: 'script', locations: true });
  const inserts = []; // { pos, text, order }
  let order = 0;
  const add = (pos, text) => inserts.push({ pos, text, order: order++ });

  const lineMarker = (stmt) => `;__line(${stmt.loc.start.line});`;

  const afterStatement = (stmt) => {
    let names = [];
    if (stmt.type === 'VariableDeclaration') {
      stmt.declarations.forEach((d) => patternNames(d.id, names));
    } else if (stmt.type === 'ExpressionStatement') {
      names = updatedNames(stmt.expression);
    }
    return [...new Set(names)].map(varCall).join('');
  };

  // Statement inside a list (program / block / switch case).
  const listStatement = (stmt) => {
    if (stmt.type === 'FunctionDeclaration' || stmt.type === 'EmptyStatement' || stmt.type === 'ClassDeclaration') return;
    add(stmt.start, lineMarker(stmt));
    const after = afterStatement(stmt);
    if (after) add(stmt.end, `;${after}`);
  };

  // Statement used as the whole body of if/for/while without braces.
  // `isLoop` adds a __loop() guard so even an empty `while (true) {}` hits the step limit.
  const singleStatement = (stmt, loopVars, isLoop) => {
    const prefix = (isLoop ? '__loop();' : '') + loopVars.map(varCall).join('');
    if (stmt.type === 'BlockStatement') {
      if (prefix) add(stmt.start + 1, prefix);
      return;
    }
    const after = afterStatement(stmt);
    add(stmt.start, `{${prefix}${lineMarker(stmt)}`);
    add(stmt.end, `;${after}}`);
  };

  const functionStack = [];

  const visit = (node, parent) => {
    if (!node || typeof node.type !== 'string') return;

    const isFunction =
      node.type === 'FunctionDeclaration' ||
      node.type === 'FunctionExpression' ||
      node.type === 'ArrowFunctionExpression';

    if (isFunction) {
      const name = functionName(node, parent);
      const params = [...new Set(node.params.flatMap((p) => patternNames(p)))];
      const argsObject = `{${params.map((p) => `${JSON.stringify(p)}: ${p}`).join(', ')}}`;
      const enter = `const __fid = __enter(${JSON.stringify(name)}, ${argsObject}, ${node.loc.start.line});`;

      if (node.body.type === 'BlockStatement') {
        add(node.body.start + 1, `${enter} try {`);
        add(node.body.end - 1, `} finally { __exit(__fid); }`);
      } else {
        // Arrow function with an expression body: `(a) => a * 2`
        const arrowIdx = code.lastIndexOf('=>', node.body.start);
        add(arrowIdx + 2, ` { ${enter} try { return __ret(__fid, (`);
        add(node.end, `)); } finally { __exit(__fid); } }`);
      }
      functionStack.push(node);
    }

    if (node.type === 'ReturnStatement' && node.argument && functionStack.length) {
      add(node.argument.start, '__ret(__fid, (');
      add(node.argument.end, '))');
    }

    // Statement lists
    if (node.type === 'Program' || node.type === 'BlockStatement' || node.type === 'StaticBlock') {
      node.body.forEach(listStatement);
    }
    if (node.type === 'SwitchCase') node.consequent.forEach(listStatement);

    // Brace-less bodies
    const singleKeys = SINGLE_BODY_KEYS[node.type];
    if (singleKeys) {
      let loopVars = [];
      if (node.type === 'ForStatement' && node.init && node.init.type === 'VariableDeclaration') {
        node.init.declarations.forEach((d) => patternNames(d.id, loopVars));
      }
      if ((node.type === 'ForInStatement' || node.type === 'ForOfStatement') && node.left.type === 'VariableDeclaration') {
        node.left.declarations.forEach((d) => patternNames(d.id, loopVars));
      }
      singleKeys.forEach((key) => {
        if (node[key]) singleStatement(node[key], key === 'body' ? loopVars : [], key === 'body' && node.type !== 'LabeledStatement' && node.type !== 'WithStatement');
      });
    }

    for (const key of Object.keys(node)) {
      if (key === 'loc') continue;
      const child = node[key];
      if (Array.isArray(child)) child.forEach((c) => visit(c, node));
      else if (child && typeof child.type === 'string') visit(child, node);
    }

    if (isFunction) functionStack.pop();
  };

  visit(ast, null);

  inserts.sort((a, b) => a.pos - b.pos || a.order - b.order);
  let out = '';
  let cursor = 0;
  for (const ins of inserts) {
    out += code.slice(cursor, ins.pos) + ins.text;
    cursor = ins.pos;
  }
  return out + code.slice(cursor);
}

// ---------- engine ----------

class ExecutionEngine {
  constructor({ maxSteps = MAX_STEPS } = {}) {
    this.maxSteps = maxSteps;
    this.reset();
  }

  reset() {
    this.steps = [];
    this.frames = []; // active call frames
    this.globalVars = {};
    this.output = [];
    this.recursionTree = null;
    this.treeStack = [];
    this.heapObjects = {};
    this.statementCount = 0;
    this.loopIterations = 0;
    this.currentLine = null;
    this.programLine = null;
    this.nextId = 1;
  }

  /** Executes `code` and returns the recorded steps. Never throws. */
  execute(code) {
    this.reset();

    let instrumented;
    try {
      instrumented = instrument(code);
    } catch (error) {
      this.recordStep({
        type: 'error',
        lineNumber: error.loc ? error.loc.line : null,
        description: `Syntax error: ${error.message}`,
      });
      return this.steps;
    }

    const ctx = this.createContext();
    try {
      // eslint-disable-next-line no-new-func
      const run = new Function(...Object.keys(ctx), instrumented);
      run(...Object.values(ctx));
      this.recordStep({
        type: 'done',
        lineNumber: null,
        description: `Finished in ${this.statementCount} statement${this.statementCount === 1 ? '' : 's'}`,
      });
    } catch (error) {
      const description =
        error instanceof StepLimitError
          ? `Stopped after ${this.maxSteps} steps (possible infinite loop or very large input)`
          : `Runtime error: ${error && error.message ? error.message : String(error)}`;
      this.recordStep({ type: 'error', lineNumber: this.currentLine, description });
    }
    return this.steps;
  }

  currentScopeVars() {
    return this.frames.length ? this.frames[this.frames.length - 1].vars : this.globalVars;
  }

  createContext() {
    const self = this;

    return {
      __line(line) {
        self.statementCount += 1;
        self.currentLine = line;
        // Each frame remembers its own current line, so after a call returns
        // the highlight goes back to the caller's line instead of the callee's.
        if (self.frames.length) self.frames[self.frames.length - 1].line = line;
        else self.programLine = line;
        self.recordStep({ type: 'line', lineNumber: line, description: `Line ${line}` });
      },

      __loop() {
        self.loopIterations += 1;
        if (self.loopIterations > self.maxSteps * 20) throw new StepLimitError('loop limit');
      },

      __var(name, value) {
        self.currentScopeVars()[name] = {
          value: formatValue(value),
          type: valueType(value),
        };
        if (value !== null && typeof value === 'object') {
          self.heapObjects[name] = {
            type: 'reference',
            name,
            value: formatValue(value),
            size: `${estimateSize(value)} bytes`,
          };
        } else {
          delete self.heapObjects[name];
        }
      },

      __enter(name, args, line) {
        const id = self.nextId++;
        const argText = Object.entries(args)
          .map(([k, v]) => `${k} = ${formatValue(v)}`)
          .join(', ');
        const vars = {};
        Object.entries(args).forEach(([k, v]) => {
          vars[k] = { value: formatValue(v), type: valueType(v) };
        });

        self.frames.push({
          id: `frame-${id}`,
          name,
          args: argText,
          depth: self.frames.length + 1,
          status: 'active',
          address: `0x${(0x1000 + id * 0x20).toString(16).toUpperCase()}`,
          vars,
          line,
          argsSize: Object.values(args).reduce((s, v) => s + estimateSize(v), 0),
        });

        const node = {
          id: `node-${id}`,
          name,
          args: Object.values(args).map((v) => formatValue(v)).join(', '),
          children: [],
          status: 'computing',
          depth: self.treeStack.length + 1,
          result: undefined,
        };
        const parentNode = self.treeStack[self.treeStack.length - 1];
        if (parentNode) parentNode.children.push(node);
        else if (!self.recursionTree) self.recursionTree = node;
        else {
          // A second top-level call: keep both under a synthetic root.
          if (self.recursionTree.name !== '(program)') {
            self.recursionTree = { id: 'root', name: '(program)', args: '', children: [self.recursionTree], status: 'resolved', depth: 0 };
          }
          self.recursionTree.children.push(node);
        }
        self.treeStack.push(node);

        self.recordStep({
          type: 'call',
          lineNumber: line,
          description: `Call ${name}(${argText})`,
          highlight: 'push',
        });
        return id;
      },

      __ret(id, value) {
        const node = self.treeStack[self.treeStack.length - 1];
        if (node) node.result = formatValue(value);
        const frame = self.frames[self.frames.length - 1];
        if (frame) frame.returned = true;
        return value;
      },

      __exit() {
        const frame = self.frames.pop();
        const caller = self.frames[self.frames.length - 1];
        self.currentLine = caller ? caller.line : self.programLine;
        const node = self.treeStack.pop();
        if (node) {
          node.status = 'resolved';
          if (node.result === undefined) node.result = 'undefined';
        }
        if (frame) {
          self.recordStep({
            type: 'return',
            lineNumber: self.currentLine,
            description: `${frame.name} returned ${node ? node.result : 'undefined'}`,
            highlight: 'pop',
          });
        }
      },

      console: {
        log: (...args) => {
          self.output.push(args.map((a) => (typeof a === 'string' ? a : formatValue(a))).join(' '));
        },
        error: (...args) => {
          self.output.push(`Error: ${args.map((a) => (typeof a === 'string' ? a : formatValue(a))).join(' ')}`);
        },
        // warn/info used to be missing, so calling them crashed the user's program.
        warn: (...args) => {
          self.output.push(`Warning: ${args.map((a) => (typeof a === 'string' ? a : formatValue(a))).join(' ')}`);
        },
        info: (...args) => {
          self.output.push(args.map((a) => (typeof a === 'string' ? a : formatValue(a))).join(' '));
        },
      },
    };
  }

  recordStep(stepInfo) {
    if (this.steps.length >= this.maxSteps && stepInfo.type !== 'error') {
      throw new StepLimitError('step limit');
    }

    const callStack = this.frames.map(({ id, name, args, depth, status }) => ({ id, name, args, depth, status }));

    const memoryHeap = {};
    this.frames.forEach((f) => {
      memoryHeap[f.address] = {
        type: 'stack-frame',
        function: f.name,
        args: f.args,
        size: `${32 + f.argsSize} bytes`,
      };
    });
    Object.entries(this.heapObjects).forEach(([name, entry]) => {
      memoryHeap[`heap:${name}`] = { ...entry };
    });

    const variables = { ...this.globalVars, ...(this.frames.length ? this.frames[this.frames.length - 1].vars : {}) };

    this.steps.push({
      id: `step-${this.steps.length + 1}`,
      stepNumber: this.steps.length + 1,
      ...stepInfo,
      callStack,
      memoryHeap,
      recursionTree: this.recursionTree ? JSON.parse(JSON.stringify(this.recursionTree)) : null,
      complexityData: [{ step: this.steps.length + 1, operations: this.statementCount, depth: this.frames.length }],
      variables: JSON.parse(JSON.stringify(variables)),
      output: [...this.output],
    });
  }

  /**
   * The chart needs the whole history up to the current step; storing it once here
   * (instead of copying the growing array into every step) keeps memory linear.
   */
  static profileUpTo(steps, index) {
    return steps.slice(0, index + 1).map((s) => s.complexityData[0]);
  }
}

export default ExecutionEngine;
