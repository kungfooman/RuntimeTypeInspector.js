# Insights

Findings from a review of `main` at `e43877e` on 2026-12-30 and 2026-12-31.
Line numbers refer to that commit. Findings marked **[fixed on branch]** are fixed
on the branch `support-ts`, but not on `main`.

Every finding has one number, from 1 to 218, counted through the whole file.
Bugs are 1 to 17, and the other findings continue from 18. The fuzzer found
100 to 114, and strange JavaScript from test262 found 115 to 126.
Converting the TypeScript compiler found 127 to 137, and running it with checks on
TypeScript's own tests found 138 to 170. Comparing small programs before and after
compiling with `tsc` found 171 to 189. Comparing its types, `.d.ts` files and
incremental builds with reality found 190 to 199. Random typed TypeScript, sent
through `ts2js` and RTI, found 200 to 217. Checking the code for unneeded parts
found 218. Give new findings the next free number, and never reuse one.

Method: the test, lint, build and docs steps were run on Node 18.19.1. Small
valid JavaScript programs were then run twice, once as written and once through
`node run-jsdoc.js`, and the results compared. Type questions were compared
with `tsc --strict`.

A second pass was broader:

- 17946 parseable JavaScript files from the installed `node_modules` folders
  were transpiled. The result was parsed again, and for the plain Stringifier
  the syntax trees were compared as well.
- 146 types were checked against 560 values in both RTI and `tsc --strict`.
  RTI and `tsc` agreed on 493 values on `main` and 503 on the PR #347 branch.
- 49 statements covered the other JSDoc tags.

A third pass compared behaviour:

- For 17848 files, RTI's own calls were removed from the output and the rest
  was compared with the original program.
- About 60 small programs were run with and without RTI.
- For `ts2js`, 59 TypeScript snippets were converted, and `tsc` generated
  declarations from both the TypeScript and the JSDoc version. This checks
  whether the types survive in the JSDoc. 52 more snippets were run to compare
  behaviour.
- The webpack 5 plugin was run in real builds.

A fourth pass used a fuzzer, and a fifth used test262. Both have their own
section below.

## State of main

- Tests, lint, build and docs all pass.
- The transpiler still breaks some valid JavaScript, because no fixture covers
  the constructs listed below.

## Bugs without an open issue

PR #347 was merged into `main` on 2027-01-01, and `support-ts` contains it since then.
Wherever this file says "PR #347: fixed", the problem is solved in both.

Bugs 1 to 3 and 6 to 8 are also present on the PR #347 branch (`80fc16a`). The
`else` bug in 9 is too, in the Stringifier it comes from. Bugs 5 and 10 to 14
are present there as well. Bugs 4 and 15 to 17 were only tested on `main`.

### 1. Nested unary signs change the program silently [fixed on branch]

```js
let a = 3;
const c = - -a; // emitted as --a: c is 2 and a becomes 2
const d = + +a; // emitted as ++a
```

- Cause: `UnaryExpression` (`src-transpiler/Stringifier.js:734`) only adds a
  space after word operators such as `typeof`.
- Fix: also add a space when the operator is `+` or `-` and the emitted
  argument starts with the same character. That also covers `- --a`, which is
  emitted as `---a` today, a syntax error.
- This is the worst of the four: there is no error, only a wrong result.
- `1 - -a`, `1 + +a` and `5 - --a` are emitted correctly.

### 2. Static and async generator methods become syntax errors [fixed on branch]

| Source | Emitted |
|---|---|
| `static *r() {}` | `*static r() {}` |
| `async *q() {}` | `*async q() {}` |
| `static async *q() {}` | `*static async q() {}` |

- Cause: `*` is written before the modifiers in `ClassMethod` (`:317`),
  `ClassPrivateMethod` (`:402`) and `ObjectMethod` (`:1496`), all in
  `src-transpiler/Stringifier.js`.
- Fix: write `*` after `static` and `async`, directly before the name.
- Plain object generators (`{*g() {}}`), async methods and
  `async function*` declarations work.

### 3. An unnamed default class crashes on load

```js
export default class {}
// TypeError: Cannot read properties of undefined (reading 'name')
```

- Cause: `ClassDeclaration` in `src-transpiler/Asserter.js:426` emits
  `registerClass();` when the class has no name.
- Fix: the smallest fix is to emit no registration for an unnamed class.
- An unnamed default function and an unnamed class expression work.

### 4. `ReturnType<typeof fn>` rejects valid values [fixed on branch]

```js
/** @returns {number} n */
function make() { return 1; }
/** @param {ReturnType<typeof make>} value - v. */
function f(value) {}
f(1);   // reported by RTI, accepted by tsc
f('x'); // reported by both
```

- Cause: the argument arrives as `{type: 'typeof', argument: 'make'}`. The
  `ReturnType` case (`src-runtime/validateReference.js:1291`) accepts only
  `function` and `new` types, so it warns and fails for every value.
- `ReturnType<Make>` works when `Make` is a function typedef.
- Fix: resolve the `typeof` argument to the declared signature. The runtime does
  not have that signature, so on the branch every value passes, also `f('x')`.

### 5. `typeof` tracking breaks loops and leaks between files [loops fixed on branch]

```js
/** @param {typeof item} a - a. */
function f(a) {}
for (const item of [1]) { f(item); }
// emitted: for (const item registerVariable('item', item, 'const'); of [1])
```

- Cause: `VariableDeclaration` (`src-transpiler/Asserter.js:1922`) appends
  `registerVariable(...)` to any declaration with a matching name, even inside
  a loop head. The result is a syntax error.
- The table of names, `requiredTypeofs` (`src-transpiler/expandType.js:61`),
  is shared by the whole process and never cleared. A `typeof item` in one file
  therefore breaks `for (const item of list)` in an unrelated file. The outcome
  depends on the order in which a bundler transforms files.
- Seen in real code: four webpack source files.
- Fix: keep the table per file, and skip declarations in loop heads. The branch
  does the second. The shared table stays, because `typeof` of an imported
  variable relies on it.

### 6. Comments inside template literals become part of the string [fixed on branch]

```js
const s = `x${/* c */ 1}`; // emitted as `x /* c */ ${1}`
```

- The value changes from `x1` to `x /* c */ 1`, without an error.
- This is common in typed JavaScript: `${/** @type {Error} */ (e).message}`
  appears throughout webpack.
- A line comment in that position can also produce a syntax error, as in
  `@es-joy/jsdoccomment/src/estreeToString.js`.
- Cause: the parser attaches the comment to the text before it as a trailing
  comment, and it is then printed inside the string.

### 7. Assigning to a parenthesized index is a syntax error

```js
/** @type {any} */ (o[k]) = 1;
// emitted: (inspectIndexedAccess(o, k, "...")) = 1;
```

- A read check is wrapped around a write target. Without parentheses,
  `o[k] = 1` works. Seen in two webpack source files.

### 8. A hashbang line ends up below the header

- `#!/usr/bin/env node` is only valid on the first line, but the runtime import
  is placed above it. All 93 failures of this kind were command line scripts.
- Fix: print the hashbang line before the header.

### 9. `ts2js` joins `else` with the next word [fixed on branch]

```js
if (r) { r = 1; } else r = 2; // emitted by ts2js as: } elser = 2;
```

- Cause: `IfStatement` (`src-transpiler/Stringifier.js:705`) adds no space
  when the branch has no braces. The type checking transpiler is not affected,
  because it forces braces. `ts2js` and `code2ast2code` are.
- `ts2js` also shares bugs 1, 2 and 6.
- Minor: the Stringifier drops `export {}`.

### 10. An arrow function with a leading comment returns `undefined` [fixed on branch]

```js
const f = (a) => // note
  a;
// emitted: return  // note
//          a;
```

- JavaScript ends the statement after `return` at the line break, so the
  function silently returns `undefined`. A block comment that spans lines has
  the same effect.
- Cause: `src-transpiler/Asserter.js:169` and `:195` turn the expression body
  into `return` plus the body, with the comment in front.
- Fix: emit `return (` ... `);` when the body starts with a comment.
- Found in real code: jsdoc, eslint and Parcel.
- `ts2js` has a related case: `return function (a: number) {...}` gets its
  JSDoc block between `return` and `function`, with the same result.

### 11. Recursive types fail on valid data after a few levels [fixed on branch]

