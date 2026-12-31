import {ts2js} from './ts2js.js';
// Windows line endings must not glue the lines of a comment together.
function testWindowsLineEndings() {
  const output = ts2js('/**\r\n * One.\r\n * Two.\r\n */\r\nlet a;\r\n');
  return output.includes(' * One.\n * Two.\n');
}
// Two generated comments in one place are different comments, so both print.
function testCommentsAtOnePosition() {
  const output = ts2js('function f(a: 1): 1; function f(a: 2): 2; function f(a) {}');
  return output.split('@overload').length === 3;
}
// The parser lists comments between two statements with both of them, but
// they must only print once.
function testSharedComments() {
  const output = ts2js('let a;\n/* one */\n/* two */\nlet b;');
  return output.split('one').length === 2 && output.split('two').length === 2;
}
export const tests = [
  testSharedComments,
  testWindowsLineEndings,
  testCommentsAtOnePosition,
];
