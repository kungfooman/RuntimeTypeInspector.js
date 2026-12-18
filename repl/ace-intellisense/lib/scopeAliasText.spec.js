import {scopeAliasText} from './scopeAliasText.js';
import {specService} from '../spec-program.js';
// We want: the TypeScript spelling to declare every parameter with its
// constraint, because the checker enforces constraints only on a real
// declaration.
function testTypeScriptSpelling() {
  const params = [{name: 'Name', constraint: 'string'}, {name: 'Other', constraint: undefined}];
  const actual = scopeAliasText('example.ts', '__DigScope__', params, '[Name, Other]');
  return actual === '\ntype __DigScope__<Name extends string, Other> = [Name, Other];\n';
}
/**
 * Appends the scratch alias plus one application to a JavaScript file and
 * returns the diagnostic codes past the original text.
 * @param {string} application - The type expression applying the scratch alias.
 * @returns {Array<number>} The diagnostic codes the probe text caused.
 */
function javaScriptProbeCodes(application) {
  const original = 'const keep = 1;';
  const params = [{name: 'Name', constraint: 'string'}];
  const body = `\`hello \${Name}\``;
  const scope = scopeAliasText('example.js', '__DigScope__', params, body);
  const src = original + scope + '/** @typedef {' + application + '} __DigProbe__ */\n';
  const {program, sourceFile} = specService(src, 'example.js');
  const semantic = program.getSemanticDiagnostics(sourceFile);
  const syntactic = program.getSyntacticDiagnostics(sourceFile);
  const diagnostics = semantic.concat(syntactic);
  return diagnostics.map((diagnostic) => diagnostic.code);
}
// We want: the JavaScript spelling to be clean JSDoc, because any problem
// in the probe text is shown to the user as the checker's verdict.
function testJavaScriptSpellingIsClean() {
  const codes = javaScriptProbeCodes('__DigScope__<"Bob">');
  return codes.length === 0;
}
// We want: the JavaScript spelling to enforce the constraint, because a
// template tag without its `{string}` would silently accept a number.
function testJavaScriptSpellingEnforcesConstraint() {
  const codes = javaScriptProbeCodes('__DigScope__<1>');
  // 2344: Type does not satisfy the constraint.
  return codes.includes(2344);
}
export const tests = [
  testTypeScriptSpelling,
  testJavaScriptSpellingIsClean,
  testJavaScriptSpellingEnforcesConstraint,
];
