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
          