```js
/** @typedef {{value: number, next: Item | null}} Item */
/** @param {Item} item - i. */
function f(item) {}
f({value: 1, next: {value: 2, next: {value: 3, next: null}}}); // reported
```

- A linked list of 3 items is rejected, and so is a tree with 4 levels of
  `children: Tree[]`.
- Cause: `validateType` (`src-runtime/validateType.js:120`) fails when the depth
  exceeds 16, and one level of such a type uses about 5. Inside a union the
  "Exceeded recursive depth limit" message is discarded, so the report looks
  like an ordinary type error.
- Fix: do not treat the limit as a type error, and stop at values that are
  already being checked, which also covers cyclic data.

### 12. Files share one registry of type names

- Typedefs, classes and `typeof` variables are stored by name for the whole
  program. If two files each define `Options`, valid calls in one file are
  checked against the type of the other and reported.
- Confirmed for `@typedef` and `typeof mode`. Classes use the same kind of
  table, but the one class case tested gave no false report.
- Common names such as `Options`, `Props` or `State` make this likely in any
  larger project. See `registerTypedef.js`, `registerVariable.js` and
  `registerClass.js` in `src-runtime/`.

### 13. Index checks change what the program does

- `null[k]` no longer throws. `inspectIndexedAccess` reports the access and
  returns `undefined`, so code relying on the `TypeError` behaves differently
  and the error appears later, in another place. This may be intended.
- `(o[k])()` loses `this`. It is emitted as `(inspectIndexedAccess(o, k))()`.
  Plain `o[k]()` is handled correctly.

### 14. RTI's helper names can clash with user code

- A parameter or variable named `inspectType` hides the helper: "inspectType is
  not a function". A top-level declaration with a helper's name is a syntax
  error, since the import declares it again.
- Fix: import the helpers under names that the file does not use.

### 15. The webpack 5 plugin breaks CommonJS modules

- The plugin puts an ES `import` at the top of every module. A file that uses
  `module.exports` then fails: "ES Modules may not assign module.exports". With
  `"type": "commonjs"` in package.json the module does not parse at all.
- Fix: use `require` for CommonJS files, or skip them with a clear message.

### 16. Bundler plugins lose source maps and file names

- Source maps show the instrumented code instead of the original, confirmed in
  a webpack 5 build. The loaders return no map, and the Rollup plugin returns
  `map: null`.
- The webpack and Parcel plugins do not pass `filename`, so division and index
  reports read `undefined:3`. The Rollup plugin does pass it.
- The Rollup plugin only handles `**/*.js`: `.mjs` and `.jsx` files are skipped
  without a message. Unlike the webpack plugin, it does not exclude
  `node_modules`. Both points were read from the code, not run.

### 17. The dependency-free type parser disagrees with the main one

`expandTypeDepFree` is the default when no `expandType` option is given. The
bundler plugins pass `expandType`, so they are not affected. Of 165 types, the
three parsers (TypeScript, Babel, dependency-free) agreed on 136.

| Type | Result in `expandTypeDepFree` |
|---|---|
| `{a: 1; b: 2}` | one property `a` of type `"1; b: 2"` |
| Object members separated only by line breaks | merged into one property |
| Union with a leading `\|` | gains an `any` member, so everything passes |
| `Array.<number>`, `Object.<string, number>` | unknown types `Array.`, `Object.` |
| `[number, string][1]` | a tuple with a broken second element |
| `ReturnType<() => string>` | an unparsed string |

It is better than the main parser for `-1` and `keyof {1: string}`.

## Smaller transpiler points

- **No. 18:** `"use strict"` stops being a directive when a typedef is registered, because
  `registerTypedef(...)` is printed above it. This is harmless when the output
  is an ES module, which is always strict. It matters without the header, as in
  the Parcel plugins.
- **No. 19:** JSX is turned into function calls, even by the plain Stringifier. This looks
  intended.
- **No. 20:** The Babel type parser throws on `string=`, `!string`, `?`, `Array.<number>`,
  `Object.<string, number>`, `function(number): string`, `asserts x` and
  `x is string`.
- **No. 21:** The Babel type parser returns nothing for `object` and `import("fs").Stats`,
  so `WeakSet<object>` becomes `WeakSet<any>`.
- **No. 22:** The main type parser names the parameter of `function(number): string`
  `"undefined"`.

## What `ts2js` loses

The first question is whether the JSDoc keeps the types. Differences that are
only formatting are left out. README.md says that `ts2js` is not a complete
compiler, so some of these may be known.

### The JSDoc is invalid or means something else

| No. | TypeScript | Result |
|---|---|---|
| 23 | `class A<T> {}` | no `@template`, so `T` is unknown **[fixed on branch]** |
| 24 | `class A extends B<number>` | the `<number>` is lost **[fixed on branch]** |
| 25 | `export function f(a: string): string;` overloads | `export export`, a syntax error **[fixed on branch]** |
| 26 | `{'content-type': string}` | quotes dropped, the typedef does not parse **[fixed on branch]** |
| 27 | `readonly c: boolean` in an interface | `@property {boolean} readonly c` **[fixed on branch]** |
| 28 | `(infer U)[]` | `(any)[]`, while `U` is still used **[fixed on branch]** |
| 29 | `(this: Date, a: number) => void` | `(Date, a: number) => void` **[fixed on branch]** |
| 30 | `type T = E.A` | `{A}`, an unknown name **[fixed on branch]** |
| 31 | `enum E` used as a type | `{E}`, the object instead of its values **[fixed on branch]** |
| 32 | A string type containing `*/` | ends the comment early **[fixed on branch]** |
| 33 | `export default function (a: number)` | the comment is not attached to it **[fixed on branch]** |

### Type information is dropped

- **No. 34:** **[fixed on branch]** Optional markers: `b?: string` in classes, `v?` in callback types, `m?()`.
- **No. 35:** **[fixed on branch]** `as const`, `readonly` and `private` on class members.
- **No. 36:** **[fixed on branch]** Template defaults, `<T = string>`.
- **No. 37:** **[signatures fixed on branch, abstract members still open]** Index and call signatures in interfaces, and abstract members.
- **No. 38:** **[fixed on branch]** Overloads, for functions and methods. Only the implementation remains.
- **No. 39:** **[fixed on branch]** `asserts x is string` becomes `x is string`, which has another meaning.
- **No. 40:** **[fixed on branch]** Casts: `{} as P` becomes plain `{}`, without the type.
- **No. 41:** **[fixed on branch]** Interface accessors: `get x(): number` becomes a property that is a function.
- **No. 42:** A namespace ends up as `any` for `tsc`.
- **No. 43:** A recursive alias such as `string | J[] | {[k: string]: J}` is written out
  correctly, but `tsc` reports the JSDoc version as circular.

### The JavaScript behaves differently or does not run

- **No. 44:** **[fixed on branch]** A `this` parameter stays in the output, a syntax error.
- **No. 45:** **[fixed on branch]** An index signature in a class becomes `rtiUnhandled(...)`, a syntax error.
- **No. 46:** **[fixed on branch]** Parameter properties in a derived class are assigned before `super()`, which
  throws. They must come directly after it.
- **No. 47:** **[fixed on branch]** Enum members that refer to other members (`B = A | 1`) throw. Two `enum`
  blocks with one name, or a namespace merged with a class, declare it twice.
- **No. 48:** **[fixed on branch]** `enum` has no reverse lookup, `E[5]`. This may be deliberate.
- **No. 49:** **[fixed on branch]** `namespace A.B {}` disappears.
- **No. 50:** **[fixed on branch]** `declare a: number` in a derived class resets the inherited field.
- **No. 51:** Decorators do not parse.
- **No. 52:** **[fixed on branch]** Several parameter properties are assigned in reverse order, which changes the
  order of the object's keys.
- Bugs 1, 2, 6 and 9 apply here too.

## Types that differ from `tsc`

All of these are on `main`. "Fixed" means the difference is gone on the PR #347
branch.

### Valid values that are rejected

