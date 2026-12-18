import {boxPath} from './boxPath.js';
// A side box resolves to its member index, because written formula sides
// carry their index while separators carry none.
function testSideBoxResolvesToMemberIndex() {
  const inner = {text: 'DoubleValue<"title">'};
  const tokens = [{text: 'Flip<Todo, DoubleValue<"title">>', side: 0, parts: [{text: 'Flip'}, inner]}, {text: ' & '}];
  const path = boxPath(tokens, tokens[0]);
  return path !== undefined && path.length === 1 && path[0] === 0;
}
// A nested box resolves through its ancestors, because developing it in
// place needs the member index plus every part index down to the click.
function testNestedBoxResolvesThroughAncestors() {
  const target = {text: 'Todo'};
  const tokens = [{text: 'Flip<Todo>', side: 0, parts: [{text: 'Flip<'}, target, {text: '>'}]}, {text: ' & '}];
  const path = boxPath(tokens, target);
  return path !== undefined && path.length === 2 && path[0] === 0 && path[1] === 1;
}
// A foreign box resolves to nothing, because preview and probe boxes live
// outside the formula tree and must keep drilling.
function testForeignBoxResolvesToNothing() {
  const tokens = [{text: 'Flip<Todo>', side: 0, parts: [{text: 'Flip'}]}, {text: ' & '}];
  return boxPath(tokens, {text: 'Double<string>'}) === undefined;
}
// An untagged top-level box resolves to nothing, because only sides carry
// an address and plain text is not clickable anyway.
function testUntaggedBoxResolvesToNothing() {
  const tokens = [{text: 'Flip<Todo>'}, {text: ' & '}];
  return boxPath(tokens, tokens[0]) === undefined;
}
export const tests = [testSideBoxResolvesToMemberIndex, testNestedBoxResolvesThroughAncestors, testForeignBoxResolvesToNothing, testUntaggedBoxResolvesToNothing];
