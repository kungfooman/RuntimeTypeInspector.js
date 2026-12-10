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
          
