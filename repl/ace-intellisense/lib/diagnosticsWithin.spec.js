import {diagnosticsWithin} from './diagnosticsWithin.js';
import {specProgram} from '../spec-program.js';
/**
 * Builds a program and hands back its semantic diagnostics, a finder for
 * the first node whose text equals a snippet, and a lookup for alias
 * declarations, which the finder cannot reach for JSDoc typedefs because
 * forEachChild does not descend into comments.
 * @param {string} src - The demo source.
 * @param {string} fileName - The file name, which picks TS or JSDoc.
 * @returns {object} The compiler API, the diagnostics and the finder.
 */
function programFor(src, fileName) {
  const {ts, program, checker, sourceFile} = specProgram(src, fileName);
  const diagnostics = program.getSemanticDiagnostics(sourceFile);
  const find = (text) => {
    let match;
    const visit = (node) => {
      if (match === undefined && node.getText() === text) {
        match = node;
      }
      ts.forEachChild(node, visit);
    };
    ts.forEachChild(sourceFile, visit);
    return match;
  };
  const aliasDeclaration = (name) => {
    const aliases = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.TypeAlias);
    const symbol = aliases.find((candidate) => candidate.name === name);
    return symbol.getDeclarations()[0];
  };
  return {ts, diagnostics, find, aliasDeclaration};
}
// We want: a diagnostic inside the given node, because TS2304 sits right
// on the unresolved name in the annotation.
function testPicksDiagnosticInsideNode() {
  const src = `const missing: Missing = {a: 1};
  const other: Unknown = 1;`;
  const {ts, diagnostics, find} = programFor(src, 'example.ts');
  const annotation = find('Missing');
  const problems = diagnosticsWithin(ts, diagnostics, [annotation]);
  return problems.length === 1 && problems[0].code === 2304;
}
// We want: the typedef's own diagnostic found through its declaration,
// because tsc reports TS2456 on the typedef name, not at the variable.
function testFindsTypedefReason() {
  const src = `/** @typedef {string | Json[]} Json */
  /** @type {Json} */
  const json = ["a"];`;
  const {ts, diagnostics, aliasDeclaration} = programFor(src, 'example.js');
  const typedef = aliasDeclaration('Json');
  const problems = diagnosticsWithin(ts, diagnostics, [typedef]);
  return problems.length === 1 && problems[0].code === 2456;
}
// We want: overlapping nodes to report a diagnostic once and nodes without
// problems to add nothing, because the note lists each reason one time.
function testOverlapReportsOnce() {
  const src = 'const missing: Missing = {a: 1};';
  const {ts, diagnostics, find} = programFor(src, 'example.ts');
  const annotation = find('Missing');
  const declaration = find('missing: Missing = {a: 1}');
  const value = find('{a: 1}');
  const problems = diagnosticsWithin(ts, diagnostics, [annotation, declaration, value]);
  const clean = diagnosticsWithin(ts, diagnostics, [value]);
  return problems.length === 1 && clean.length === 0;
}
export const tests = [
  testPicksDiagnosticInsideNode,
  testFindsTypedefReason,
  testOverlapReportsOnce,
];