| No. | Type | Example | PR #347 |
|---|---|---|---|
| 53 | Quoted keys `{'content-type': string}` | `{'content-type': 'a'}` | Fixed |
| 54 | Template literals `` `a${number}` `` | `'a1'` | Fixed |
| 55 | Template index keys ``{[key: `data-${string}`]: number}`` | `{'data-a': 1}` | Fixed |
| 56 | String literals with escaped quotes | `'a"b'` | Fixed |
| 57 | `keyof {1: string}` | `1` | Fixed |
| 58 | Method members `{run(x: number): void}` | `{run(x) {}}` | Open |
| 59 | Closure optional `{string=}` | no argument | Open |
| 60 | `@enum` types | `Level.low` | Open |
| 61 | `Shape['kind']` on a union | any kind except the last | Open |
| 62 | `PropertyKey` | `'a'` | Open |
| 63 | `InstanceType<typeof A>` | `new A()` | Open |
| 64 | `Parameters<Fn>`, `ConstructorParameters` | `['a', 1]` | Open |
| 65 | Tuple access `[number, string][1]`, `['length']` | `'a'` | Open |
| 66 | `typeof Colors[keyof typeof Colors]` | `'r'` | Open |
| 67 | Key remapping `` {[K in 'a' as `get${Capitalize<K>}`]: number} `` | `{getA: 1}` | Open |
| 68 | Conditions on object or tuple types | `{a: 1} extends {a: number}` | Open |
| 69 | `Intl.NumberFormat`, `Math`, `JSON`, `typeof Math.PI` | the object itself | Open |

Method members, `Shape['kind']` and `{string=}` matter most, since they are
common in ordinary code.

### Wrong values that are accepted

| No. | Type | Accepted | PR #347 |
|---|---|---|---|
| 70 | `Record<'x' \| 'y', number>` | `{x: 1}`, with `y` missing | Fixed |
| 71 | Negative literals, `-1 \| 0 \| 1` | anything, even `'x'` | Open |
| 72 | `{a?: string}` | `{a: null}` | Open |
| 73 | Method, getter and call signatures | missing or wrong members | Open |
| 74 | `Extract` and `Exclude` on object unions | the excluded member | Open |
| 75 | `!string` | `null` | Open |
| 76 | `new () => Animal` | an arrow function, `() => 1` | Open |
| 77 | Key remapping, as in the table above | `{a: 1}`, without the remapped key | Open |
| 78 | `Iterable<number>` | the string `'ab'` | Open |

### Not checked at all

These produced no report. They may be deliberate limits, but README.md and
JSDOC.md do not mention them:

- **No. 79:** `@returns`, for plain, async, arrow and generator functions.
- **No. 80:** `@type` on variables and class fields, at the declaration and on later writes.
- **No. 81:** Setter parameters, although methods and constructors are checked.
- **No. 82:** Parameters of a function typed through `@type {(value: number) => void}`.

### Deliberate or arguable

- **No. 83:** `NaN` fails even for `unknown` and `*`. `src-runtime/options.js` documents
  that `NaN` always fails, but not for types that accept anything.
- **No. 84:** Classes are compared by name, not by structure, so a plain object with the
  right fields is not an `Error`.

### Side effects of checking

- **No. 85:** Getters on checked objects run. `f(o)` with `{a: number}` calls `o.a` once
  more than the original program.
- **No. 86:** A revoked `Proxy` passed as `object` throws inside the check.
- **No. 87:** `Generator<number>` rejects a real generator object as "unchecked".
- Generators passed as `Iterable` are not consumed, which is correct.

### Minor differences

- **No. 88:** Rejected by RTI, accepted by `tsc`: `1` for `Object`, `2` for
  `any extends string ? 1 : 2`, `new Map()` for `WeakMap<object, number>`,
  `globalThis` for `typeof globalThis`, and any value for
  `ThisParameterType<Fn>` when `Fn` declares no `this`.
- **No. 89:** Accepted by RTI, rejected by `tsc`: `[]` for `Record<string, number>` and
  for `{a?: number}`.

## Found by the fuzzer

Each one was shrunk by the fuzzer and then confirmed with a small separate
case through `addTypeChecks` and `tsc --strict`. "PR #347" tells whether that
branch fixes it.

### Likely to hit ordinary code

- **No. 100:** **`false` and `0` as property types.** `{a: false}` rejects `{a: false}`, and
  the usual result type `{ok: true, v: number} | {ok: false, error: string}`
  rejects `{ok: false, error: 'e'}`. `src-runtime/validateObject.js:61` tests
  `!properties[key]`, so a property whose type is the value `false` or `0`
  counts as an excess key. `@param {false}` and `@param {0}` have the opposite
  problem: they never report anything, because `inspectType` returns early on
  a falsy `expect`. PR #347: open.
- **No. 101:** **A `Symbol` argument makes the check throw** `Cannot convert a Symbol value
  to a string` inside the user's program. It happens for template literal
  types, `keyof {a: 1}` and `Record<number, number>`, for example in
  `src-runtime/validateTemplateLiteral.js:18`. PR #347: open.
- **No. 102:** **Numeric keys in object types are dropped.** `{1: number}` accepts
  `{1: 'a'}`, and `{a: number, 1: number}` rejects `{a: 1, 1: 1}`. PR #347: fixed.
