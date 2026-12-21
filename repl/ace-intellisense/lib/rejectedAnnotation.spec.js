import {rejectedAnnotation} from './rejectedAnnotation.js';
import {specProgram} from '../spec-program.js';
/**
 * Runs rejectedAnnotation on one named variable or parameter.
 * @param {string} src - The demo source.
 * @param {string} fileName - The file name, which picks TS or JSDoc.
 * @param {string} name - The declaration name.
 * @returns {object} The checker and the helper's answer.
 */
function rejectedFor(src, fileName, name) {
  const {ts, checker, sourceFile} = specProgram(src, fileName);
  const values = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.Value);
  const symbol = values.find((candidate) => candidate.name === name);
  const found = rejectedAnnotation(ts, checker, symbol);
  return {checker, found};
}
// We want: the JSDoc Json typedef, which tsc rejects for recursing through
// an array, to hand back the value's own type and the typedef as target,
// because the variable alone reads as a dead any.
function testCircularJsdocTypedefIsRejected() {
  const src = `/** @typedef {string | number | boolean | null | Json[] | {[key: string]: Json}} Json */
  /** @type {Json} */
  const json = {a: [1, "two", null, {b: false}]};`;
  const {checker, found} = rejectedFor(src, 'example.js', 'json');
  if (found === undefined) {
    return false;
  }
  const inferred = checker.typeToString(found.inferred);
  return (
    found.annotation.getText() === 'Json' &&
    inferred === '{ a: (string | number | { b: boolean; } | null)[]; }' &&
    found.target !== undefined &&
    found.target.name === 'Json'
  );
}
// We want: every any the user wrote to stay untouched, because the
// checker's own any is a deliberate type, not a broken annotation.
function testDeliberateAnyIsNotRejected() {
  const src = `/** @typedef {any} Loose */
  /** @type {any} */
  const direct = 1;
  /** @type {Loose} */
  const viaAlias = 1;`;
  const direct = rejectedFor(src, 'example.js', 'direct');
  const viaAlias = rejectedFor(src, 'example.js', 'viaAlias');
  return direct.found === undefined && viaAlias.found === undefined;
}
// We want: const to keep its literal and let to widen, because that is what
// TypeScript infers for the same declarations without an annotation.
function testInferredTypeFollowsDeclarationKind() {
  const src = `const fixed: Missing = 4;
  let loose: Missing = 4;`;
  const fixed = rejectedFor(src, 'example.ts', 'fixed');
  const loose = rejectedFor(src, 'example.ts', 'loose');
  if (fixed.found === undefined || loose.found === undefined) {
    return false;
  }
  const fixedText = fixed.checker.typeToString(fixed.found.inferred);
  const looseText = loose.checker.typeToString(loose.found.inferred);
  return fixedText === '4' && looseText === 'number';
}
// We want: a name that resolves nowhere to leave the target undefined,
// because it has no declaration to preview and the caller must keep the
// clicked symbol instead.
function testUnresolvedNameHasNoTarget() {
  const src = 'const missing: Missing<string> = {a: 1};';
  const {found} = rejectedFor(src, 'example.ts', 'missing');
  return found !== undefined && found.target === undefined;
}
// We want: a declaration without an initializer to be skipped, because
// there is no value to infer a type from.
function testNoInitializerIsSkipped() {
  const src = 'let later: Missing;';
  const {found} = rejectedFor(src, 'example.ts', 'later');
  return found === undefined;
}
export const tests = [
  testCircularJsdocTypedefIsRejected,
  testDeliberateAnyIsNotRejected,
  testInferredTypeFollowsDeclarationKind,
  testUnresolvedNameHasNoTarget,
  testNoInitializerIsSkipped,
];
