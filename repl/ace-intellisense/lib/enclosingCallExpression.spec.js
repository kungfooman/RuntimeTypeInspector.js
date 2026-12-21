import {enclosingCallExpression} from './enclosingCallExpression.js';
import {specService} from '../spec-program.js';
// We want: an argument to resolve its call, because clicking 2 in
// line(1, 2, 3) opens the enclosing call dig on that argument's row.
function testArgumentResolvesEnclosingCall() {
  const src = `function line(a, b, c) { return [a, b, c]; }\nconst L = line(1, 2, 3);`;
  const {ts, sourceFile} = specService(src);
  const offset = src.indexOf('2, 3');
  const call = enclosingCallExpression(ts, sourceFile, offset);
  return call !== undefined && ts.isCallExpression(call) && call.getText() === 'line(1, 2, 3)';
}
// We want: the callee to resolve its call too, because the enclosing search
// must not depend on which side of the paren the cursor sits.
function testCalleeResolvesEnclosingCall() {
  const src = `function line(a) { return a; }\nconst L = line(1);`;
  const {ts, sourceFile} = specService(src);
  const offset = src.indexOf('line(1)');
  const call = enclosingCallExpression(ts, sourceFile, offset);
  return call !== undefined && call.getText() === 'line(1)';
}
// We want: a nested argument to resolve the inner call, because clicking 1
// in outer(inner(1)) checks the argument where the cursor actually sits.
function testNestedArgumentResolvesInnerCall() {
  const src = `function inner(x) { return x; }\nfunction outer(y) { return y; }\nconst v = outer(inner(1));`;
  const {ts, sourceFile} = specService(src);
  const offset = src.indexOf('inner(1)');
  const inner = src.indexOf('(1)', offset);
  const call = enclosingCallExpression(ts, sourceFile, inner);
  return call !== undefined && call.getText() === 'inner(1)';
}
// We want: plain code to resolve nothing, because a dig outside any call
// must fall through to the type path instead of stalling.
function testOutsideCallResolvesNothing() {
  const src = `const answer = 42;`;
  const {ts, sourceFile} = specService(src);
  const offset = src.indexOf('answer');
  return enclosingCallExpression(ts, sourceFile, offset) === undefined;
}
const tests = [
  testArgumentResolvesEnclosingCall,
  testCalleeResolvesEnclosingCall,
  testNestedArgumentResolvesInnerCall,
  testOutsideCallResolvesNothing,
];
export {tests};
