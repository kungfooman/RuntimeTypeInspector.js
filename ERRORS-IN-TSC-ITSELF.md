# Errors in tsc itself

Bugs in the TypeScript compiler that were found while converting it with `ts2js`
and running it with RuntimeTypeInspector. Last measured on 2026-12-31.

TypeScript exists twice today. 6.0.3 is the last release written in JavaScript. Its
source is in the branch `strada`, which has a few later fixes. From 7.0 on, the
compiler is written in Go, in the branch `main`.

- **`main` HEAD:** 19 bugs still fail. No report was found for 15 of them.
- **6.0.3, the newest JavaScript version:** 31 bugs fail. No report was found for
  22 of them.

E1 to E15 are crashes, endless loops and wrong types. E16 to E34 are mostly worse: `tsc`
reports no error, but the program it writes does something else than the source. The
exceptions are the crashes E28 and E29.

| | Bug | Input is valid | 6.0.3 | `strada` HEAD | 7.1.2 | `main` HEAD | All versions | Reported |
|---|---|---|---|---|---|---|---|---|
| E1 | Crash: decorated class with a static accessor | yes | **fails** | **fails** | **fails** | **fails** | since 5.0 | no |
| E2 | Rest parameter in `@overload` is not an array | yes | **fails** | **fails** | **fails** | **fails** | since 5.0 | no |
| E3 | Rest parameter in `@callback` is not an array | yes | ok | ok | **fails** | **fails** | since 7.0 | no |
| E4 | Crash: `verbatimModuleSyntax` and an unresolved type import | no | **fails** | **fails** | ok | ok | 5.6 to 7.0 | no |
| E5 | Crash: nested pattern in a parameter property, with `declaration` | no | ok | ok | ok | ok | 5.5 to 5.9 | no |
| E6 | Crash: pattern in a parameter property, with define semantics | no | ok | ok | ok | ok | 5.0 to 5.9 | no |
| E7 | Crash: invalid private name, target ES5 | no | **fails** | **fails** | n/a | n/a | up to 6.0 | no |
| E8 | Crash: exported class without a name, module System | no | **fails** | **fails** | n/a | n/a | up to 6.0 | no |
| E9 | Crash: static field reads a property set in a `static` block | yes | **fails** | **fails** | **fails** | **fails** | 4.7 or earlier | no |
| E10 | Endless loop: `/**` comment that ends in a hyphen | yes | **fails** | ok | ok | ok | 5.5 to 6.0 | [#63580](https://github.com/microsoft/TypeScript/issues/63580) |
| E11 | Crash: `accessor` field in a `.js` file, with `declaration` | yes | **fails** | **fails** | ok | ok | 5.3 to 6.0 | no |
| E12 | Crash: decorated class without a name | no | **fails** | **fails** | ok | ok | 5.0 to 7.0 | [#63962](https://github.com/microsoft/TypeScript/issues/63962) |
| E13 | Crash: decorator on a parameter of a private method | yes, see E13 | **fails** | **fails** | ok | ok | 5.0 to 6.0 | no |
| E14 | Crash: decorator before `export default` | no | **fails** | **fails** | ok | ok | 5.0 to 6.0 | similar: [#58924](https://github.com/microsoft/TypeScript/issues/58924) |
| E15 | Endless recursion: unfinished function in a `for` head | no | **fails** | **fails** | ok | ok | up to 6.0 | no |
| E16 | Class in a loop shares its private fields between iterations | yes | **fails** | **fails** | **fails** | **fails** | all tested | no |
| E17 | `return` with a comment and a type assertion returns `undefined` | yes | **fails** | **fails** | **fails** | **fails** | all tested | no |
| E18 | `-(-x as number)` becomes `--x` and changes the variable | yes | **fails** | **fails** | **fails** | **fails** | all tested | no |
| E19 | Class expression at the start of a statement loses its parentheses | yes | **fails** | **fails** | **fails** | **fails** | all tested | no |
| E20 | `for ((async as any) of ...)` becomes a syntax error | yes | **fails** | **fails** | **fails** | **fails** | all tested | no |
| E21 | `super.x ??= value` in a static block always writes | yes | **fails** | **fails** | **fails** | **fails** | all tested | no |
| E22 | Computed key next to an object rest is converted twice | yes | **fails** | **fails** | **fails** | **fails** | all tested | no |
| E23 | Object rest of `null` does not throw | yes | **fails** | **fails** | **fails** | **fails** | all tested | no |
| E24 | `new.target` in an async arrow function is `undefined` | yes | **fails** | **fails** | **fails** | **fails** | all tested | no |
| E25 | Enum member with the value `-0` becomes `0` | yes | **fails** | **fails** | **fails** | **fails** | all tested | no |
| E26 | Minus before a negative `const enum` member is a syntax error | yes | **fails** | **fails** | ok | ok | up to 6.0 | no |
| E27 | `(-x as number) ** 2` is a syntax error | yes | **fails** | **fails** | ok | ok | up to 6.0 | similar: [#65170](https://github.com/microsoft/TypeScript/issues/65170) |
| E28 | Crash: class with a static private field in a loop head | yes | **fails** | **fails** | ok | ok | up to 6.0 | no |
| E29 | Crash: private field after an optional chain | no | **fails** | **fails** | **fails** | **fails** | all tested | no |
| E30 | `super.f?.()` in static code throws when `f` is missing | yes | **fails** | **fails** | **fails** | **fails** | all tested | [#65640](https://github.com/microsoft/TypeScript/issues/65640) |
| E31 | `for (this.#x of ...)` is a syntax error or throws | yes | **fails** | **fails** | **fails** | **fails** | all tested | [#65413](https://github.com/microsoft/TypeScript/issues/65413) |
| E32 | CommonJS: a loop does not update an exported variable | yes | **fails** | **fails** | **fails** | **fails** | all tested | [#35881](https://github.com/microsoft/TypeScript/issues/35881) |
| E33 | CommonJS: assignment through an assertion does not update the export | yes | **fails** | **fails** | **fails** | **fails** | all tested | [#65683](https://github.com/microsoft/TypeScript/issues/65683) |
| E34 | `make().n! ??= 1` calls `make()` twice | yes | **fails** | **fails** | ok | ok | up to 7.0 | [#65287](https://github.com/microsoft/TypeScript/issues/65287) |

HEAD on 2026-12-31: `strada` is
[`b465fdb`](https://github.com/microsoft/TypeScript/commit/b465fdbfe175304d9b977da137b2c178ae1091d3)
(2026-07-27), `main` is
[`89f3317`](https://github.com/microsoft/TypeScript/commit/89f33179f4362995cc4a9d523e49493f52127b31)
(2026-12-23). Both were built from source. 7.0 removed the target ES5 and the module
format System.

For invalid input, the bug is that `tsc` stops with a stack trace instead of an
error message. We have not reported any of these yet. "Reported: no" means that a
search found nothing.

**Tested versions:** the last patch release of each minor version, one nightly, and
both HEADs:
4.7.4, 4.8.4, 4.9.5, 5.0.4, 5.1.6, 5.2.2, 5.3.3, 5.4.5, 5.5.4, 5.6.3, 5.7.3, 5.8.3,
5.9.3, 6.0.3, 7.0.2, 7.1.2, 7.2.0-dev.20261217.1.
Versions before 4.7 were not tested, so "4.7" as a start means "4.7 or earlier".
"n/a" means that the version does not have the feature or option.

## E1. Decorated class with a static accessor crashes

```ts
function dec(value: any, context: any): void {}
@dec class D { static accessor a = 1; }
```

Options: `target: esnext`, `useDefineForClassFields: false`.

```
panic: Debug failure. False expression: Undeclared private name for property declaration.
```

| Case | Versions |
|---|---|
| The example | 4.7 to 4.9: n/a, 5.0 to `main`: **fails** |
| `target: es2022` instead | 4.7 to 4.9: n/a, 5.0 to `main`: ok |
| `useDefineForClassFields: true` instead | 4.7 to 4.9: n/a, 5.0 to `main`: ok |
| Without `static` | 4.7 to 4.9: n/a, 5.0 to `main`: ok |
| Without `@dec` | 4.7 to 4.8: n/a, 4.9 to `main`: ok |
| With `experimentalDecorators` | 4.7 to 4.8: n/a, 4.9 to `main`: ok |

- **Where:** `transformPrivateFieldInitializer` in the class fields transform, called
  from `transformAutoAccessor`. The private field created for the accessor is not
  known there. Why it is missing has not been examined.
- **Workaround:** any of the changes in the table that is "ok".
- **Existing reports:** none for this case.
  [#64665](https://github.com/microsoft/TypeScript/issues/64665) has the same message,
  but comes from two private methods with one name. It fails up to 7.0 and is fixed
  in 7.1, where this case still crashes.
  [#58436](https://github.com/microsoft/TypeScript/issues/58436) covers other crashes
  with the same two options, fixed in 5.5.
- **Found by:** compiling TypeScript's own test files with random options, after
  cutting random pieces out of them.
- **INSIGHTS:** No. 157.

## E2. Rest parameter in an `@overload` tag is not an array

```js
/**
 * @overload
 * @param {string} first
 * @param {...string} rest
 * @returns {void}
 */
/**
 * @param {any} first
 * @param {...any} rest
 */
export function log(first, ...rest) {}
log("a", "b", "c");
```

Options: `allowJs`, `checkJs`, `strict`. The call is rejected:

```
5.0 to 6.0: error TS2769: No overload matches this call.
7.0:        error TS2370: A rest parameter must be of an array type.
```

| Case | Versions |
|---|---|
| `{...string}`: the call is accepted | 4.7 to 4.9: n/a, 5.0 to `main`: **fails** |
| `{...string}`: the `.d.ts` file has `...rest: string[]` | 4.7 to 4.9: n/a, 5.0 to `strada`: ok, 7.0 to `main`: **fails** |
| `{...string[]}`: the call is accepted | 4.7 to 4.9: n/a, 5.0 to 5.3: **fails**, 5.4 to `main`: ok |
| `{...string[]}`: the `.d.ts` file has `...rest: string[]` | 4.7 to 4.9: n/a, 5.0 to `strada`: **fails**, 7.0 to `main`: ok |

- **Where:** `getTypeFromJSDocVariadicType` in `src/compiler/checker.ts` (5.9.3). It
  knows `@callback`, but not `@overload`.
- **In 7.x:** its list of changes says that `{...string}` now means exactly `string[]`.
  In these two tags the compiler still reads `string`.
- **Workaround:** `{...string[]}`. The checker accepts it from 5.4 on. Before 7.0, the
  `.d.ts` file then has `string[][]`.
- **Fix:** three lines for 5.9.3, tested on 12375 files of TypeScript's own tests
  without a difference. There is no fix for 7.x yet.
- **Existing reports:** none found.
  [#59773](https://github.com/microsoft/TypeScript/issues/59773) is related: a tuple as
  rest parameter in `@overload`.
- **Found by:** running the converted compiler with RTI's checks.
- **INSIGHTS:** No. 154.

## E3. Rest parameter in a `@callback` tag is not an array

```js
/**
 * @callback Log
 * @param {...string} rest
 * @returns {void}
 */
/** @type {Log} */
export const log = () => {};
log("a", "b");
```

Options: `allowJs`, `checkJs`, `strict`.

```
error TS2370: A rest parameter must be of an array type.
error TS2345: Argument of type '["a", "b"]' is not assignable to parameter of type 'string'.
```

| Case | Versions |
|---|---|
| `{...string}` | 4.7 to `strada`: ok, 7.0 to `main`: **fails** |
| `{...string[]}`, which means `string[][]` before 7.0 | 4.7 to `strada`: **fails**, 7.0 to `main`: ok |

- **Effect:** no spelling works both before and after 7.0.
- **Open question:** 7.0 changed JSDoc on purpose in many places. This change
  contradicts its own list, see E2, but the list does not mention `@callback`.
- **Existing reports:** none found.
- **Found by:** testing E2 on newer versions.
- **INSIGHTS:** No. 158.

## E4. `verbatimModuleSyntax` with an unresolved type import crashes

```ts
import type { A } from './z';
type A = 0;
export { A };
```

Options: `module: es2015`, `moduleResolution: bundler`, `verbatimModuleSyntax: true`.
The file `z` does not exist. Expected: error TS2307, cannot find the module.

```
TypeError: Cannot read properties of undefined (reading 'resolvedPath')
```

| Case | Versions |
|---|---|
| The example | 4.7 to 4.9: n/a, 5.0 to 5.5: ok, 5.6 to 7.0: **fails**, 7.1 to `main`: ok |
| `isolatedModules` instead | 4.7 to `strada`: ok, 7.0 to `main`: n/a |
| Neither option | 4.7 to `strada`: ok, 7.0 to `main`: n/a |

- **Where:** `checkAliasSymbol` in `src/compiler/checker.ts`. It asks for the source file
  of a declaration that does not exist.
- **Existing reports:** none found.
- **Found by:** random options on TypeScript's own test files.
- **INSIGHTS:** No. 159.

## E5. Nested pattern in a parameter property crashes with `declaration`

```ts
class C { constructor(public [{ x }]: any) {} }
```

Option: `declaration: true`. Expected: error TS1187, a parameter property may not be
declared using a binding pattern.

```
TypeError: Cannot read properties of undefined (reading 'id')
```

| Case | Versions |
|---|---|
| The example | 4.7 to 5.4: ok, 5.5 to 5.9: **fails**, 6.0 to `main`: ok |
| `public [x]`, not nested | 4.7 to `main`: ok |

- **Where:** `serializeTypeOfDeclaration` passes a missing symbol to `getSymbolId`.
- **Existing reports:** none found.
- **Found by:** compiling TypeScript's own test files with RTI's checks.
- **INSIGHTS:** No. 160.

## E6. Pattern in a parameter property crashes with define semantics

```ts
class C { constructor(public { a }: any) {} }
```

Options: `target: es2015`, `useDefineForClassFields: true`. Expected: error TS1187.

```
Debug Failure. Unhandled SyntaxKind: ObjectBindingPattern.
```

| Case | Versions |
|---|---|
| The example | 4.7 to 4.9: ok, 5.0 to 5.9: **fails**, 6.0 to `main`: ok |
| `target: es2022`, without the other option | 4.7 to `main`: ok |
| `useDefineForClassFields: false` | 4.7 to `main`: ok |

- **Where:** the printer. It gets a pattern where an expression belongs.
- **Existing reports:** none found.
- **Found by:** random options on TypeScript's own test files.
- **INSIGHTS:** No. 161.

## E7. Invalid private names crash with target ES5

```ts
class K { #a = 1; #a = 2; }
```

Option: `target: es5`. The smallest input is the 8 characters `class{##`. Expected: error
TS2300, duplicate identifier.

```
Debug Failure. Node PropertyDeclaration was unexpected.
```

| Case | Versions |
|---|---|
| The example | 4.7 to `strada`: **fails**, 7.0 to `main`: n/a |
| `class K { ## }` | 4.7 to `strada`: **fails**, 7.0 to `main`: n/a |
| `class K { #constructor = 1; }` | 4.7 to `strada`: **fails**, 7.0 to `main`: n/a |
| Two getters named `#a` | 4.7 to `strada`: **fails**, 7.0 to `main`: n/a |
| `target: es2015` | 4.7 to `main`: ok |

- **Where:** `transformPrivateFieldInitializer` in `classFields.ts` leaves an invalid field
  as it is. The ES2015 transform runs later and does not know fields.
- **Existing reports:** none found.
- **Found by:** compiling TypeScript's own test files with RTI's checks.
- **INSIGHTS:** No. 162.

## E8. Exported class without a name crashes with module System

```ts
export class {}
```

Options: `target: es2015`, `module: system`. Expected: error TS1211, a class declaration
must have a name.

```
TypeError: Cannot read properties of undefined (reading 'kind')
```

| Case | Versions |
|---|---|
| The example | 4.7 to `strada`: **fails**, 7.0 to `main`: n/a |
| `module: commonjs` | 4.7 to `main`: ok |

- **Where:** `appendExportsOfHoistedDeclaration` in `system.ts` uses `decl.name!`. The name
  is missing here.
- **Existing reports:** none found.
- **Found by:** random options on TypeScript's own test files.
- **INSIGHTS:** No. 163.

## E9. Static field that reads a property set in a static block crashes

```ts
class C {
  static x: number;
  static { this.x = 1; }
  static y = this.x;
}
```

Option: `strictNullChecks: false`, or `strict: false`.

```
Debug Failure. False expression.
    at getOptionalType
    at isPropertyInitializedInStaticBlocks
```

| Case | Versions |
|---|---|
| The example | 4.7 to `main`: **fails** |
| With `static accessor x` | 4.7 to 4.8: n/a, 4.9 to `main`: **fails** |
| `strictNullChecks: true` | 4.7 to `main`: ok |
| `static y = C.x` | 4.7 to `main`: ok |
| `static x = 0` | 4.7 to `main`: ok |

- **Where:** `isPropertyInitializedInStaticBlocks` in `src/compiler/checker.ts` calls
  `getOptionalType`, which starts with `Debug.assert(strictNullChecks)`. Nothing before
  the call makes sure that the option is on. The Go version has the same two
  functions (`checker.go`, lines 5085 and 19177).
- **Workaround:** read the property as `C.x`, or give it a value.
- **Existing reports:** none found.
- **Found by:** random options on TypeScript's own test files, on 6.0.3.
- **INSIGHTS:** No. 164.

## E10. A comment that ends in a hyphen loops for ever

```js
/**comment-*/
const x = 1;
```

Option: `allowJs`. `tsc` never ends. For `.ts` files `tsc` skips such comments, but
programs that call `ts.createSourceFile`, such as linters, hang there too.

| Case | Versions |
|---|---|
| The example | 4.7 to 5.4: ok, 5.5 to 6.0: **fails**, `strada` to `main`: ok |
| `/** comment - */` | 4.7 to `main`: ok |
| `/**comment*/` | 4.7 to `main`: ok |

- **Where:** `scanJsDocToken` in `src/compiler/scanner.ts`. The loop condition lacks a pair of parentheses.
- **Existing reports:** [#63580](https://github.com/microsoft/TypeScript/issues/63580),
  fixed in [#63581](https://github.com/microsoft/TypeScript/pull/63581) on 2026-06-25.
  No JavaScript release contains the fix: 6.0.3 is from April.
- **Found by:** random damage to TypeScript's own test files.
- **INSIGHTS:** No. 165.

## E11. Accessor field in a JavaScript file crashes with `declaration`

```js
class C {
  accessor p;
  constructor() {
    this.p = 1;
  }
}
```

Options: `allowJs`, `declaration: true`, `target: es2022`.

```
Debug Failure. False expression.
    at serializePropertySymbol
```

| Case | Versions |
|---|---|
| The example | 4.7 to 4.8: n/a, 4.9 to 5.2: ok, 5.3 to `strada`: **fails**, 7.0 to `main`: ok |
| Without `accessor` | 4.7 to `main`: ok |
| Without `declaration` | 4.7 to 4.8: n/a, 4.9 to `main`: ok |

- **Existing reports:** none found.
- **Found by:** random options on TypeScript's own test files, on 6.0.3.
- **INSIGHTS:** No. 166.

## E12. Decorated class without a name crashes

```ts
declare const dec: any;
@dec class {}
```

Option: `target: es2020`. Expected: error TS1211, a class declaration must have a name.

```
Debug Failure. A class declaration that is not a default export must have a name.
```

| Case | Versions |
|---|---|
| The example | 4.7 to 4.9: n/a, 5.0 to 7.0: **fails**, 7.1 to `main`: ok |
| With a name | 4.7 to 4.9: n/a, 5.0 to `main`: ok |

- **Existing reports:** [#63962](https://github.com/microsoft/TypeScript/issues/63962),
  fixed in 7.1.
- **Found by:** random damage to TypeScript's own test files.
- **INSIGHTS:** No. 167.

## E13. Decorator on a parameter of a private method crashes

```ts
function dec(target: any, key: any, index: number): void {}
class C { #m(@dec x: any) {} }
```

Options: `target: es2022`, `experimentalDecorators: true`.

```
Debug Failure. Unsupported property name.
    at getClassElementPropertyKeyType
```

| Case | Versions |
|---|---|
| The example | 4.7 to 4.9: ok, 5.0 to `strada`: **fails**, 7.0 to `main`: ok |
| Method that is not private | 4.7 to `main`: ok |

- **Valid input?** 4.7 to 4.9 and 7.x accept the code without an error.
- **Existing reports:** none found.
- **Found by:** random damage to TypeScript's own test files.
- **INSIGHTS:** No. 168.

## E14. Decorator before `export default` crashes

```ts
@export default
```

No options are needed. Expected: a syntax error.

```
Debug Failure. Use `modifierVisitor` instead.
```

| Case | Versions |
|---|---|
| The example | 4.7 to 4.9: ok, 5.0 to `strada`: **fails**, 7.0 to `main`: ok |

- **Existing reports:** [#58924](https://github.com/microsoft/TypeScript/issues/58924) is
  open and has the same message for other input.
- **Found by:** random damage to TypeScript's own test files.
- **INSIGHTS:** No. 169.

## E15. Unfinished function in a `for` head recurses for ever

```ts
for(function{throw}(
```

No options are needed. Expected: a syntax error.

```
RangeError: Maximum call stack size exceeded
    at isReachableFlowNodeWorker
```

| Case | Versions |
|---|---|
| The example | 4.7 to `strada`: **fails**, 7.0 to `main`: ok |

- **Existing reports:** none found.
- **Found by:** random damage to TypeScript's own test files.
- **INSIGHTS:** No. 170.

## E16. Class in a loop shares its private fields between iterations

```ts
const list = [];
for (const i of [0, 1, 2]) {
  class K {
    static #p = i;
    static get() { return K.#p; }
  }
  list.push(K);
}
console.log(list.map((k) => k.get()));
```

Expected `[0, 1, 2]`, but the output for ES2021 and older prints `[2, 2, 2]`. There is no
error. The helper variables `_K_p` and `_a` are declared once, outside of the loop, so
every class uses the ones of the last iteration.

The same cause has other effects: with `#p` or `#m()` on instances, older objects throw a
`TypeError`, `#p in other` answers `true` for an object of another class, and
`static g = () => this.n` returns the value of the last class. No private name is needed
for that one.

| Case | Versions |
|---|---|
| The example | 4.7 to `main`: **fails** |
| Private field on instances | 4.7 to `main`: **fails** |
| Private method | 4.7 to `main`: **fails** |
| `#p in o` | 4.7 to `main`: **fails** |
| `static g = () => this.n` | 4.7 to `main`: **fails** |
| `const K = class { ... }` in the loop | 4.7 to `main`: **fails** |
| `list.push(class K { ... })` | 4.7 to 5.1: **fails**, 5.2 to `main`: ok |
| `target: es2022` | 4.7 to `main`: ok |
| In a callback instead of a loop | 4.7 to `main`: ok |

- **Workaround:** `target: es2022`, or create the class in a function that the loop calls.
- **Existing reports:** none found for `tsc`. Babel, SWC and oxc had the same bug.
- **INSIGHTS:** No. 171.

## E17. `return` with a comment and a type assertion returns `undefined`

```ts
function f() {
  return (/* first line
    second line */ value() as any);
}
```

The assertion is removed together with the parentheses. The comment has a line break, so
JavaScript ends the statement after `return`. `value()` is never called:

```js
return /* first line
  second line */ value();
```

`yield` gives `undefined` in the same way, and `throw` becomes a syntax error.

| Case | Versions |
|---|---|
| The example | 4.7 to `main`: **fails** |
| `return <any>/* ... */ value()` | 4.7 to `main`: **fails** |
| `throw` | 4.7 to `main`: **fails** |
| `yield` | 4.7 to `main`: **fails** |
| Comment without a line break | 4.7 to `main`: ok |
| `//` comment | 4.7 to `main`: ok |
| No assertion | 4.7 to `main`: ok |

- **Where:** `parenthesizeExpressionForNoAsi` in the emitter handles `//` comments. Comments
  with `/* */` that contain a line break seem to be missing there.
- **Workaround:** put the comment above the `return`.
- **Existing reports:** none found.
- **INSIGHTS:** No. 172.

## E18. `-(-x as number)` becomes `--x` and changes the variable

```ts
let x = 3;
console.log(-(-x as number)); // expected 3, prints 2
console.log(x);               // expected 3, prints 2
```

The output is `--x`. `+(+x as number)` becomes `++x`. With a number instead of a variable,
such as `-(-1 as number)`, the output `--1` is a syntax error.

| Case | Versions |
|---|---|
| The example | 4.7 to `main`: **fails** |
| `+(+x as number)` | 4.7 to `main`: **fails** |
| `-(-1 as number)` | 4.7 to `main`: **fails** |
| `-(-x)` | 4.7 to `main`: ok |

- **Workaround:** leave out the assertion, or write `0 - x`.
- **Existing reports:** none found.
- **INSIGHTS:** No. 173.

## E19. Class expression at the start of a statement loses its parentheses

```ts
(class { static f() {} } as any).f();
```

The output starts with `class {`, which JavaScript reads as a declaration without a name:
a syntax error. The same with `function` instead of `class` is correct.

| Case | Versions |
|---|---|
| The example | 4.7 to `main`: **fails** |
| `(function () {} as any)()` | 4.7 to `main`: ok |

- **Workaround:** put the class into a variable first.
- **Existing reports:** none found.
- **INSIGHTS:** No. 174.

## E20. `for ((async as any) of ...)` becomes a syntax error

```ts
let async: any;
for ((async as any) of [1]) {}
```

The output is `for (async of [1])`, which JavaScript does not allow. The same happens with
`async!`. Rare, because the variable has to be called `async`.

| Case | Versions |
|---|---|
| The example | 4.7 to `main`: **fails** |

- **Workaround:** another name.
- **Existing reports:** none found.
- **INSIGHTS:** No. 175.

## E21. `super.x ??= value` in a static block always writes

```ts
class A { static x = 6; }
class B extends A { static { super.x ??= compute(); } }
console.log(Object.keys(B)); // expected [], prints ["x"]
```

`compute()` is correctly not called, but `B` still gets an own property `x`, with the value
of `A.x`. Later changes of `A.x` are then not seen in `B`. The same with `||=`.

| Case | Versions |
|---|---|
| The example | 4.7 to `main`: **fails** |
| `super.x ||= value` | 4.7 to `main`: **fails** |
| `target: es2022` | 4.7 to `main`: ok |

- **Workaround:** `target: es2022`, or `if (super.x == null) super.x = compute();`.
- **Existing reports:** none found. [#65640](https://github.com/microsoft/TypeScript/issues/65640) is about `super` in static code too, but not
  about this.
- **INSIGHTS:** No. 176.

## E22. Computed key next to an object rest is converted twice

```ts
const key: any = {toString() { console.log('called'); return 'q'; }};
const {[key]: a, ...rest} = {q: 1, w: 2} as any; // prints "called" twice
```

Only visible when the conversion of the key to a string has a side effect.

| Case | Versions |
|---|---|
| The example, `target: es2015` | 4.7 to `main`: **fails** |
| `target: es2020` | 4.7 to `main`: ok |

- **Existing reports:** none found.
- **INSIGHTS:** No. 177.

## E23. Object rest of `null` does not throw

```ts
const {...copy} = null as any; // must throw a TypeError
```

The helper `__rest` returns `{}` for `null` and `undefined`.

| Case | Versions |
|---|---|
| The example, `target: es2015` | 4.7 to `main`: **fails** |
| `target: es2020` | 4.7 to `main`: ok |

- **Existing reports:** none found. It may be a known limit of the helper.
- **INSIGHTS:** No. 178.

## E24. `new.target` in an async arrow function is `undefined`

```ts
class A {
  constructor() {
    (async () => new.target)().then((t) => console.log(t === A)); // expected true, prints false
  }
}
new A();
```

For ES2015 and ES2016 the body moves into a generator function, which has its own
`new.target`. `this` and `arguments` are handled there, but `new.target` is not.

| Case | Versions |
|---|---|
| The example, `target: es2015` | 4.7 to `main`: **fails** |
| `target: es2020` | 4.7 to `main`: ok |

- **Workaround:** `const target = new.target;` in the constructor.
- **Existing reports:** none found.
- **INSIGHTS:** No. 179.

## E25. Enum member with the value `-0` becomes `0`

```ts
enum E { z = -0 }
console.log(1 / E.z); // expected -Infinity, prints Infinity
```

Minor.

| Case | Versions |
|---|---|
| The example | 4.7 to `main`: **fails** |
| `const enum` | 4.7 to `main`: **fails** |

- **Existing reports:** none found.
- **INSIGHTS:** No. 180.

## E26. Minus before a negative `const enum` member is a syntax error

```ts
const enum E { a = -1 }
console.log(-E.a);
```

The output is `--1 /* E.a */`. `E.a ** 2` becomes `-1 /* E.a */ ** 2`, also a syntax error.

| Case | Versions |
|---|---|
| The example | 4.7 to `strada`: **fails**, 7.0 to `main`: ok |
| `E.a ** 2` | 4.7 to `strada`: **fails**, 7.0 to `main`: ok |
| `E.a ** 2`, `target: es2015` | 4.7 to `main`: ok |

- **Workaround:** `0 - E.a`, or a normal `enum`.
- **Existing reports:** none found for `tsc`. Bun had the `**` case.
- **INSIGHTS:** No. 181.

## E27. `(-x as number) ** 2` is a syntax error

```ts
let x = 3;
console.log((-x as number) ** 2);
```

The output is `-x ** 2`, which JavaScript does not allow. [#65170](https://github.com/microsoft/TypeScript/issues/65170) is about the same input
without parentheses.

| Case | Versions |
|---|---|
| The example | 4.7 to `strada`: **fails**, 7.0 to `main`: ok |
| `target: es2015` | 4.7 to `main`: ok |

- **Workaround:** `((-x)) ** 2` without the assertion.
- **INSIGHTS:** No. 182.

## E28. Crash: class with a static private field in a loop head

```ts
for (const K = class { static #p = 5; static g() { return this.#p; } }; ; ) { break; }
```

```
Debug Failure. False expression: Cannot add a block scoped variable outside of an iteration body.
```

| Case | Versions |
|---|---|
| The example | 4.7 to `strada`: **fails**, 7.0 to `main`: ok |
| `target: es2022` | 4.7 to `main`: ok |

- **Workaround:** create the class before the loop.
- **Existing reports:** none found.
- **INSIGHTS:** No. 183.

## E29. Crash: private field after an optional chain

```ts
class A { #x = 2; g(o?: {a: A}) { return o?.a.#x.toFixed(1); } }
```

The code is valid JavaScript, but `tsc` rejects it with TS18030 ([#42734](https://github.com/microsoft/TypeScript/issues/42734)). After that error it
still writes the output, and crashes:

```
panic: Unhandled case in Node.QuestionDotToken: KindIdentifier
```

| Case | Versions |
|---|---|
| The example, `target: es2019` | 4.7 to `main`: **fails** |
| `target: es2022` | 4.7 to 5.6: ok, 5.7 to `strada`: **fails**, 7.0 to `main`: ok |
| `o?.a.#x` alone, `target: es2019` | 4.7 to `main`: n/a |
| `o?.a.#x` alone, `target: es2022` | 4.7 to 5.6: ok, 5.7 to `strada`: **fails**, 7.0 to `main`: ok |

- **Existing reports:** none found for the crash. The open pull request [#65743](https://github.com/microsoft/TypeScript/issues/65743) allows the
  syntax and would probably fix it.
- **INSIGHTS:** No. 184.

## E30. `super.f?.()` in static code throws when `f` is missing

```ts
class A { static f?: () => void; }
class B extends A { static s = super.f?.(); }
```

Throws a `TypeError` instead of giving `undefined`.

| Case | Versions |
|---|---|
| The example | 4.7 to `main`: **fails** |
| `target: es2022` | 4.7 to `main`: ok |

- **Existing reports:** described in the pull request [#65687](https://github.com/microsoft/TypeScript/issues/65687) for [#65640](https://github.com/microsoft/TypeScript/issues/65640).
- **INSIGHTS:** No. 185.

## E31. `for (this.#x of ...)` is a syntax error or throws

```ts
class A { #x = 1; g() { for (this.#x of [7, 8]); return this.#x; } }
```

The loop variable becomes a call of the read helper.

| Case | Versions |
|---|---|
| The example | 4.7 to `main`: **fails** |
| `target: es2022` | 4.7 to `main`: ok |

- **Existing reports:** [#65413](https://github.com/microsoft/TypeScript/issues/65413), open.
- **INSIGHTS:** No. 186.

## E32. CommonJS: a loop does not update an exported variable

```ts
let a = 1;
export {a};
for (a of [5]);  // a is 5, but exports.a is still 1
```

| Case | Versions |
|---|---|
| The example | 4.7 to `main`: **fails** |
| `for (a in ...)` | 4.7 to `main`: **fails** |
| `for ([a] of ...)` | 4.7 to `main`: **fails** |
| `export let a` instead of `export {a}` | 4.7 to `main`: ok |

- **Existing reports:** [#35881](https://github.com/microsoft/TypeScript/issues/35881), open since 2019.
- **INSIGHTS:** No. 187.

## E33. CommonJS: assignment through an assertion does not update the export

```ts
let a: any = 1;
export {a};
(a as any) = 2;  // a is 2, but exports.a is still 1
```

| Case | Versions |
|---|---|
| The example | 4.7 to `main`: **fails** |
| `a!++` | 4.7 to `main`: **fails** |
| `[a!] = [5]` | 4.7 to `main`: **fails** |
| `export let a` instead of `export {a}` | 4.7 to `main`: ok |

- **Existing reports:** [#65683](https://github.com/microsoft/TypeScript/issues/65683), open.
- **INSIGHTS:** No. 188.

## E34. `make().n! ??= 1` calls `make()` twice

```ts
const list: any[] = [null, null];
let i = 0;
list[i++]! ??= 5; // expected i = 1 and [5, null], but i = 2 and [null, 5]
```

Also with `as`, and with `**=` for ES2015.

| Case | Versions |
|---|---|
| The example, `target: es2020` | 4.7 to 7.0: **fails**, 7.1 to `main`: ok |
| `(list[i++] as any) **= 2`, `target: es2015` | 4.7 to 7.0: **fails**, 7.1 to `main`: ok |
| The example, `target: es2021` | 4.7 to `main`: ok |

- **Existing reports:** [#65287](https://github.com/microsoft/TypeScript/issues/65287), fixed in 7.1.
- **INSIGHTS:** No. 189.

## Without a visible effect

These are wrong types in the compiler's own source. The code copes with them.

- `nextToken` in `src/compiler/parser.ts` passes `currentToken` to `isKeyword` before
  it has a value (INSIGHTS No. 137). The same call is in the releases 4.7, 4.9, 5.0,
  5.5 and 6.0.
- About 20 fields are declared as always present, but are `undefined` for a while or
  for ever, such as `EmitNode.flags` (No. 155). Only examined in 5.9.3.

## How much was tested

| Version | Runs | Crashes found |
|---|---|---|
| 5.9.3 | 76572 compilations of TypeScript's own test files with random options | E4 to E8 |
| 6.0.3 | 6192 compilations with random options | E7, E9, E11 |
| 6.0.3 | 23977 compilations with random options and damaged files | E7, E10 to E15 |
| 7.1.2 | 14437 compilations with random options | none |
| 7.1.2 | 30937 compilations with random options and damaged files | E1 |
| `main` HEAD | 6187 compilations with random options and damaged files | none |

For E16 to E34, small programs were run directly in Node 18 and after compiling, and
everything that they printed was compared:

| Compiler | Programs | Targets |
|---|---|---|
| 6.0.3 and `main` HEAD | about 320 written by hand | ES2015 to ESNext |
| 6.0.3 | about 20500 random ones | ES2015, ES2016, ES2018, ES2021, ESNext |

For TypeScript syntax, a second program in plain JavaScript with the same meaning gave the
expected result. Known limits of the target ES5 were not counted. The random programs did
not run on `main`.

The search for existing reports used GitHub's issue search and a web search. It
covered the messages and the main keywords, so an older report with other words may
have been missed.

## Which to report first

Nothing has been reported upstream yet, and no fix has been written.

- **First E16, E17 and E18.** They are short, valid code, they fail in every tested
  version, and the result is silently wrong.
- **Then E9 and E1.** They crash on valid code. The cause of E9 is known.
- **Then E21, E19, E2 and E3.** There is a draft for E2 in `tmp/typescript-pr.md`, but it
  only covers 5.9.3. `main` is written in Go, so a fix needs a Go version.
- **E20, E22, E23 and E25** are real, but unlikely to matter in normal code.
- **E4 to E8, E11 to E15 and E26 to E28** no longer fail in Go, so a report only helps if
  the JavaScript version still gets fixes.

Search again before posting. Since November 2026 somebody else reports bugs from a
similar fuzzer ([#65640](https://github.com/microsoft/TypeScript/issues/65640), [#65643](https://github.com/microsoft/TypeScript/issues/65643), [#65683](https://github.com/microsoft/TypeScript/issues/65683)), so new reports can overlap. Some of our searches
for E18, E19, E22, E25 and E26 were cut off by GitHub's rate limit. The newest 1000 issues
and pull requests, back to 2026-10-28, were compared as a whole.

**Not tested yet:** the random programs on Go, `using` and decorators at ESNext (Node 18
cannot run them), JSX, `.d.ts` output, and source maps.

## Checking the versions again

The scripts are in `tmp/fuzz/`, which is git-ignored.

```sh
curl -s https://registry.npmjs.org/typescript > tmp/ext/ts-versions/index.json
node tmp/fuzz/tsc-fetch.mjs                       # newest patch releases and nightly
node tmp/fuzz/tsc-versions.mjs                    # all cases, about 2 minutes
node tmp/fuzz/tsc-versions.mjs '^6'               # only cases that start with 6
node tmp/fuzz/native-crashes.mjs 7.1.2 31 5       # seed 31, every 5th test file
node tmp/fuzz/native-crashes.mjs 7.1.2 31 5 damage
CRASH_DAMAGE=1 node tmp/fuzz/crashes.mjs tmp/tsrun/js603 1 300    # the same for 6.0.3
python3 tmp/errors-doc.py                         # writes the tables of this file
```

The scripts for E16 to E34 are in `tmp/fuzz/emit/`: `batch.mjs` compares programs from a
text file, and `gen.mjs` writes random ones and shrinks them.

```sh
COMPILERS=6.0.3,HEAD node tmp/fuzz/emit/batch.mjs tmp/fuzz/emit/v1.txt
bash tmp/fuzz/emit/many.sh 1 9000 tmp/fuzz/emit/new.jsonl 45
node tmp/fuzz/emit/show.mjs tmp/fuzz/emit/new.jsonl
```

Run `errors-doc.py` in the worktree `tmp/merged`, because it writes to `../../`. Do not run
`errors-add-emit.py` again: it rebuilds the template from an older copy.

A new bug gets the next number (E35), a case in `tsc-versions.mjs` with a control that
must pass, and a section in `tmp/errors-template.md`. Numbers are never reused.
