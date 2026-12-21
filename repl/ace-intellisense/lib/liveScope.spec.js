import {liveScope} from './liveScope.js';
// We want: the arguments of a scope with inputs to come from the inputs,
// because the input elements hold what the reader typed and the written
// arguments are only the prefill they started from.
function testInputsWin() {
  const input = {value: 'string'};
  const scope = {params: ['Key'], args: ['Key'], inputs: [input]};
  input.value = 'number';
  const live = liveScope(scope);
  return (
    live.args.length === 1 &&
    live.args[0] === 'number' &&
    live.params === scope.params &&
    live.inputs === scope.inputs
  );
}
// We want: reading a live scope to leave the scope itself alone, because a
// child entry keeps the scope and must read the inputs again later instead
// of a value frozen by an earlier read.
function testScopeStaysUntouched() {
  const input = {value: 'first'};
  const scope = {args: ['prefill'], inputs: [input]};
  liveScope(scope);
  input.value = 'second';
  const later = liveScope(scope);
  return scope.args[0] === 'prefill' && later.args[0] === 'second';
}
// We want: a scope without inputs, and no scope at all, to come back as
// given, because nothing on screen can hold newer values for them.
function testNoInputsPassThrough() {
  const scope = {args: ['string']};
  return liveScope(scope) === scope && liveScope(undefined) === undefined;
}
const tests = [
  testInputsWin,
  testScopeStaysUntouched,
  testNoInputsPassThrough,
];
export {tests};