- **No. 103:** **[partly fixed on branch: `Error['message']` and `(typeof LIST)[number]` still fail]** **`T[][number]` rejects every value**, also as `(typeof LIST)[number]`:
  "unresolvable indexed access". `Error['message']` fails the same way (PR
  #347: open), and so does `Record<'a', number>['a']` (PR #347: fixed).
- **No. 104:** **A required key may be missing if its type allows `undefined`.**
  `{a: undefined}`, `{a: number | undefined}` and `{a: unknown}` accept `{}`.
  PR #347: open.
- **No. 105:** **`typeof` of an object constant.** `typeof COLORS` accepts `{}` and members of
  the wrong type. `typeof COLORS.red` rejects the right value as "unchecked".
  PR #347: open.

### Less common types

- **No. 106:** Conditions with `null`, `unknown`, `bigint` or `object` are "undecidable" and
  reject valid values, for example `2` for `number extends null ? 1 : 2`.
- **No. 107:** `any` is ignored inside other types: `number & any` rejects `'a'`, and
  `Exclude<any, number>` rejects everything.
- **No. 108:** `Partial<{}>` and `Required<{}>` reject `{}`.
- **No. 109:** Excess keys are reported for literals inside `new Set([...])` and
  `new Map([...])`, where `tsc` allows them.
- **No. 110:** **[fixed on branch]** Intersections with a weak object type reject valid values:
  `number[] & {a?: number}` with `[1]`, `string & {__brand?: 'x'}` with `'a'`.
- **No. 111:** `1 .toFixed(2)` is printed as `1.toFixed(2)`, a syntax error.
- **No. 112:** A typedef written on one line, `/** @template T @typedef {T} Box */`, loses
  `T`, and `Box<number>` rejects `1`. The usual form with one tag per line works.
- **No. 113:** The other two parsers have more differences than bug 17 lists.
  `expandTypeBabelTS`: `object` accepts `1` and `null`, and `-1[]` cannot be
  transpiled. `expandTypeDepFree`: `[]` accepts `[1]`, and function types inside
  other types, such as `((x: number) => number) | number`, reject valid values.
- **No. 114:** Not detected: `{a?: number}` accepts a `Date` or a function, although no key
  matches, and `Iterable<number>` accepts `new Set(['a'])`.

106 to 114 are all open in PR #347.

### Running it

The fuzzer is in `tmp/fuzz/`, which is git-ignored.

- `node tmp/fuzz/fuzz.mjs --minutes 1` runs 18 type workers and 4 program
  workers. `--workers`, `--programs`, `--seed`, `--out` and `--fresh` change that.
  Results collect in `tmp/fuzz/out/report.md` and `groups.json`.
- `node tmp/fuzz/replay.mjs` reruns the smallest case of every group. Run it
  after a fix: it lists what no longer fails.
- `RTI_ROOT=/path/to/checkout` makes both commands test another version.
- `node tmp/fuzz/type-worker.mjs SEED 1 1` repeats one batch.

Type workers create random types with values that mostly fit, and compare
RTI's verdict with `tsc --strict`. Program workers run random programs with and
without RTI and compare everything they log. Failures are shrunk and grouped by
the constructs left in them. Once a group is known, most further failures that
contain the same constructs are skipped, and features with known bugs are
generated rarely. A bug that only appears together with a known one can
therefore stay hidden until the known one is fixed.

One group is not one bug: the same cause usually appears in many groups. Some
groups are differences by design, such as the contents of a `Promise` or what a
function returns, which cannot be checked at runtime.

## Found with strange JavaScript

Source: test262, the official test suite of the JavaScript standard, at
`3bdf15a6`, plus the random program generator with many more odd constructs.
Every item was confirmed with a small separate program on `main` and on
PR #347.

### Likely to hit ordinary code

- **No. 115:** **A typed arrow function with a destructured parameter breaks.**

  ```js
  /** @param {{a: number}} o - x. */
  const f = ({a}) => a;
  ```

  The check reads `arguments[0]`, but arrow functions have no `arguments`. At
  the top of a module this is a `ReferenceError`, in a class field a syntax
  error, and inside another function RTI silently checks the outer function's
  argument. `src-transpiler/Asserter.js:1068` and `:1146`. PR #347: fixed.
- **No. 116:** **[fixed on branch]** **`return` followed by a documented function returns `undefined`.**

  ```js
  return /** @param {number} a - x. */ function g(a) { return a; };
  ```

  `FunctionExpression` in `src-transpiler/Stringifier.js` prints a line break
  after the comment, which ends the `return`. The same happens for `yield`
  and `() => /** ... */ function g() {}`. Without a name, or after `throw`,
  it is a syntax error. PR #347: open.
- **No. 117:** **Endless recursion through getters and proxies.** A getter that passes
  `this` to a typed function overflows the stack if that type names the getter:
  the check reads the getter, which calls the function, which checks again.
  Typed proxy traps do the same. A guard against checking the same object
  while it is being checked would stop it. PR #347: open.
- **No. 121:** **Division with BigInt objects throws.** `Object(7n) / 2n`, or any object
  whose `valueOf` returns a BigInt, fails in `validateDivision` with "Cannot
  convert a BigInt value to a number". Plain `7n / 2n` works. PR #347: open.

### Rare, but wrong

- **No. 118:** `o[a, b]` becomes `inspectIndexedAccess(o, a, b, ...)`, so it reads `o[a]`
  instead of `o[b]`, silently. PR #347: open.
- **No. 119:** A `/` in a computed class member name, `class A { [4 / 2]() {} }`, crashes the
  transpiler with "Maximum call stack size exceeded". The whole file is then
  left unchecked. PR #347: open.
- **No. 120:** `get ['constructor']() {}` in a class crashes the transpiler in the same
  way: "Cannot read properties of undefined". PR #347: open.
- **No. 122:** `@param {number[]}` on `([, b] = [1, 2])` crashes the transpiler: the hole
  in the pattern is `null`. PR #347: fixed.
- **No. 123:** **[fixed on branch]** A trailing hole in a pattern is lost: `const [a, ,] = list` loses one step,
  which only matters if the iterator has side effects. PR #347: open.
- **No. 124:** `export {} from './x.js'` is dropped, so `x.js` is no longer loaded.
  PR #347: open.
- **No. 125:** `for (\u0061sync of list)` loses its escape and becomes a syntax error.
  PR #347: open.
- **No. 126:** `CommentBlock` treats a comment as having its own line when its column in the
  source happens to equal the printed indentation. `return /* c */ a;` behind
  seven tabs therefore returns `undefined`. `CommentLine` compares the same way.
  PR #347: open.

### Results

Of 29128 files, 20709 could run as strict scripts. 3401 of those behaved
differently after transpiling with `main`. About 3000 are bug 2 (generator
methods). With small fixes for bugs 1, 2, 9, No. 116 and 123 in a scratch copy
(`tmp/fuzz/known-fixes.patch`), **29 remained**, not counting tests of the source
text of functions and tests that compare error classes across realms.

The other files are module tests, sloppy mode tests, tests that must fail, and
syntax that Node 18 does not know. 1205 of them were only parsed and printed.

Each test also ran in changed versions: comments between random tokens, extra
parentheses, and types on every function. The type version found No. 115.

### Running it

- `tmp/fuzz/test262.sh NAME [FILTER]` runs all tests, or those whose path
  matches, in 20 processes. It takes about 35 seconds.
- `STRANGE=1` before it runs the changed versions instead, `STRANGE=all` both.
- `RTI_ROOT=/path/to/checkout` tests another version.
- `node tmp/fuzz/modules.mjs` compares the syntax trees of the module tests.
- `node tmp/fuzz/check/final.mjs /path/to/checkout` runs No. 115 to 126 only.

The suite itself is in `tmp/ext/test262`. `tmp/patched-pr` is a copy of PR #347 with
the known bugs fixed roughly, only to see what they hide. On that copy, 528000
random programs with odd constructs showed nothing new.

## Found by converting the TypeScript compiler

`ts2js` converts the 282 source files of the TypeScript 5.9.3 compiler and language
service, and the JavaScript result runs. The work had four milestones:

| Milestone | Result |
|---|---|
| Every file converts and parses | 282 of 282, up from 257 |
| The types survive, compared through `.d.ts` files | 99.32%, 21881 of 22031 exports |
| Same behaviour as a normal build | 5 of 5 runs identical |
| RTI's checks run inside the compiler | They run, and every remaining group is explained |

- The behaviour runs compare exit code, messages and every emitted file. The
  largest compiles the compiler itself and emits 558 files.
- Of the 150 exports that differ, 14 are missing, 43 became `any`, and 93 have
  another type.
- The converted compiler also gives the same messages and the same output as the
  normal build for all 12375 files of `tests/cases/compiler` and
  `tests/cases/conformance`. 6012 of them have error messages.
- Since `ts2js` writes `{...T[]}` in overloads, one declaration fewer is the same
  (21880), and the result is 99.31%. That is bug E2 in `ERRORS-IN-TSC-ITSELF.md`.
- The 99.32% is lenient in four ways. Numeric enums count as `number`. Enum
  members are compared by value. 466 exports match only through one part of an
  intersection. 6452 entries from `declare module` blocks are left out, because
  JSDoc cannot express them.

### New findings

- **No. 127:** **A documented `export default function` is never checked.** Babel
  attaches the comment to the export, and RTI only looked at named exports.
  **[fixed on branch]**
- **No. 128:** **A function inside an exported function inherits its types.** With
  `/** @param {number} a */ export function f(a) { function g(a) {} g('x'); }`,
  RTI reports `g('x')`. `tsc` gives the inner `a` the type `any`.
  **[fixed on branch]**
- **No. 129:** **[fixed on branch]** A property of a union keeps only the last member. With `A` as
  `{kind: 1}` and `B` as `{kind: 2}`, `(A|B)["kind"]` rejects 1.
- **No. 130:** **[fixed on branch]** The depth limit of bug 11 also hits types that are not recursive. A
  chain of 8 aliases for `{a: number}` rejects `{a: 1}`. Inside a union the
  report does not mention the limit. This caused many of the false reports
  in the compiler.
- **No. 131:** **[fixed on branch]** DOM types replace imported types. A file with
  `import {Node} from './types.js'` still registers the DOM's `Node`, so values of
  the imported type are rejected. The same happens with `@import`.
- **No. 132:** **[fixed on branch]** A function with the name of a typedef hides it. After
  `function Thing() {}`, `{kind: 1}` no longer matches the typedef `Thing`.
- **No. 133:** Branded types such as `string & {__brand: 'Path'}` reject every value,
  because the brand exists only for the type checker. This may be deliberate.
- **No. 134:** `ts2js` loses the line breaks of comments in files with Windows line
  endings. **[fixed on branch]**
- **No. 135:** `ts2js` recognises comments by position. Generated comments have none,
  so some disappear, and comments between statements can print twice.
  **[fixed on branch]**
- **No. 136:** `export default interface A {}` prints `export default ;`, a syntax error.
  **[fixed on branch]**
- **No. 137:** In TypeScript itself: `nextToken` in `src/compiler/parser.ts` passes
  `currentToken` to `isKeyword`, which expects a `SyntaxKind`. On the first token
  of the first file it is still `undefined`. It is harmless today, because
  comparing with `undefined` gives `false`. `tsc --strict` accepts the code,
  because it does not check whether a variable used in a closure was assigned.

### Findings from TypeScript's own tests

The compiler with checks compiled small files from its own test suite. Every report
was traced to its cause. These mistakes were in RTI:

- **No. 138:** **Three numbers make a template type `string`.** With
  `@param {T[]} list` and `@param {T} item`, `pick([1, 2, 3], 4)` is reported, and
  `pick([1, 2], 'a')` is not. `widenLiteral('number')` returned `'string'`.
  **[fixed on branch]**
- **No. 139:** **Functions with the same name share template types.** The cache for
  substituted types used the names of the function and the argument as its key.
  Five pairs of functions in the compiler collide. **[fixed on branch]**
- **No. 140:** **A literal stays fresh after its call.** After `mk({a: 1, b: 2})`, `mk`
  cannot pass its argument on to a function that only knows `a`: "Excess
  property". `tsc` accepts it. Array literals counted as fresh objects too.
  **[fixed on branch]**, except when `mk` has no types at all.
- **No. 141:** **A getter that throws crashes the program.** The check read a property
  that the program itself never reads. **[fixed on branch]**
- **No. 142:** **A function named `any` or `string` replaces the built-in type.**
  **[fixed on branch]**
- **No. 143:** A typedef for the literal `0` or `false` rejects its own value. This hits the
  first member of most enums. **[fixed on branch]**
- **No. 144:** In overloads, the first element of a mixed list decides about `T`, so
  `[1, 'a']` and `[undefined, 1]` are reported. **[fixed on branch]**
- **No. 145:** `Exclude` and `Extract` cut off members at a depth limit and then reject
  valid values. **[fixed on branch]**
- **No. 146:** `T extends object` rejects an intersection such as `{a: 1} & {b?: 1}`.
  **[fixed on branch]**
- **No. 147:** `typeof write` accepts only the function `write` itself. `tsc` accepts every
  function with a fitting signature. The signature is unknown at runtime, so on
  the branch every function passes. **[fixed on branch]**
- **No. 148:** `Parameters` and `ConstructorParameters` reject every value.
  **[fixed on branch]** Optional parameters still count as required, because the
  parsed function type does not keep the `?`.
- **No. 149:** A rest element with a named type or a union, such as
  `...args: [string, number] | [number]`, counts as one element.
  **[fixed on branch]**
- **No. 150:** `TemplateStringsArray`, `RegExpExecArray`, `PropertyKey`, `PromiseLike`,
  `ThisType` and `WeakKey` are unknown types. **[fixed on branch]**
- **No. 151:** Checking an intersection merged its members again each time, which took two
  thirds of the running time. **[fixed on branch]**
- **No. 152:** `typeof f` is unknown when `f` is declared below a `return` in another
  function. The registration follows the declaration and never runs. Open.
- **No. 153:** An all-optional type rejects a value without a common property, although
  `tsc` accepted the declared type of that value. This follows from checking
  values instead of declarations, and is probably unavoidable.

### Has this found bugs in TypeScript?

Yes: 15 that users can notice. 12 of them still fail in 6.0.3, the last release
written in JavaScript, and four in the newest source of 2026-12-23. Two were already
reported. `ERRORS-IN-TSC-ITSELF.md` describes each one with an example, the error, and
the versions in which it fails.

- **No. 154:** **A rest parameter in an `@overload` tag is not an array.** With
  `@param {...string} rest`, the call `log('a', 'b', 'c')` is an error, and the
  message shows the impossible signature `...rest: string | undefined`. The
  `.d.ts` file has `...rest: string[]`. The workaround `{...string[]}` satisfies the
  checker, but gives `string[][]` in the `.d.ts` file. The cause is
  `getTypeFromJSDocVariadicType` in `src/compiler/checker.ts`, which knows
  `@callback` but not `@overload`. A fix of three lines changes none of the 12375
  test files. A search on 2026-12-31 found no existing report. `ts2js` now
  writes the workaround.
- **No. 155:** About 20 fields are declared as always present, but are `undefined` for some
  time or for ever: `EmitNode.flags` and `internalFlags`, `nextContainer`,
  `flowNode`, `endFlowNode`, `resolvedBaseTypes`, `resolvedProperties`,
  `SourceFile.version` and `lineMap`, `NodeBuilderContext.enclosingFile`, and
  others. The code that reads them copes with it.
- **No. 156:** Everything else is a deliberate cast. `checkBlock(node as Block)` gets a
  `ModuleBlock`, `getJsxNamespaceAt` returns `undefined!`, and tables such as
  `nodeLinks[id] || ...` are read past their end. RTI is right to report these.
- **No. 157:** (E1) `@dec class D { static accessor a = 1; }` crashes `tsc` from 5.0 to the
  nightly with `target: esnext` and `useDefineForClassFields: false`. The code is valid.
- **No. 158:** (E3) Since 7.0, a rest parameter in a `@callback` tag is not an array.
- **No. 159:** (E4) `verbatimModuleSyntax` with an unresolved type import crashes 5.6 to 7.0.
- **No. 160:** (E5) A nested pattern in a parameter property crashes the output of `.d.ts`
  files in 5.5 to 5.9.
- **No. 161:** (E6) A pattern in a parameter property crashes 5.0 to 5.9 with
  `useDefineForClassFields`.
- **No. 162:** (E7) `class K { #a = 1; #a = 2; }` crashes 6.0 and older with `target: es5`.
- **No. 163:** (E8) `export class {}` crashes 6.0 and older with `module: system`.
- **No. 164:** (E9) A static field that reads a property set in a `static` block crashes
  every tested version, 4.7 to the newest source, when `strictNullChecks` is off. The
  code is valid.
- **No. 165:** (E10) `/**comment-*/` makes the parser of 5.5 to 6.0 loop for ever. Known.
- **No. 166:** (E11) An `accessor` field in a `.js` file crashes 5.3 to 6.0 with
  `declaration`.
- **No. 167:** (E12) `@dec class {}` crashes 5.0 to 7.0. Known.
- **No. 168:** (E13) A decorator on a parameter of a private method crashes 5.0 to 6.0.
- **No. 169:** (E14) `@export default` crashes 5.0 to 6.0.
- **No. 170:** (E15) `for(function{throw}(` recurses for ever in 6.0 and older.

No. 160 and 162 stopped the compiler during the runs with RTI's checks. The normal
compiler crashes in the same way, so the checks were not needed to see them. Trying
random options and damaged files without RTI found the other crashes. RTI's checks
themselves found No. 137, 154 and 155.

- **No. 171:** (E16) A class in a loop shares its private fields and its static `this` with the
  classes of the other iterations, for ES2021 and older. The code runs without an error,
  but gives wrong values. Every tested version, 4.7 to the newest source.
- **No. 172:** (E17) `return (/* two lines */ x as any)` returns `undefined`, because the
  parentheses are removed with the assertion.
- **No. 173:** (E18) `-(-x as number)` becomes `--x`, which changes `x`.
- **No. 174:** (E19) `(class {} as any).f()` loses its parentheses and is a syntax error.
- **No. 175:** (E20) `for ((async as any) of list)` becomes a syntax error.
- **No. 176:** (E21) `super.x ??= value` in static code writes even when `x` has a value.
- **No. 177:** (E22) A computed key next to an object rest is converted to a string twice.
- **No. 178:** (E23) `const {...copy} = null` does not throw for ES2017 and older.
- **No. 179:** (E24) `new.target` is `undefined` in an async arrow function for ES2015 and ES2016.
- **No. 180:** (E25) An enum member with the value `-0` becomes `0`.
- **No. 181:** (E26) `-E.a` with a negative `const enum` member is a syntax error up to 6.0.
- **No. 182:** (E27) `(-x as number) ** 2` is a syntax error up to 6.0.
- **No. 183:** (E28) A class with a static private field in a loop head crashes up to 6.0.
- **No. 184:** (E29) `o?.a.#x.toFixed()` crashes for ES2019 and older.
- **No. 185:** (E30) `super.f?.()` in static code throws when `f` is missing. Known.
- **No. 186:** (E31) `for (this.#x of list)` does not work for ES2021 and older. Known.
- **No. 187:** (E32) A loop variable that is exported is not updated in CommonJS. Known.
- **No. 188:** (E33) `(a as any) = 2` does not update an exported `a` in CommonJS. Known.
- **No. 189:** (E34) `make().n! ??= 1` calls `make()` twice up to 7.0. Known.

None of these need RTI. They were found by running each program directly in Node, then
after compiling for each target, and comparing everything it printed. For casts and
other TypeScript syntax, the same program without them gives the expected result.
`ts2js` must avoid the same traps: removing a type must not join `-` and `-`, or let a
comment with a line break follow `return`.

The next ten were found on 2027-01-01 by checking other promises of `tsc`:

- **No. 190:** (E35) With nested `try`, the outer `catch` does not see an assignment from
  the inner one. `tsc` accepts wrong code and rejects correct cleanup code there.
- **No. 191:** (E36) After `x &&= x === 1`, `tsc` believes that `x` is falsy. Since 5.7.
- **No. 192:** (E37) `switch (true)` with `case user:` treats an object as falsy in `default`.
- **No. 193:** (E38) A `default` in the middle of `switch (true)` is narrowed by later cases,
  even when a case above falls through into it.
- **No. 194:** (E39) An object rest in a parameter default throws a `ReferenceError`. Only in
  TypeScript 7, and only for ES2017 and older.
- **No. 195:** (E40) `constructor(f = () => this)` gives a `.d.ts` that `tsc` rejects.
- **No. 196:** (E41) With `isolatedModules`, an incremental build keeps an old `.js` file.
- **No. 197:** (E42) `(x ?? 0) || x` loses falsy values up to 7.1. Known, fixed on `main`.
- **No. 198:** (E43) Nested loops with an object rest are a syntax error in TypeScript 7.
  Known.
- **No. 199:** (E44) `f["a b"] = 1` on an exported function is missing in the `.d.ts`.

The longest run checked 2% of the calls while compiling about 5400 files. It gave
37012 reports in 190 groups. All of them have one of the causes in No. 153, 155 and
156, or are fields that this run did not exclude.

### Running it

The TypeScript source is in `tmp/ext/typescript`. The normal build in
`tmp/tsrun/ref` is the reference. All commands use at most 8 threads.

```sh
node tmp/fuzz/all.mjs quick      # suite, parity, fuzzer and every 10th test file
node tmp/fuzz/all.mjs long       # everything, and every test file
```

Both compare with their last run. The parts also run alone:

```sh
node tmp/fuzz/tsproj.mjs js tmp/tsrun/js              # convert, 3 seconds
node tmp/fuzz/tssyntax.mjs tmp/tsrun/js               # does everything parse?
node tmp/fuzz/tsbehave.mjs tmp/tsrun/js               # same behaviour? 1 minute
node tmp/fuzz/tsparity.mjs tmp/tsrun/js               # .d.ts parity
node tmp/fuzz/cases.mjs tmp/tsrun/ref tmp/tsrun/js    # TypeScript's tests, 90 s
```

With checks, from a checkout that also contains pull request #347:

```sh
export RTI_ROOT=$PWD
node tmp/fuzz/tsproj.mjs rti tmp/tsrun/rti
RTI_STRICT=false sh tmp/fuzz/rti-cases.sh 50          # 8 processes, 50 seconds
node tmp/fuzz/reasons.mjs tmp/tsrun/call.json 20      # grouped by reason
node tmp/fuzz/roots.mjs tmp/tsrun/call.json           # grouped by field
```

`RTI_STRICT=true` also reports `null` and `undefined`. `RTI_LATE` lists fields that are
not checked, and `RTI_SAMPLE` sets the share of calls that are.

## Rerunning the comparison

The scripts are in `tmp/hunt/`, which is git-ignored, so they exist only in
this working copy. Move them into `test/` to keep them.

- `roundtrip.mjs`: transpiles a list of files and compares syntax trees.
- `gen-types.mjs` and `rti-types.mjs`: generate the type cases and run them
  through RTI. `tsc` runs on the same generated files.
- `tags.mjs`: runs the JSDoc tag statements in `tags/tags.mjs`.
- `min.mjs`: minimal cases for the syntax bugs.
- `instrumented.mjs`: removes RTI's calls and compares with the original.
- `sem.mjs`: runs small programs with and without RTI.
- `dts.mjs` and `ts2js.mjs`: types and behaviour of `ts2js`.
- `parsers.mjs`: compares the three type parsers.
- `wp/run.cjs`: webpack 5 builds.
- `report.mjs`: summarizes the round trip and type results.

## Checking `ts2js` through declarations

Comparing the text of `ts2js` output with TypeScript's own JavaScript says
little, because TypeScript drops the types and `ts2js` turns them into JSDoc.
Running both only shows that the behaviour matches. The useful question is
whether the JSDoc still carries the types, and `tsc` can answer it, since it
generates `.d.ts` files from both languages:

```
x.ts ----------------> tsc ----> declarations A
x.ts ----> ts2js ----> x.js ----> tsc ----> declarations B

A and B should describe the same types, and x.js should have no type errors.
```

How `tmp/hunt/dts.mjs` does it (run it with `node tmp/hunt/dts.mjs`):

1. Write each TypeScript snippet to a file, and its `ts2js` output to another.
2. Put all files into one `ts.createProgram` call with `declaration`,
   `emitDeclarationOnly`, `allowJs`, `checkJs` and `strict`.
3. Emit the declarations in memory. Print them again without comments and with
   uniform whitespace.
4. Compare the two texts, and collect the syntax and type errors of the
   JavaScript file.

Example, a class template that gets lost (No. 23):

```ts
// from the TypeScript
export class A<T> { v: T; constructor(v: T); get(): T; }
// from the ts2js output, plus the error "Cannot find name 'T'"
export class A { constructor(v: T); v: T; get(): T; }
```

What to know when reading the results:

- Type errors in the JavaScript file are the strongest signal. They need no
  comparison at all.
- The text comparison is too strict. Only 12 of 59 snippets were equal and free
  of errors, but many of the others mean the same. The differences were sorted
  by hand.
- Harmless differences: `const f: (a: number) => string` becomes
  `function f(a: number): string`, an interface becomes a type alias, a constant
  object becomes a namespace, and declarations or members change order.
- It does not check behaviour. `super()` order (No. 46), for example, only shows
  when the code runs, which is what `ts2js.mjs` is for.

To make it a permanent test:

- Compare meaning instead of text. For each export, let `tsc` check that type A
  is assignable to type B and the other way round. This should remove most
  harmless differences. `any` needs a separate check, because it is assignable
  in both directions. This variant has not been built or tried yet.
- Keep a list of known losses, so that only new ones fail.
- Use real TypeScript files as input as well as snippets.

## Open issues

All three reproduce on `main`.

- **No. 90:** **#346, renamed destructuring with a default:** `ReferenceError: a is not
  defined`. The same happens for nested patterns such as
  `{a: {b}} = {a: {b: 1}}`. PR #347 fixes both. Its test and lint steps pass;
  its code was not reviewed line by line.
- **No. 91:** **#280, `infer`:** `toSourceTS` in `src-transpiler/expandType.js` has no
  `InferType` case. It dumps the node and returns nothing, and the condition
  then fails closed, so valid values are rejected too. A smaller test case
  than the one in the issue is `Input extends (infer Element)[] ? Element : never`.
- **No. 92:** **#157, unique symbol keys:** `toSourceTS` has no `ComputedPropertyName` case
  either. The property is dropped, so `{[s]: 123}` and `{}` both pass for
  `{[s]: boolean}`. `tsc` rejects both.

The last two share a weakness: an unhandled type node prints a large dump and
returns `undefined`. The result then depends on the caller, so one case rejects
everything and the other accepts everything.

## Tests and tooling

- **No. 93:** **The editor specs are not part of `npm test`.** The 498 specs in
  `repl/ace-intellisense` run through `run-specs.mjs`, which no npm script or
  CI step calls. They pass on Node 22 but do not load on Node 18, the CI
  version, because `repl/package.json` has no `"type": "module"`. With that
  line added in a scratch copy, all 498 pass on Node 18. The effect of the
  line on the REPL itself was not tested.
- **No. 94:** **`npx tsc --noEmit` reports 43 errors**, although AGENTS.md recommends it.
  All are in two REPL samples: 7 in `repl/ace-intellisense/code/code-02.ts` and
  36 in `code-03.ts`. In `code-03.ts` line 82, for example, backslashes stand
  where template literal backticks belong. Either fix the samples or exclude
  them in `jsconfig.json`. The `src-*` folders have no type errors.
- **No. 95:** **Import attributes do not parse.** `import x from './x.json' with {type:
  'json'}` needs the `importAttributes` plugin in
  `src-transpiler/parserOptions.js`. The Stringifier must also emit the
  attributes: `ImportDeclaration` (`:1687`) ignores them today.
- **No. 96:** **The build has seven circular imports** in `src-runtime/`, reported by
  Rollup as warnings.
- **No. 97:** **`test_runtime.js` passes but prints a lot of noise**, including "Assertion
  failed: Current part and last part should be the same" four times. A real
  problem would be easy to miss.
- **No. 98:** **`tatus` is a stray file.** It is a saved, coloured `git diff`, committed in
  #257. Nothing refers to it, so it can be deleted.

## Dependencies

- **No. 99:** `npm audit` at the root reports 111 vulnerabilities: 9 critical, 39 high,
  59 moderate and 4 low. `npm audit --omit=dev` reports none, but this says little: the root package
  has only dev dependencies. The published packages (`plugin-*`, `repl`,
  `@runtime-type-inspector/*`) have their own lock files and were not audited.

## Not examined

`WATConverter.js`, the type panel and other UI code, the jsdoc template and
plugin, the `supported/` projects, real Rollup, Parcel and webpack 4 builds,
and performance beyond a few quick timings.

`ts2js` and the bundler plugins were tested with fixed examples, but not
fuzzed. Module tests from test262 were parsed and printed, not run. Sloppy mode
was not tested, because RTI parses every file as a module.

## Constructs that work

These gave the same result before and after transpiling: operator precedence
and parentheses, labels, `switch`, loops, optional chaining, logical
assignment, template strings, regular expressions, BigInt, private fields,
static blocks, getters and setters, array and object destructuring with rest,
default parameters, `new.target`, `import.meta`, dynamic import, `yield` and
`await` precedence, `export * as` and string export names.

Later passes found exceptions inside some of these groups:

- precedence and parentheses: bugs 1, 7 and 13, No. 118
- template strings: bug 6
- BigInt: No. 121, only for BigInt objects
- getters: No. 85, 117 and 120
- destructuring and default parameters: No. 90, 115, 122 and 123

## Typed TypeScript through `ts2js` and RTI

Found on 2027-01-01 on `support-ts`. Each program was compiled by `tsc`, converted by
`ts2js`, and converted again with RTI's checks, and all three versions were run. `tsc`
decides which calls are valid. All of these are open on `support-ts`.

### Valid code that is reported

- **No. 200:** **`K extends keyof T` rejects every key.** With
  `function get<T, K extends keyof T>(o: T, k: K)`, the call `get({a: 1}, 'a')` is reported
  as "not assignable to parameter of type keyof any". `T` is replaced by its constraint,
  not by the type of the argument. `(keyof T)[]` fails as well.
- **No. 201:** **Extra keys are reported for a generic parameter.** With
  `function f<T extends {a: number}>(o: T)`, `f({a: 1, b: 2})` is an "excess property".
  `tsc` allows it, because `T` becomes the type of the argument. Also with `T[]`.
- **No. 210:** `Partial`, `Required`, `Pick` and `N['b']` reject valid values if `N` is a name
  for `Record<'b', number>`. Close to No. 103. PR #347: fixed.
- **No. 213:** An overload drops parameters without a type. `function f(a); function f(a) {}`
  then reports `f(1)`.
- **No. 214:** `keyof any`, and `N['x']` or `keyof N` if `N` is `any`, reject everything.
- **No. 217:** `Record<string, any>` rejects functions, which `tsc` allows only for `any`.

### Wrong code that is not reported

- **No. 203:** **`null` passes for every optional parameter**, `p?: number` and
  `p: number = 1`. The default value is not used for `null`, so the function really gets
  `null`. Related to No. 72.
- **No. 204:** The type of a `this` parameter is never checked.
- **No. 211:** `{[key: string]: number}` accepts `[]` and functions, and
  `Record<string, number>` accepts `[]`.
- **No. 212:** `Record<'a', number>` accepts `new Date()`, although `a` is missing. Related to
  No. 70. PR #347: fixed.

### `ts2js` changes what the program does

- **No. 202:** **A field that uses a parameter property gets a wrong value.**
  `class C { double = this.n * 2; constructor(public n: number) {} }` gives `NaN`, because
  `ts2js` sets `n` after the fields. `tsc` sets it before them. For ES2022 and newer, `tsc`
  rejects this example, but the order of the keys still differs.
- **No. 205:** **A nested namespace in two blocks loses the first one.** After
  `namespace A.B { export const x = 1; } namespace A.B { export const y = 2; }`, `A.B.x`
  is `undefined`.
- **No. 206:** The second block of a namespace cannot use what the first one exports:
  `ReferenceError`. This is common in code that extends a class from the first block.
- **No. 207:** `import y = A.x` and `export import y = A.x` disappear, so `y` is not defined.
- **No. 208:** An enum member that refers to a computed one, `enum E {a = 'x'.length, b = a << 2}`,
  throws a `ReferenceError`. Constant members work.
- **No. 218:** An enum calls the function of a computed member twice. `enum E {a = f()}`
  becomes `{a: f(), [f()]: "a"}`. `tsc` calls `f` once.
- **No. 209:** `using` and `accessor` do not parse. Decorators (No. 51) are much more common.
- **No. 215:** `bigint` in a generic function prints `substituteType: @todo unhandled`. The
  check itself works.
- **No. 216:** `type A = -1[]` does not parse. `(-1)[]` does.

### How much was tested

- With constructs that have known bugs left out, 144237 calls gave 37 false reports, nearly
  all from No. 210. So ordinary types work well, and a few causes do most of the damage.
- In the same run, RTI changed the behaviour in 93 programs, every time by throwing on a
  `Symbol` (No. 101). That makes No. 101 more urgent than it looked.
- 12006 of TypeScript's own test files went through `ts2js`, and the final values of 7501
  were compared. 353 files that `tsc` accepts crash or differ. 140 of them need
  decorators, 28 `using` and 14 `accessor`. Some of the others are harmless, such as
  strict mode, random numbers and the text of a function.
- A generator function checks its arguments only when the first value is read.

`node tmp/fuzz/rtits/replay.mjs` runs one small case for each of these numbers, except 209
and 217, and prints "open" or "FIXED". Run it after each fix. `run.mjs SEED SECS` finds new
ones, `CLEAN=1` leaves out constructs with known bugs, `shrink.mjs` makes findings small,
and `conf.mjs` runs TypeScript's test files.

## How the code was checked for unneeded parts

`AGENTS.md` asks for essential complexity only. Instead of judging that by reading, every
piece that `support-ts` adds was removed once, and then the tests ran:

- 1367 removals: a statement, a `case`, one side of a condition or an entry of a list.
  425 of them went unnoticed by the test suite.
- The 301 in the transpiler then had to convert 5687 files of TypeScript's own source and
  test cases. 154 changed the output, so they are needed and only lacked a test.
- The others were read one by one. They were either accidental and removed, or needed in a
  rare case and covered by a new spec. 22 of 309 in the runtime still go unnoticed, for
  example early exits that only save time.
- A cut is only safe if nothing else changes. Old and new reported the same in 1600 random
  programs (23102 calls), and the same 49590 reports in the first 1.2 million checks inside
  the TypeScript compiler.
- A missing test is the most common reason for a piece that seems unneeded, not dead code.
- TypeScript's test cases often put several files into one. A name that is imported in one
  and declared in the other looks like a regression but is none.

`tmp/mut/list-run.mjs` lists the removals, `run.mjs 8 runtime` or `run.mjs 8 transpiler`
tries them, and `show.mjs` prints what went unnoticed. `diffold.mjs . ts` compares the
converted files with an older copy of the source. They need `tmp/bin` in the `PATH`.

## Where the work stands

State on 2027-01-01, for whoever continues:

- The branch `support-ts` holds all of this work, and since 2027-01-01 also the `main` with
  PR #347. The plan is to merge it as it is, and to fix No. 200 to 218 afterwards in
  small pull requests. It is not pushed, and there is no issue
  or pull request yet.
- The text for the pull request is `tmp/pr-support-ts.md`. It needs `Fixes #<id>` under
  the title once the issue exists.
- All steps of the plan for `support-ts` are done. Two checks were never run: converting
  each of TypeScript's own test files with `ts2js` and comparing the `.d.ts` output (their
  behaviour was compared), and
  `tmp/fuzz/all.mjs long` as one command.
- The next step is to write reports for errors of `tsc`, first E39 and E35. The full order
  is in `ERRORS-IN-TSC-ITSELF.md`, under "Which to report first".
- Unexplained results of the last run are in the same file, under "Open leads".
- `ts2js` does not have the errors E17 to E20, E27 and E34. It keeps the parentheses and
  turns each assertion into a comment. Checked with 12 small programs on 2027-01-01.
- All fuzzers, drafts and downloaded compilers are in `tmp/`, which git ignores. They
  exist only on this computer. Do not delete that folder.
- `tmp/merged` is a worktree with an older test merge of `support-ts` and pull request
  #347. It is no longer needed, since `support-ts` contains both, and must not be pushed.

## Suggested order

For the findings of 2027-01-01, in front of the older list:

- First No. 200 and 201, false reports in ordinary generic code, and No. 101, which throws
  inside the user's program.
- Then No. 202, 205, 206, 207, 208 and 218, where `ts2js` silently changes or breaks a program.
- Then No. 100 and 203, which hide real mistakes, and decorators (No. 51).
- Then the rest. No. 210 and 212 are fixed already, by PR #347.

The older list:

- Step 1: Silent wrong results: bugs 1, 6 and 10, and negative literals (No. 71).
  Also No. 100, 101, 115, 116, 117, 118 and 126. PR #347 fixes 115.
- Step 2: False reports in ordinary projects: bug 12. The branch `support-ts` fixes
  bug 11 and No. 138 to 142, which all hit ordinary code.
- Step 3: Bug 5. It breaks unrelated files, depending on build order.
- Step 4: Syntax errors and crashes: bugs 2, 3, 7, 8, 9 and 14. Most are small.
  Also No. 111, 119 to 122, 124 and 125. PR #347 fixes 122.
- Step 5: Done. PR #347 is merged. It fixes No. 53 to 57, 70, 90, 102, 115 and 122.
- Step 6: Plugins: bugs 15 and 16.
- Step 7: `ts2js`: class templates, overloads, quoted keys, `this` parameters and
  `super()` order first.
- Step 8: False alarms on common types: No. 58, 59,
  60, 61, 103 and 105, and bug 4. Then the wrong values of No. 104.
- Step 9: Add `roundtrip.mjs`, `instrumented.mjs` and `dts.mjs` as tests.
- Step 10: Run the editor specs in CI, and delete `tatus` (No. 93 and
  98).
- Step 11: #157, import attributes, bug 17, then #280, the largest piece of work.

After each fix, run `tmp/fuzz/replay.mjs` and `tmp/fuzz/test262.sh`. Findings not named
here are less urgent.

## Meta-insights: how to find bugs in RTI

What worked, what misled us, and why. These are not findings, so they have no
numbers.

### Let something else decide what is right

Every productive method had an independent judge. RTI's own fixtures only show
that the output has not changed, not that it is correct.

| Question | Judge |
|---|---|
| Does the program still behave the same? | The original program |
| Is a value allowed for a type? | `tsc --strict` |
| Does the syntax survive printing? | The syntax tree of the source |
| Does `ts2js` keep the types? | `.d.ts` files from both versions |
| Does odd JavaScript still work? | test262, whose tests check themselves |

For a compiler, compare what programs do, not what the output looks like. Let each program
print every read, write and call through a `Proxy`. Plain Node gives the expected
result. For casts, write the program twice, with and without them. This found E16 to E34,
which cause no error message, after 150000 compilations had only found crashes.

Two traps: `tsc` does not check types when any file has a syntax error, so remove such
files before trusting "no error". `transpileModule` never checks types, so confirm
each result with the real `tsc`.

### Use test suites that others already wrote

- test262 covers corners nobody thinks of, such as holes in patterns, escaped
  keywords and a computed `constructor`. Its tests contain their own checks, so
  they only have to run twice: plain, and through RTI.
- Run the plain version first and skip the test if it fails. That removes
  everything the Node version does not support.
- test262 contains almost no JSDoc, so on its own it tests the transpiler and
  hardly the type checks. Adding types to every function found No. 115.
- Changing existing tests is cheap: comments between tokens, extra parentheses
  and added types gave three more suites. More than 99% of the changed tests
  still passed without RTI.

### Known bugs hide other bugs

- One bug (2, the generator methods) caused about 3000 of 3401 failures and hid
  everything else in those files. Rough fixes in a scratch copy made the rest
  visible. This was the most useful step of the test262 pass.
- So fixing bugs is also a way to find bugs. Rerun everything after each fix.
- In random programs, create constructs with known bugs rarely, but not never.

### Shrink and group

- A failing random case is unreadable. Shrunk to `0 <- 0` or `- -1`, the cause is
  often obvious.
- The number of failures says little. Thousands can have one cause, and one
  cause can show up in many groups.
- Keep random seeds and the smallest cases, so that they can be replayed after
  a fix.

### Suspect the harness first

Several "bugs" were mistakes in the test scripts, and one script hid a real bug:

- Code was wrapped in a normal function, so `arguments` existed and No. 115
  stayed invisible. Run code as a real module, or in an arrow function.
- A new helper of PR #347 was not passed in, which looked like 2900 failures.
- The source text of functions differs by design, so do not compare it.
- Errors from another realm have a different `TypeError` class.

- Reports carry a copy of the value in which `undefined` is a text. Explaining a
  report with the copy pointed at the wrong field.
- A symbolic link made a probe load another checkout, which still had the bug.
- One global error, such as an unknown name in `types`, makes `tsc` skip all type
  checks. "No error" then means nothing. Use `types: []`, and include a file that must fail.
- RTI posts its reports with `postMessage` and does not print them. A harness that only
  watched `console.warn` counted 1834 missed errors that did not exist.
- A test value outside the declared type looks like a bug in the type checker.
- "No error" in a batch of 490 programs was wrong for some of them. Compile each
  finding alone.

Confirm every finding with a small separate program before writing it down, and
on the PR branch too.

### Ask a tool about each thing it promises

Each promise of `tsc` is a separate test, and each one found bugs that the others missed:

- **The type is true.** In `probe(n, x satisfies never)`, the error message names the type
  that `tsc` believes. Run the program and check that the real value fits.
- **The `.d.ts` says the same as the source.** Compile it, and assign each export's type
  to the other one in both directions.
- **An incremental build equals a clean build.** Edit random projects step by step.
- **The output does the same as the source**, in the JavaScript and in the Go version. The
  Go version has its own errors, such as No. 194.

### Speed

- Keep `tsc` loaded and check about 200 cases per program. That takes about 60 ms,
  while the first program took 250 ms.
- One process per shard is enough, since files and cases are independent. Limit
  V8's helper threads with `--v8-pool-size=1`, or the machine is overloaded.
- Check a random 2 to 3% of the calls instead of all. The checked compiler then
  finished 25 times more test files and found the same kinds of reports.
- Group reports by the field that is wrong, not by the function that noticed it.
  That turned 620 groups into 20 fields.
- The whole of test262 takes about 35 seconds in 20 processes, and one minute of
  fuzzing gives a useful result. Both are short enough to run after every fix.

### Where the bugs are

- Comments cause many of them: bugs 6 and 10, No. 116 and 126. A line break in the
  wrong place changes the meaning of `return`, `yield` and `throw`.
- Checks must not change the program. Reading a getter, throwing on a `Symbol`
  or using `arguments` all do (No. 85, 101, 115 and 117).
- Truthiness tests on types are dangerous, because `false`, `0` and `null` are valid
  there (No. 100, 122 and 143).
- Names are not unique. A cache or registry keyed by a name alone mixes up files
  (bugs 5 and 12, No. 132, 139 and 142).
- When the transpiler crashes, `addTypeChecks` returns the file unchecked and
  only logs the error. Tests should treat that as a failure.

## Ideas for finding more

- Run the test suites of popular packages on instrumented code.
- Load many files into one process in random order, to find leaks between files
  like bugs 5 and 12.
- Take types and values from TypeScript's own tests, starting with its JSDoc
  tests. Turn each assignment into an argument check and ask `tsc` directly. So far
  these tests only served as input for the converted compiler.
- Compare the `.d.ts` files of random TypeScript before and after `ts2js`.
- Fuzz the bundler plugins with small random projects.
- Compare `tsc --watch` and project references with a clean build.
- Compare source maps with the position of the code they point to.
- Put small deliberate bugs into RTI and see which ones its tests miss.
