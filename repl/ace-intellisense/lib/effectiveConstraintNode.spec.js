import {effectiveConstraintNode} from './effectiveConstraintNode.js';
import {specService} from '../spec-program.js';
/**
 * Collects the parameters of one typedef, in either spelling.
 * @param {string} src - The demo source.
 * @param {string} fileName - The service file, deciding the language.
 * @param {string} name - The typedef name.
 * @returns {object} The compiler API and the parameter declarations.
 */
function paramsOf(src, fileName, name) {
  const {ts, checker, sourceFile} = specService(src, fileName);
  const symbols = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.TypeAlias);
  const symbol = symbols.find((candidate) => candidate.name === name);
  const declaration = symbol === undefined ? undefined : symbol.getDeclarations()[0];
  const params = declaration === undefined ? [] : ts.getEffectiveTypeParameterDeclarations(declaration);
  return {ts, params};
}
// We want: a TypeScript constraint to come back as written, because it
// already sits on the parameter node with nothing to unwrap.
function testTypeScriptConstraintAsWritten() {
  const src = 'type Capped<Item extends string> = [Item];';
  const {ts, params} = paramsOf(src, 'example.ts', 'Capped');
  const node = effectiveConstraintNode(ts, params[0]);
  return node !== undefined && node.getText() === 'string';
}
// We want: a JSDoc constraint to come back without its braces, because the
// template tag holds it wrapped in a JSDoc type expression and the boxes
// that render it must show `string`, not `{string}`.
function testJsdocConstraintUnwrapped() {
  const src = `/**
   * @template {string} Item - The capped item
   * @typedef {[Item]} Capped
   */
  const keep = 1;`;
  const {ts, params} = paramsOf(src, 'example.js', 'Capped');
  const node = effectiveConstraintNode(ts, params[0]);
  return node !== undefined && node.getText() === 'string';
}
// We want: only the first name of a constrained comma tag to carry the
// constraint, because TypeScript reads `@template {string} A, B` as a
// constrained A next to a free B, and the inputs must agree with tsc.
function testCommaTagConstrainsFirstOnly() {
  const src = `/**
   * @template {string} A, B
   * @typedef {[A, B]} Pair
   */
  const keep = 1;`;
  const {ts, params} = paramsOf(src, 'example.js', 'Pair');
  const first = effectiveConstraintNode(ts, params[0]);
  const second = effectiveConstraintNode(ts, params[1]);
  return first !== undefined && first.getText() === 'string' && second === undefined;
}
// We want: an unconstrained parameter to read undefined in both spellings,
// because a missing constraint must never invent one.
function testUnconstrainedReadsUndefined() {
  const tsSide = paramsOf('type Free<Item> = [Item];', 'example.ts', 'Free');
  const jsSource = `/**
   * @template Item
   * @typedef {[Item]} Free
   */
  const keep = 1;`;
  const jsSide = paramsOf(jsSource, 'example.js', 'Free');
  return (
    effectiveConstraintNode(tsSide.ts, tsSide.params[0]) === undefined &&
    effectiveConstraintNode(jsSide.ts, jsSide.params[0]) === undefined
  );
}
export const tests = [
  testTypeScriptConstraintAsWritten,
  testJsdocConstraintUnwrapped,
  testCommaTagConstrainsFirstOnly,
  testUnconstrainedReadsUndefined,
];
