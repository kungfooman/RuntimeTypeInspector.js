/** @typedef {1 | 2} x */
/** @typedef {x | 3} y */
/** @typedef {y | 4} z */
/** @typedef {string} MyString */
/** @typedef {{prop: number}} MyObject */
/** @type {MyString} */
const test = "hello";
/** @type {MyObject} */
const testObj = {prop: 42};
/**
 * @template T
 * @param {T & {id: number}} arg
 * @returns {T}
 */
function foo(arg) {
  return arg;
}
/** @typedef {{title: string, description: string, completed: boolean}} Todo */
// Ctrl+click Pick: the general shape first, then T and K inputs to
// specialize it live, then the members of the specialization.
/** @typedef {Pick<Todo, "title" | "completed">} TodoPreview */
/** @type {TodoPreview} */
const todo = {
  title: "Clean room",
  completed: false,
};
todo;
// Ctrl+click Double: the abstract shape first, then a Value input to
// specialize it live, then the members of the specialization.
/**
 * @template Value
 * @typedef {[Value, Value]} Double
 */
/** @typedef {Double<string>} DoubleString */
/** @type {DoubleString} */
const doubled = ["a", "b"];
doubled;
// A nested generic reference inside a variadic tuple: the explorer must
// specialize through the spread, not just the top level alias.
/**
 * @template Value
 * @typedef {[Value, ...Double<Value>]} Triple
 */
// Two spreads of the same generic reference: digging either Double must
// keep the Value input, so the nested evaluation never loses its context.
/**
 * @template Value
 * @typedef {[...Double<Value>, ...Double<Value>]} Quad
 */
// Two live parameters where only the second feeds a nested generic: both
// inputs must render, typing Second alone must wait for First instead of
// probing a half-written specialization, and the fixed Double<keyof Todo>
// tail must survive whatever Second becomes.
/**
 * @template First
 * @template Second
 * @typedef {[...Double<Second>, ...Double<keyof Todo>]} DSDF
 */
/** @type {DSDF<string, number>} */
const dsdf = [1, 2, "title", "completed"];
dsdf;
// A keyof alias with no parameters: no Inputs section, just the operator
// header and one row per key of Todo.
/** @typedef {keyof Todo} TodoKeys */
/** @type {TodoKeys} */
const todoKeys = "title";
todoKeys;
// Indexed access into a typedef: the node carries no symbol, so the
// header must fall back to the resolved string shape instead of crashing.
/** @typedef {Todo["title"]} TitleOf */
/** @type {TitleOf} */
const titleOf = "Clean room";
titleOf;
// A homomorphic mapped type through a lib utility: digging PartialTodo
// must resolve through the Partial holder to the optional members.
/** @typedef {Partial<Todo>} PartialTodo */
/** @type {PartialTodo} */
const partial = {title: "Half done"};
partial;
// A conditional over indexed access: IsTitle<string> is true because
// Todo["title"] is string.
/**
 * @template Value
 * @typedef {Value extends Todo["title"] ? true : false} IsTitle
 */
/** @type {IsTitle<string>} */
const isTitle = true;
isTitle;
// Infer inside a conditional: Head<[string, number]> is string.
/**
 * @template {unknown[]} Values
 * @typedef {Values extends [infer First, ...unknown[]] ? First : never} Head
 */
/** @type {Head<[string, number]>} */
const head = "first";
head;
// A template literal type with a constrained parameter: the Name input
// prefills the string constraint and Greet<"Bob"> reads hello Bob.
/**
 * @template {string} Name
 * @typedef {`hello ${Name}`} Greet
 */
/** @type {Greet<"Bob">} */
const greet = "hello Bob";
greet;
// A constraint with a default: the Value input prefills string and Boxed
// alone still means {value: "hi"} through the default.
/**
 * @template {string} [Value="hi"]
 * @typedef {{value: Value}} Boxed
 */
/** @type {Boxed} */
const boxed = {value: "hi"};
boxed;
// A recursive union: the expansion must name the Json/Json[] cycle
// instead of recursing forever, so typing Json into any live input stays
// a readout instead of a stack overflow. Stock tsc reports TS2456 on the
// JSDoc spelling while accepting the same alias in TypeScript; the
// explorer still names the cycle either way.
/** @typedef {string | number | boolean | null | Json[] | {[key: string]: Json}} Json */
/** @type {Json} */
const json = {a: [1, "two", null, {b: false}]};
json;
// Readonly with an optional labeled element: the header keeps both marks
// and the members stay clickable.
/** @typedef {readonly [name: string, age?: number]} RoPair */
/** @type {RoPair} */
const roPair = ["Ada", 36];
roPair;
// A function type carrying a parameter: digging Stringify shows the call
// signature with its Value input, so the return stays one click deeper.
/**
 * @template Value
 * @typedef {(value: Value) => string} Stringify
 */
/** @type {Stringify<number>} */
const stringify = (value) => String(value);
stringify;
// An intersection of a Pick with an object: both sides contribute members
// instead of the alias collapsing to one side.
/** @typedef {Pick<Todo, "title"> & {completed: boolean}} TodoTitleOrDone */
/** @type {TodoTitleOrDone} */
const both = {title: "Ship it", completed: true};
both;
// A plain typedef use and a call: digging the Todo annotation previews
// the typedef itself, and digging the stringify call previews the callee
// line, so neither view is left without a clicked type.
/** @type {Todo} */
const spare = {title: "A", description: "B", completed: true};
const loud = stringify(42);
// Nested templates threading values through hierarchies: Flip swaps its
// arguments while DoubleValue doubles its own, so digging Flip shows two
// inputs and drilling into the nested DoubleValue shows one. The flipped
// intersection keeps the completed flag beside the swapped pair.
/**
 * @template A
 * @template B
 * @typedef {[B, A]} Flip
 */
/**
 * @template A
 * @typedef {[A, A]} DoubleValue
 */
/** @typedef {Flip<Todo, DoubleValue<"title">> & {completed: boolean}} FlippedTodoDone */
/** @type {FlippedTodoDone} */
const flipped = Object.assign([["title", "title"], {title: "A", description: "B", completed: true}], {completed: true});
flipped;
