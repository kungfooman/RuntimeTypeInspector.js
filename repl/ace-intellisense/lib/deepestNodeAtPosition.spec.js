import {deepestNodeAtPosition} from './deepestNodeAtPosition.js';
import {specProgram, specService} from '../spec-program.js';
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
// We want: a name inside a JSDoc typedef to resolve too, because the
// typedef reference lives in comment trivia the stock walk never visits.
function testJsdocTypedefNameResolves() {
  const src = `/** @typedef {Box<6>} X */\nconst keep = 1;`;
  const {ts, sourceFile} = specService(src, 'example.js');
  const node = sourceFile === undefined ? undefined : deepestNodeAtPosition(ts, sourceFile, src.indexOf('Box'));
  return node !== undefined && node.getText() === 'Box';
}
const tests = [
  testIdentifierResolves,
  testLiteralBeatsAncestor,
  testPastEndReturnsUndefined,
  testJsdocTypedefNameResolves,
];
export {tests};
