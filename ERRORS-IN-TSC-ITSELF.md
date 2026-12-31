# Errors in tsc itself

Bugs in the TypeScript compiler that were found while converting it with `ts2js`
and running it with RuntimeTypeInspector. Last measured on 2026-12-31.

TypeScript exists twice today. 6.0.3 is the last release written in JavaScript. Its
source is in the branch `strada`, which has a few later fixes. From 7.0 on, the
compiler is written in Go, in the branch `main`.

- **`main` HEAD:** 4 bugs still fail (E1, E2, E3, E9). All have valid input, and no
  existing report was found.
- **6.0.3, the newest JavaScript version:** 12 bugs fail. No report was found for 9 of
  them, one is similar to a known report, and two are known (E10, E12).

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

The search for existing reports used GitHub's issue search and a web search. It
covered the messages and the main keywords, so an older report with other words may
have been missed.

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

A new bug gets the next number (E16), a case in `tsc-versions.mjs` with a control that
must pass, and a section in `tmp/errors-template.md`. Numbers are never reused.
