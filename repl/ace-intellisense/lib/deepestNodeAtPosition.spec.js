import {deepestNodeAtPosition} from './deepestNodeAtPosition.js';
import {specProgram} from '../spec-program.js';
// We want: an offset inside an identifier to return that identifier, because
// the hovered type must come from the exact token under the cursor.
function testIdentifierResolves() {
  const {ts, sourceFile} = specProgram('const hello = 1;');
  const node = deepestNodeAtPosition(ts, sourceFile, 7);
  return node !== undefined && node.getText() === 'hello';
}
// We want: an offset inside a literal to return the literal, because a wider
// ancestor would widen the hovered type away from the token.
function testLiteralBeatsAncestor() {
  const {ts, sourceFile} = specProgram('const hello = 1;');
  const node = deepestNodeAtPosition(ts, sourceFile, 14);
  return node !== undefined && node.kind === ts.SyntaxKind.NumericLiteral;
}
// We want: an offset past the file end to return nothing, because the hover
// handler must hide instead of showing a stale type.
function testPastEndReturnsUndefined() {
  const {ts, sourceFile} = specProgram('const hello = 1;');
  return deepestNodeAtPosition(ts, sourceFile, 999) === undefined;
}
const tests = [
  testIdentifierResolves,
  testLiteralBeatsAncestor,
  testPastEndReturnsUndefined,
];
export {tests};
