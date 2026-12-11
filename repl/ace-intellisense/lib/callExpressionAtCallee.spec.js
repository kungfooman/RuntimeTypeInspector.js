import {callExpressionAtCallee} from './callExpressionAtCallee.js';
import {specService} from '../spec-program.js';
// We want: the callee name to resolve its call, because clicking line in
// line(1, 2, 3) is the way into the signature, not into the function type.
function testCalleeNameResolvesCall() {
  const src = `function line(a, b) { return [a, b]; }\nconst L = line(1, 2);`;
  const {ts, sourceFile} = specService(src);
  const offset = src.indexOf('line(1, 2)');
  const call = callExpressionAtCallee(ts, sourceFile, offset);
  return call !== undefined && ts.isCallExpression(call) && call.getText() === 'line(1, 2)';
}
// We want: an argument to resolve nothing, because clicking 1 must keep the
// plain type dig of the value instead of hijacking it into the call.
function testArgumentResolvesNothing() {
  const src = `function line(a, b) { return [a, b]; }\nconst L = line(1, 2);`;
  const {ts, sourceFile} = specService(src);
  const offset = src.indexOf('1, 2');
  return callExpressionAtCallee(ts, sourceFile, offset) === undefined;
}
// We want: the inner callee of nested calls to win, because clicking inner
// in outer(inner(1)) digs the call under the cursor, not the outer one.
function testNestedCalleeResolvesInnerCall() {
  const src = `function inner(x) { return x; }\nfunction outer(y) { return y; }\nconst v = outer(inner(1));`;
  const {ts, sourceFile} = specService(src);
  const offset = src.indexOf('inner(1)');
  const call = callExpressionAtCallee(ts, sourceFile, offset);
  return call !== undefined && call.getText() === 'inner(1)';
}
// We want: a method name to resolve its call, because obj.m(1) is a call
// dig too, not just bare function names.
function testMethodNameResolvesCall() {
  const src = `const obj = { m(x) { return x; } };\nconst v = obj.m(1);`;
  const {ts, sourceFile} = specService(src);
  const offset = src.indexOf('m(1)');
  const call = callExpressionAtCallee(ts, sourceFile, offset);
  return call !== undefined && call.getText() === 'obj.m(1)';
}
// We want: plain code to resolve nothing, because a dig outside any call
// must fall through to the type path instead of stalling.
function testOutsideCallResolvesNothing() {
  const src = `const answer = 42;`;
  const {ts, sourceFile} = specService(src);
  const offset = src.indexOf('answer');
  return callExpressionAtCallee(ts, sourceFile, offset) === undefined;
}
const tests = [
  testCalleeNameResolvesCall,
  testArgumentResolvesNothing,
  testNestedCalleeResolvesInnerCall,
  testMethodNameResolvesCall,
  testOutsideCallResolvesNothing,
];
export {tests};
