import {hoverTypeAtPosition} from './hoverTypeAtPosition.js';
import {specService} from '../spec-program.js';
// We want: an alias name hover to resolve to the declared target, because
// the expansion must show what the alias hides, not echo the alias.
function testAliasNameResolvesToTarget() {
  const src = `type x = 1 | 2;\ntype y = x | 3;`;
  const {ts, checker, sourceFile} = specService(src);
  const offset = src.indexOf('y =');
  const type = hoverTypeAtPosition(ts, sourceFile, checker, offset, [{kind: 'aliasName', text: 'y'}]);
  return type !== undefined && checker.typeToString(type) === 'y';
}
// We want: an unknown alias to resolve to nothing, because a stale symbol
// must hide the tooltip instead of showing a wrong type.
function testUnknownAliasResolvesToUndefined() {
  const src = `type x = 1 | 2;`;
  const {ts, checker, sourceFile} = specService(src);
  const type = hoverTypeAtPosition(ts, sourceFile, checker, 1, [{kind: 'aliasName', text: 'Missing'}]);
  return type === undefined;
}
// We want: a plain identifier hover to use the node type, because most
// positions carry no alias part and resolve from the token itself.
function testPlainPositionUsesNodeType() {
  const src = `const answer = 42;`;
  const {ts, checker, sourceFile} = specService(src);
  const offset = src.indexOf('answer');
  const parts = [{kind: 'text', text: 'const '}];
  const type = hoverTypeAtPosition(ts, sourceFile, checker, offset, parts);
  return type !== undefined && checker.typeToString(type) === '42';
}
// We want: an offset past the end to resolve to nothing, because whitespace
// carries no type and must not reuse a neighbor token.
function testPastEndResolvesToUndefined() {
  const src = `const answer = 42;`;
  const {ts, checker, sourceFile} = specService(src);
  const type = hoverTypeAtPosition(ts, sourceFile, checker, 999, [{kind: 'text', text: ''}]);
  return type === undefined;
}
const tests = [
  testAliasNameResolvesToTarget,
  testUnknownAliasResolvesToUndefined,
  testPlainPositionUsesNodeType,
  testPastEndResolvesToUndefined,
];
export {tests};
