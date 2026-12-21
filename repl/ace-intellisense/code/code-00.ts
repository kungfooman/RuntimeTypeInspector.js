type x = 1 | 2;
type y = x | 3;
type z = y | 4;
type MyString = string;
type MyObject = { prop: number };
const test: MyString = "hello";
const testObj: MyObject = { prop: 42 };
function foo<T>(arg: T & {id: number}): T {
      return arg;
}
interface Todo {
  title: string;
  description: string;
  completed: boolean;
}
// Ctrl+click Pick: the general shape first, then T and K inputs to
// specialize it live, then the members of the specialization.
type TodoPreview = Pick<Todo, "title" | "completed">;
const todo: TodoPreview = {
  title: "Clean room",
  completed: false,
};
todo;
// Ctrl+click Double: the abstract shape first, then a Value input to
// specialize it live, then the members of the specialization.
type Double<Value> = [Value, Value];
type DoubleString = Double<string>;
const doubled: DoubleString = ["a", "b"];
doubled;
// A nested generic reference inside a variadic tuple: the explorer must
// specialize through the spread, not just the top level alias.
type Triple<Value> = [Value, ...Double<Value>];
// Two spreads of the same generic reference: digging either Double must
// keep the Value input, so the nested evaluation never loses its context.
type Quad<Value> = [...Double<Value>, ...Double<Value>];
// Two live parameters where only the second feeds a nested generic: both
// inputs must render, typing Second alone must wait for First instead of
// probing a half-written specialization, and the fixed Double<keyof Todo>
// tail must survive whatever Second becomes.
type DSDF<First, Second> = [...Double<Second>, ...Double<keyof Todo>];
const dsdf: DSDF<string, number> = [1, 2, "title", "completed"];
dsdf;
// A keyof alias with no parameters: no Inputs section, just the operator
// header and one row per key of Todo.
type TodoKeys = keyof Todo;
const todoKeys: TodoKeys = "title";
todoKeys;
// Indexed access into an interface: the node carries no symbol, so the
// header must fall back to the resolved string shape instead of crashing.
type TitleOf = Todo["title"];
const titleOf: TitleOf = "Clean room";
titleOf;
// A homomorphic mapped type through a lib utility: digging PartialTodo
// must resolve through the Partial holder to the optional members.
type PartialTodo = Partial<Todo>;
const partial: PartialTodo = {title: "Half done"};
partial;
// A conditional over indexed access: IsTitle<string> is true because
// Todo["title"] is string.
type IsTitle<Value> = Value extends Todo["title"] ? true : false;
const isTitle: IsTitle<string> = true;
isTitle;
// Infer inside a conditional: Head<[string, number]> is string.
type Head<Values extends unknown[]> = Values extends [infer First, ...unknown[]] ? First : never;
const head: Head<[string, number]> = "first";
head;
// A template literal type with a constrained parameter: the Name input
// prefills the string constraint and Greet<"Bob"> reads hello Bob.
type Greet<Name extends string> = `hello ${Name}`;
const greet: Greet<"Bob"> = "hello Bob";
greet;
// A constraint with a default: the Value input prefills string and Boxed
// alone still means {value: "hi"} through the default.
type Boxed<Value extends string = "hi"> = {value: Value};
const boxed: Boxed = {value: "hi"};
boxed;
// A recursive union: the expansion must name the Json/Json[] cycle
// instead of recursing forever, so typing Json into any live input stays
// a readout instead of a stack overflow.
type Json = string | number | boolean | null | Json[] | {[key: string]: Json};
const json: Json = {a: [1, "two", null, {b: false}]};
json;
// Readonly with an optional labeled element: the header keeps both marks
// and the members stay clickable.
type RoPair = readonly [name: string, age?: number];
const roPair: RoPair = ["Ada", 36];
roPair;
// A function type carrying a parameter: digging Stringify shows the call
// signature with its Value input, so the return stays one click deeper.
type Stringify<Value> = (value: Value) => string;
const stringify: Stringify<number> = (value) => String(value);
stringify;
// An intersection of a Pick with an object: both sides contribute members
// instead of the alias collapsing to one side.
type TodoTitleOrDone = Pick<Todo, "title"> & {completed: boolean};
const both: TodoTitleOrDone = {title: "Ship it", completed: true};
both;
// A plain interface use and a call: digging the Todo annotation previews
// the interface itself, and digging the stringify call previews the callee
// line, so neither view is left without a clicked type.
const spare: Todo = {title: "A", description: "B", completed: true};
const loud = stringify(42);
// Nested templates threading values through hierarchies: Flip swaps its
// arguments while DoubleValue doubles its own, so digging Flip shows two
// inputs and drilling into the nested DoubleValue shows one. The flipped
// intersection keeps the completed flag beside the swapped pair.
type Flip<A, B> = [B, A];
type DoubleValue<A> = [A, A];
type FlippedTodoDone = Flip<Todo, DoubleValue<"title">> & {completed: boolean};
const flipped: FlippedTodoDone = Object.assign([["title", "title"], {title: "A", description: "B", completed: true}], {completed: true});
flipped;
          
