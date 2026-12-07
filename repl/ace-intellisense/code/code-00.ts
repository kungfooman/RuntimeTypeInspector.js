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
          
