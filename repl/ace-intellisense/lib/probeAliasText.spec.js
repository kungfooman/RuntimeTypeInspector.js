import {probeAliasText} from './probeAliasText.js';
import {specService} from '../spec-program.js';
// We want: a TypeScript file to get a type alias probe, because that is the
// alias syntax a .ts file accepts.
function testTypeScriptSpellsTypeAlias() {
  const actual = probeAliasText('example.ts', '__DigProbe__', 'Flip<Todo, 1>');
  return actual === '\ntype __DigProbe__ = Flip<Todo, 1>;\n';
}
// We want: a JavaScript file to get a JSDoc typedef probe, because a type
// alias in a .js file is TypeScript only syntax the checker reports.
function testJavaScriptSpellsTypedef() {
  const actual = probeAliasText('example.js', '__DigProbe__', 'Flip<Todo, 1>');
  return actual === '\n/** @typedef {Flip<Todo, 1>} __DigProbe__ */\n';
}
// We want: the JavaScript probe to add no diagnostic of its own, because
// every problem past the original text is shown to the user as the
// checker's verdict on their input, so the spelling itself must be clean.
function testJavaScriptProbeIsClean() {
  const original = `/**
   * @template A
   * @template B
   * @typedef {[B, A]} Flip
   */
  const keep = 1;`;
  const probe = probeAliasText('example.js', '__DigProbe__', 'Flip<string, {a: 1}>');
  const src = original + probe;
  const {program, sourceFile} = specService(src, 'example.js');
  const semantic = program.getSemanticDiagnostics(sourceFile);
  const syntactic = program.getSyntacticDiagnostics(sourceFile);
  const diagnostics = semantic.concat(syntactic);
  return diagnostics.length === 0;
}
// We want: the old TypeScript spelling in a JavaScript file to be reported,
// because that report is exactly the bogus error the JSDoc dig showed, so
// this pins why the language has to pick the spelling.
function testTypeAliasInJavaScriptIsReported() {
  const original = 'const keep = 1;';
  const probe = probeAliasText('example.ts', '__DigProbe__', 'string');
  const src = original + probe;
  const {program, sourceFile} = specService(src, 'example.js');
  // TypeScript files this complaint among the syntactic diagnostics of a
  // JavaScript file, which the probe reads alongside the semantic ones.
  const syntactic = program.getSyntacticDiagnostics(sourceFile);
  const codes = syntactic.map((diagnostic) => diagnostic.code);
  return codes.includes(8008);
}
export const tests = [
  testTypeScriptSpellsTypeAlias,
  testJavaScriptSpellsTypedef,
  testJavaScriptProbeIsClean,
  testTypeAliasInJavaScriptIsReported,
];
