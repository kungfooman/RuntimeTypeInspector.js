import {probeTypeNode} from './probeTypeNode.js';
import {specService} from '../spec-program.js';
// We want: a TypeScript probe statement to yield its aliased type, because
// the dig evaluates exactly that node.
function testTypeAliasProbeIsFound() {
  const src = `const keep = 1;
  type __DigProbe__ = [1, 2];`;
  const {ts, sourceFile} = specService(src, 'example.ts');
  const node = probeTypeNode(ts, sourceFile, '__DigProbe__');
  return node !== undefined && node.getText() === '[1, 2]';
}
// We want: a trailing JSDoc probe to yield its type expression, because the
// parser hangs a file final comment on the end of file token, not on any
// statement, so a statement search alone never finds it.
function testTrailingTypedefProbeIsFound() {
  const src = `const keep = 1;
  /** @typedef {[1, 2]} __DigProbe__ */`;
  const {ts, sourceFile} = specService(src, 'example.js');
  const node = probeTypeNode(ts, sourceFile, '__DigProbe__');
  return node !== undefined && node.getText() === '[1, 2]';
}
// We want: the probe to win over a user typedef that also trails the file,
// because a demo ending in its own JSDoc comment shares the end of file
// token with the probe, and evaluating the user's alias would be wrong.
function testProbeIsPickedAmongTrailingTypedefs() {
  const src = `/** @typedef {string} Mine */
  /** @typedef {[1, 2]} __DigProbe__ */`;
  const {ts, sourceFile} = specService(src, 'example.js');
  const node = probeTypeNode(ts, sourceFile, '__DigProbe__');
  return node !== undefined && node.getText() === '[1, 2]';
}
// We want: a file without the probe to yield nothing, because the caller
// then reports that the probe did not parse instead of evaluating garbage.
function testMissingProbeIsUndefined() {
  const src = `/** @typedef {string} Mine */
  const keep = 1;`;
  const {ts, sourceFile} = specService(src, 'example.js');
  return probeTypeNode(ts, sourceFile, '__DigProbe__') === undefined;
}
export const tests = [
  testTypeAliasProbeIsFound,
  testTrailingTypedefProbeIsFound,
  testProbeIsPickedAmongTrailingTypedefs,
  testMissingProbeIsUndefined,
];
