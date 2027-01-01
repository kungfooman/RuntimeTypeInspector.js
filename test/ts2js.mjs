import {ts2js} from '../src-transpiler/ts2js.js';
/**
 * @typedef {Object} TSTestCase
 * @property {string} input - TypeScript code.
 * @property {string} output - Expected JavaScript + JSDoc output.
 */
/** @type {TSTestCase[]} */
const tests = [
  {
    input: `
export function sum(nums: number[], opts?: {start?: number}): number {
  return nums.reduce((a, b) => a + b, opts?.start ?? 0);
}`,
    output: `
/**
 * @param {number[]} nums
 * @param {{start?: number}} [opts]
 * @returns {number}
 */
export function sum(nums, opts) {
  return nums.reduce((a, b) => a + b, opts?.start ?? 0);
}`,
  },
  {
    input: `
export interface Person {
  name: string;
  age?: number;
}`,
    output: `
/**
 * @typedef {Object} Person
 * @property {string} name
 * @property {number} [age]
 */`,
  },
  {
    input: `
export type Magic = string | number;
`,
    output: `
/**
 * @typedef {string|number} Magic
 */`,
  },
  {
    input: `
export enum Status { New, InProgress = 2, Done }
`,
    output: `
/**
 * @typedef {number} Status
 * @typedef {0} Status.New
 * @typedef {2} Status.InProgress
 * @typedef {3} Status.Done
 */
export const Status = {
  New: 0,
  InProgress: 2,
  Done: 3,
  0: "New",
  2: "InProgress",
  3: "Done"
};`,
  },
  {
    input: `
export class Counter {
  label: string;
  count: number = 0;
  constructor(public label: string, private readonly base: number = 0) {
  }
}`,
    output: `
export class Counter {
  /**
   * @type {string}
   */
  label;
  /**
   * @type {number}
   */
  count = 0;
  /**
   * @param {string} label
   * @param {number} [base = 0]
   */
  constructor(label, base = 0) {
    this.label = label;
    this.base = base;
  }
}`,
  },
  {
    input: `
class Thing {
  private _v: number = 0;
  set value(v: number) { this._v = v; }
  get value(): number { return this._v; }
}`,
    output: `
class Thing {
  /**
   * @private
   * @type {number}
   */
  _v = 0;
  /**
   * @param {number} v
   */
  set value(v) {
    this._v = v;
  }
  /**
   * @returns {number}
   */
  get value() {
    return this._v;
  }
}`,
  },
  {
    input: `
import type {OnlyType} from './types';
import {Value, type AlsoType} from './vals';
export type {OnlyType};
export {Value, type AlsoType} from './vals';
import Default, {Named} from './mix';
`,
    output: `
/** @import { OnlyType } from './types.js' */
/** @import { AlsoType } from './vals.js' */
import {Value} from './vals';

export {Value} from './vals';

import Default, {Named} from './mix';
`,
  },
  {
    input: `
import type Foo from './foo';
import type * as lib from '../lib';
import type {X} from './x.ts';
import type {Lodash} from 'lodash';
`,
    output: `
/** @import Foo from './foo.js' */
/** @import * as lib from '../lib.js' */
/** @import { X } from './x.js' */
/** @import { Lodash } from 'lodash' */
`,
  },
  {
    input: `
declare function externalThing(x: number): void;
declare const globalVal: number;
const castValue = globalVal as unknown as string;
const n = castValue!;
`,
    output: `
const castValue = /** @type {string} */ (/** @type {unknown} */ (globalVal));
const n = castValue;`,
  },
  {
    input: `
export function mapValues<K, V>(map: Map<K, V>): V[] {
  return Array.from(map.values());
}`,
    output: `
/**
 * @template K
 * @template V
 * @param {Map<K, V>} map
 * @returns {V[]}
 */
export function mapValues(map) {
  return Array.from(map.values());
}`,
  },
  {
    input: `
export function regress(x: number | null, ys?: [number, number], ...rest: string[]): string {
  return JSON.stringify([x, ys, rest]);
}`,
    output: `
/**
 * @param {number|null} x
 * @param {[number, number]} [ys]
 * @param {...string} rest
 * @returns {string}
 */
export function regress(x, ys, ...rest) {
  return JSON.stringify([x, ys, rest]);
}`,
  },
  {
    input: `
export function loadFrom(fn: (a: string) => number) {
  return fn('x');
}`,
    output: `
/**
 * @param {(a: string) => number} fn
 */
export function loadFrom(fn) {
  return fn('x');
}`,
  },
  {
    input: `
export function greet(name: string, greeting = 'hello', times = 2) {
  return name + greeting.repeat(times);
}`,
    output: `
/**
 * @param {string} name
 * @param {string} [greeting = 'hello']
 * @param {number} [times = 2]
 */
export function greet(name, greeting = 'hello', times = 2) {
  return name + greeting.repeat(times);
}`,
  },
  {
    input: `
namespace Validation {
  export interface StringValidator {
    isAcceptable(s: string): boolean;
  }
  const lettersRegexp = /^[A-Za-z]+$/;
  const numberRegexp = /^[0-9]+$/;
  export const version = 1;
  export class LettersOnlyValidator implements StringValidator {
    isAcceptable(s: string) {
      return lettersRegexp.test(s);
    }
  }
  export class ZipCodeValidator implements StringValidator {
    isAcceptable(s: string) {
      return s.length === 5 && numberRegexp.test(s);
    }
  }
}
let strings = ["Hello", "98052", "101"];
let validators: { [s: string]: Validation.StringValidator } = {};
validators["ZIP code"] = new Validation.ZipCodeValidator();
`,
    output: `
/**
 * @typedef {Object} Validation.StringValidator
 * @property {(s: string) => boolean} isAcceptable
 */
var Validation;
(function (Validation) {
  const lettersRegexp = /^[A-Za-z]+$/;
  const numberRegexp = /^[0-9]+$/;
  const version = 1;
  /**
   * @implements {Validation.StringValidator}
   */
  class LettersOnlyValidator {
    /**
     * @param {string} s
     */
    isAcceptable(s) {
      return lettersRegexp.test(s);
    }
}
  /**
   * @implements {Validation.StringValidator}
   */
  class ZipCodeValidator {
    /**
     * @param {string} s
     */
    isAcceptable(s) {
      return s.length === 5 && numberRegexp.test(s);
    }
}
  Validation.version = version;
  Validation.LettersOnlyValidator = LettersOnlyValidator;
  Validation.ZipCodeValidator = ZipCodeValidator;
})(Validation || (Validation = {}));
let strings = ["Hello", "98052", "101"];
/**
 * @type {{[s: string]: Validation.StringValidator}}
 */
let validators = {};
validators["ZIP code"] = new Validation.ZipCodeValidator();`,
  },
  {
    input: `
function render(name: string) {
  const el = <div className="x">{name}</div>;
  return el;
}`,
    output: `
import {createElement} from 'react';
/**
 * @param {string} name
 */
function render(name) {
  const el = createElement(
    "div",
    {
      className: "x",
    },
    name,
  );
  return el;
}`,
  },
  {
    input: `
export class Foo {
  constructor(public x: number) {
    console.log('constructed');
  }
}`,
    output: `
export class Foo {
  /**
   * @param {number} x
   */
  constructor(x) {
    this.x = x;
    console.log('constructed');
  }
}`,
  },
  {
    input: `
import {Foo} from './foo';
let a: import('./foo').Foo;
let b: import('./foo.js').Foo.Bar;
let c: import('lodash').Lodash;
`,
    output: `
import {Foo} from './foo';
/**
 * @type {import('./foo.js').Foo}
 */
let a;
/**
 * @type {import('./foo.js').Foo.Bar}
 */
let b;
/**
 * @type {import('lodash').Lodash}
 */
let c;
`,
  },
  {
    input: `
import x = require('./legacy');
import type T = require('./types');
const v: typeof x = x.create();
`,
    output: `
import * as x from './legacy.js';
/** @import * as T from './types.js' */
/**
 * @type {typeof x}
 */
const v = x.create();
`,
  },
  {
    input: `
export interface Greeter {
  name: string;
  greet(name: string): string;
  log?(msg: string): void;
}
`,
    output: `
/**
 * @typedef {Object} Greeter
 * @property {string} name
 * @property {(name: string) => string} greet
 * @property {(msg: string) => void} [log]
 */
`,
  },
  {
    input: `
export interface Base {
  a?: number;
}
export interface Child extends Base {
  b?: string;
}
`,
    output: `
/**
 * @typedef {Object} Base
 * @property {number} [a]
 */
/**
 * @typedef {Base & {b?: string}} Child
 */`,
  },
  {
    input: `
export interface WithPartial extends Partial<Base> {
  c?: boolean;
}
export interface Empty extends Base {}
`,
    output: `
/**
 * @typedef {Partial<Base> & {c?: boolean}} WithPartial
 */
/**
 * @typedef {Base} Empty
 */`,
  },
  {
    input: `
export interface QuotedKeys {
  "click": Event;
  normal: string;
}
`,
    output: `
/**
 * @typedef {Object} QuotedKeys
 * @property {Event} click
 * @property {string} normal
  */`,
  },
  {
    input: `
export interface Box<T> {
  value: T;
  label: string;
}
export interface Pair<K, V> extends Box<V> {
  key: K;
}
`,
    output: `
/**
 * @template T
 * @typedef {Object} Box
 * @property {T} value
 * @property {string} label
  */
/**
 * @template K
 * @template V
 * @typedef {Box<V> & {key: K}} Pair
  */`,
  },
  {
    input: `
export interface Box<T extends string> {
  value: T;
  label: string;
}
export function first<T extends string>(x: T): T {
  return x;
}
`,
    output: `
/**
 * @template {string} T
 * @typedef {Object} Box
 * @property {T} value
 * @property {string} label
  */
/**
 * @template {string} T
 * @param {T} x
 * @returns {T}
  */
export function first(x) {
  return x;
}`,
  },
  {
    input: `
export type Box<T> = T[];
export type Dict<T extends Element> = Record<string, T>;
`,
    output: `
/**
 * @template T
 * @typedef {T[]} Box
  */
/**
 * @template {Element} T
 * @typedef {Record<string, T>} Dict
  */`,
  },
  {
    input: `
export type Point = [x: number, y?: number];
export type Row = [first: string, ...rest: number[]];
export type Lookup = {[n: number]: string};
export type Fn = (a: number, ...rest: string[]) => void;
export type Flags<T> = {readonly [K in keyof T]-?: number};
export interface Locked {
  readonly id: number;
  readonly label?: string;
}
`,
    output: `
/**
 * @typedef {[x: number, y?: number]} Point
 */
/**
 * @typedef {[first: string, ...rest: number[]]} Row
 */
/**
 * @typedef {{[n: number]: string}} Lookup
 */
/**
 * @typedef {(a: number, ...rest: string[]) => void} Fn
 */
/**
 * @template T
 * @typedef {{ readonly [K in keyof T]-?: number }} Flags
 */
/**
 * @typedef {{readonly id: number, readonly label?: string}} Locked
 */`,
  },
  {
    input: `
export function pick(key: string): string;
export function pick<T>(key: T[], ...rest: readonly T[]): T;
export function pick(key: any) { return key; }
`,
    output: `
/**
 * @overload
 * @param {string} key
 * @returns {string}
 */
/**
 * @template T
 * @overload
 * @param {T[]} key
 * @param {...T[]} rest
 * @returns {T}
 */
/**
 * @param {any} key
 */
export function pick(key) {
  return key;
}`,
  },
  {
    input: `
export function join<T extends unknown[]>(...args: T): T;
export function join(...args: [string, number] | [number]): void;
export function join(...args: string[]) {}
`,
    output: `
/**
 * @template {unknown[]} T
 * @overload
 * @param {...T} args
 * @returns {T}
 */
/**
 * @overload
 * @param {...([string, number]|[number])} args
 * @returns {void}
 */
/**
 * @param {...string} args
 */
export function join(...args) {}`,
  },
  {
    input: `
/** Bits. */
export enum Flags { None, A = 1 << 0, B = 1 << 1, Both = A | B, "odd-name" = 8 }
const enum Inline { X = "x" }
enum Flags { More = Both + 1 }
let flag: Flags.A = Flags.A;
`,
    output: `
/**
 * @typedef {number} Flags
 * @typedef {0} Flags.None
 * @typedef {1} Flags.A
 * @typedef {2} Flags.B
 * @typedef {3} Flags.Both
 */
/** Bits. */
export const Flags = {
  None: 0,
  A: 1 << 0,
  B: 1 << 1,
  Both: 3,
  "odd-name": 8,
  0: "None",
  1: "A",
  2: "B",
  3: "Both",
  8: "odd-name"
};
/**
 * @typedef {"x"} Inline
 * @typedef {"x"} Inline.X
 */
const Inline = {
  X: "x"
};
/**
 * @typedef {4} Flags.More
 */
Object.assign(Flags, {
  More: 4,
  4: "More"
});
/**
 * @type {Flags.A}
 */
let flag = Flags.A;`,
  },
  {
    input: `
namespace log { export let level = 1; export function log(this: Window) {} }
namespace A.B { export type C = 1; export const c: C = 1; }
`,
    output: `
var log;
(function (log_) {
  let level = 1;
  /**
   * @this {Window}
   */
  function log() {}
  Object.defineProperty(log_, 'level', {
    get: () => level,
    set: (value) => {
      level = value;
    },
    enumerable: true,
  });
  log_.log = log;
})(log || (log = {}));
/**
 * @typedef {1} A.B.C
 */
var A;
(function (A) {
  var B;
  (function (B) {
    /**
     * @type {A.B.C}
     */
    const c = 1;
    B.c = c;
  })(B || (B = {}));
  A.B = B;
})(A || (A = {}));`,
  },
  {
    input: `
export class Box<T = string> extends Base<T> implements Holder<T> {
  declare base: T;
  readonly items = new Map<string, T>();
  protected note?: string;
  constructor(private first: T, second: T) { super(second); }
}
`,
    output: `
/**
 * @template [T=string]
 * @extends {Base<T>}
 * @implements {Holder<T>}
 */
export class Box extends Base {
  /**
   * @readonly
   * @type {Map<string, T>}
   */
  items = new Map();
  /**
   * @protected
   * @type {(string)|undefined}
   */
  note;
  /**
   * @param {T} first
   * @param {T} second
   */
  constructor(first, second) {
    super(second);
    this.first = first;
  }
}`,
  },
  {
    input: `
export interface Callable { (a: number): string; readonly "a-b"?: 1; [key: string]: unknown; run(a: 1): 1; run(a: 2): 2; }
export interface Split { a: 1 }
export interface Split { b?: 2 }
`,
    output: `
/**
 * @typedef {((a: number) => string) & {readonly "a-b"?: 1, run: ((a: 1) => 1) & ((a: 2) => 2), [key: string]: unknown}} Callable
 */
/**
 * @typedef {Object} Split
 * @property {1} a
 * @property {2} [b]
 */`,
  },
  {
    input: `
import {Type, value} from './a.js';
import {Used as Renamed} from './b';
let a: Type = value, b: Renamed;
export {a};
const c = {a: 1} as const;
`,
    output: `
/** @import { Type } from './a.js' */
import {value} from './a.js';
/** @import { Used as Renamed } from './b.js' */
let /** @type {Type} */ a = value, /** @type {Renamed} */ b;
export {a};
const c = /** @type {const} */ ({
  a: 1
});`,
  },
  {
    input: `
function f(a: number) {
  if (a) return - -a; else return /** Doc. */ function (b: 1) {};
}
`,
    output: `
/**
 * @param {number} a
 */
function f(a) {
  if (a)  return - -a; else  return (/** Doc. */ /**
   * @param {1} b
   */
  function (b) {});
}`,
  },
  {
    input: `
export default function f(a: number) {}`,
    output: `
/**
 * @param {number} a
 */
export default function f(a) {};`,
  },
  {
    input: `
type A = 1;
export default A;`,
    output: `
/**
 * @typedef {1} A
 */`,
  },
  {
    input: `
export default interface A {
  a: 1;
}`,
    output: `
/**
 * @typedef {Object} A
 * @property {1} a
 */`,
  },
  {
    input: `
enum E { A = -1, B, 'x-y' = 3 }`,
    output: `
/**
 * @typedef {number} E
 * @typedef {-1} E.A
 * @typedef {0} E.B
 */
const E = {
  A: -1,
  B: 0,
  "x-y": 3,
  [-1]: "A",
  0: "B",
  3: "x-y"
};`,
  },
  {
    input: `
interface A { new (a: 1): 2; readonly [k: string]: any; ['b']: 1; [Symbol.iterator](): 1; c; set d(v: string); get e(): number }`,
    output: `
/**
 * @typedef {(new (a: 1) => 2) & {['b']: 1, [Symbol.iterator]: () => 1, c: any, d: string, readonly e: number, readonly [k: string]: any}} A
 */`,
  },
  {
    input: `
type P<T> = T extends Array<infer U extends string> ? U : (new () => 1) | (abstract new () => 2);`,
    output: `
/**
 * @template T
 * @typedef {T extends Array<infer U extends string> ? U : (new () => 1)|(abstract new () => 2)} P
 */`,
  },
  {
    input: `
function f(a: any): asserts a is string;
function f(a: any): asserts a;
function f(a) {}`,
    output: `
/**
 * @overload
 * @param {any} a
 * @returns {asserts a is string}
 */
/**
 * @overload
 * @param {any} a
 * @returns {asserts a}
 */
function f(a) {}`,
  },
  {
    input: `
function f(...a: readonly string[]) {}
function g(...a: Array<1>) {}
function h(...a: T) {}
function i(...a: any) {}
function j(...a: 1[] | 2[]) {}
function k(this: A, a: 1) {}
function l(this) {}`,
    output: `
/**
 * @param {...string} a
 */
function f(...a) {}
/**
 * @param {...1} a
 */
function g(...a) {}
/**
 * @param {...T[number]} a
 */
function h(...a) {}
/**
 * @param {...(any)[number]} a
 */
function i(...a) {}
/**
 * @param {...(1[]|2[])[number]} a
 */
function j(...a) {}
/**
 * @this {A}
 * @param {1} a
 */
function k(a) {}
/**
 * @this {any}
 */
function l() {}`,
  },
  {
    input: `
function f<T>();
function f<T>(...a: readonly T[]);
function f(...a) {}`,
    output: `
/**
 * @template T
 * @overload
 */
/**
 * @template T
 * @overload
 * @param {...T[]} a
 */
function f(...a) {}`,
  },
  {
    input: `
type F = <T extends 1 = 1, U>(a?: T, ...b) => U; type G = typeof import('./a'); type H = import('./a').B<1>;`,
    output: `
/**
 * @typedef {<T extends 1 = 1, U>(a?: T, ...b: any) => U} F
 */
/**
 * @typedef {typeof import('./a.js')} G
 */
/**
 * @typedef {import('./a.js').B<1>} H
 */`,
  },
  {
    input: `
export type * as ns from './a';
export type {A} from './b';
export {type B, c} from './c';`,
    output: `
export {c} from './c';`,
  },
  {
    input: `
import {type A, b, 'c-d' as e} from './a';
let x: e = b;`,
    output: `
/** @import { A, "c-d" as e } from './a.js' */
import {b} from './a';
/**
 * @type {e}
 */
let x = b;`,
  },
  {
    input: `
abstract class A { private declare a: 1; abstract b: 1; private c = 1; readonly d; [k: string]: 1 }`,
    output: `
class A {
  /**
   * @private
   */
  c = 1;
  /**
   * @readonly
   */
  d;
}`,
  },
  {
    input: `
namespace N { export type T = 1; export declare const z: T; export const {a, b} = x; export function N() {} export enum E {A} export namespace M { export interface I {} } }
namespace N { export let c = 1; }`,
    output: `
/**
 * @typedef {1} N.T
 */
/**
 * @typedef {number} N.E
 * @typedef {0} N.E.A
 */
/**
 * @typedef {Object} N.M.I
 */
var N;
(function (N_) {
  const {
    a,
    b
} = x;
  function N() {}
  const E = {
    A: 0,
    0: "A"
  };
  N_.a = a;
  N_.b = b;
  N_.N = N;
  N_.E = E;
})(N || (N = {}));
(function (N) {
  let c = 1;
  Object.defineProperty(N, 'c', {
    get: () => c,
    set: (value) => {
      c = value;
    },
    enumerable: true,
  });
})(N);`,
  },
  {
    input: `
let a = <T>b; let c = d satisfies T; let e = new Map<string, 1>();`,
    output: `
let a = /** @type {T} */ (b);
let c = /** @satisfies {T} */ (d);
/**
 * @type {Map<string, 1>}
 */
let e = new Map();`,
  },
  {
    input: `
export interface A {} export enum B {C} export enum B {D = 1}`,
    output: `
/**
 * @typedef {Object} A
 */
/**
 * @typedef {number} B
 * @typedef {0} B.C
 */
export const B = {
  C: 0,
  0: "C"
};
/**
 * @typedef {1} B.D
 */
Object.assign(B, {
  D: 1,
  1: "D"
});`,
  },
  {
    input: `
interface A { (a: 1): 2; (b: 2): 1 }
interface B { new ({a}: A, [b]: 1[]): A }
interface C { 'a-b': 1; c: 2 }`,
    output: `
/**
 * @typedef {((a: 1) => 2) & ((b: 2) => 1)} A
 */
/**
 * @typedef {(new (param0: A, param1: 1[]) => A)} B
 */
/**
 * @typedef {{"a-b": 1, c: 2}} C
 */`,
  },
  {
    input: `
type A<T> = T extends Array<infer U> ? U : never;
function f(a: any): a is string { return true; }`,
    output: `
/**
 * @template T
 * @typedef {T extends Array<infer U> ? U : never} A
 */
/**
 * @param {any} a
 * @returns {a is string}
 */
function f(a) {
  return true;
}`,
  },
  {
    input: `
enum A { B = f, C = 'c' }
const enum D { E }`,
    output: `
/**
 * @typedef {number|"c"} A
 * @typedef {number} A.B
 * @typedef {"c"} A.C
 */
const A = {
  B: f,
  C: 'c',
  [f]: "B"
};
/**
 * @typedef {number} D
 * @typedef {0} D.E
 */
const D = {
  E: 0
};`,
  },
  {
    input: `
import {A, B, C} from './a';
import type {D} from './d';
type T = A | B;
let b = B;
export {A, B, D};
export {C} from './c';
type C = 1;`,
    output: `
/** @import { C } from './a.js' */
import {A, B} from './a';
/** @import { D } from './d.js' */
/**
 * @typedef {A|B} T
 */
let b = B;
export {A, B};

export {C} from './c';

/**
 * @typedef {1} C
 */`,
  },
  {
    input: `
interface A {}
const A = 1;
export {A};
interface N {}
namespace N { export const a: 1 = 1; }
f();
export const c = 1;`,
    output: `
/**
 * @typedef {Object} A
 */
const A = 1;
export {A};

/**
 * @typedef {Object} N
 */
var N;
(function (N) {
  /**
   * @type {1}
   */
  const a = 1;
  N.a = a;
})(N || (N = {}));
f();
export const c = 1;`,
  },
  {
    input: `
declare function f(a: 1): 1;
function g(a: 2) {}
/** One. */
function h(a: 1): 1;
function h(a) {}
/** Two. */
function i(a: 1): 1;
function i(a) {}`,
    output: `
/**
 * @param {2} a
 */
function g(a) {}
/** One. */

/**
 * @overload
 * @param {1} a
 * @returns {1}
 */
function h(a) {}
/** Two. */

/**
 * @overload
 * @param {1} a
 * @returns {1}
 */
function i(a) {}`,
  },
  {
    input: `
class A { static async *a() {} *#b() {} *c() {} }
let d = { async *a() {}, *b() {} };`,
    output: `
class A {
  static async *a() {}
  *#b() {}
  *c() {}
}

let d = {
  async *a() {},
  *b() {}
};`,
  },
  {
    input: `
namespace N { export enum E { A } let a: E.A = E.A; }`,
    output: `
/**
 * @typedef {number} N.E
 * @typedef {0} N.E.A
 */
var N;
(function (N) {
  const E = {
    A: 0,
    0: "A"
  };
  /**
   * @type {N.E.A}
   */
  let a = E.A;
  N.E = E;
})(N || (N = {}));`,
  },
  {
    input: `
class A extends B { constructor(private a: 1) { f(); super(); } }`,
    output: `
class A extends B {
  /**
   * @param {1} a
   */
  constructor(a) {
    f();
    super();
    this.a = a;
  }
}`,
  },
];
/**
 * @param {string} a - Left source code.
 * @param {string} b - Right source code.
 * @returns {string[][]} The differing lines.
 */
function compareLineByLine(a, b) {
  const a_ = a.split('\n');
  const b_ = b.split('\n');
  const t = [];
  for (let i = 0; i < a_.length; i++) {
    const lineA = a_[i];
    const lineB = b_[i];
    if (lineA !== lineB) {
      t.push([`Line ${i}`, lineA, lineB]);
    }
  }
  return t;
}
/**
 * @param {string} input - Source code to normalize.
 * @returns {string} Normalized output.
 */
function normalize(input) {
  let output = input.replace(/\n+/g, '\n').trim();
  output = output
    .split('\n')
    .filter(_ => _.trim().length)
    .map(_ => _.trim())
    .join('\n');
  return output;
}
let discrepancies = 0;
for (const {input, output} of tests) {
  const actual = ts2js(input);
  if (normalize(actual) !== normalize(output)) {
    discrepancies++;
    console.error('Discrepancy detected in ts2js test:', {input});
    console.table(compareLineByLine(normalize(output), normalize(actual)));
  }
}
if (discrepancies) {
  console.error(`Found ${discrepancies} discrepancies in ${tests.length} ts2js tests`);
} else {
  console.log(`ALL ${tests.length} ts2js tests passed.`);
}
process.exit(discrepancies);