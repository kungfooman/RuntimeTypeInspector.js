import {boxScopeProbe} from './boxScopeProbe.js';
import {declarationParams} from './declarationParams.js';
import {typedefWrittenType} from './typedefWrittenType.js';
import {specService} from '../spec-program.js';
/**
 * Builds the view scope of one alias with the given values plus its body,
 * the way the editor holds them for a declaration preview.
 * @param {string} src - The demo source.
 * @param {string} aliasName - The alias whose preview is shown.
 * @param {Array<string>} args - The live input values.
 * @returns {object} The compiler API, the scope and the written body.
 */
function previewParts(src, aliasName, args) {
  const {ts, checker, sourceFile} = specService(src, 'example.ts');
  const aliases = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.TypeAlias);
  const alias = aliases.find((symbol) => symbol.name === aliasName);
  const declaration = alias === undefined ? undefined : alias.getDeclarations()[0];
  const declared = declaration === undefined ? [] : ts.getEffectiveTypeParameterDeclarations(declaration);
  const params = declarationParams(ts, checker, declared);
  const body = typedefWrittenType(ts, declaration);
  return {ts, checker, scope: {params, args}, body};
}
// We want: a bound template body to plan a scratch alias with the constraint
// and an application with the value, because the checker then substitutes
// and checks the value instead of a regex.
function testBoundTemplatePlansProbe() {
  const src = `type Greet<Name extends string> = \`hello \${Name}\`;`;
  const {ts, checker, scope, body} = previewParts(src, 'Greet', ['"Bob"']);
  const actual = boxScopeProbe(ts, checker, 'example.ts', body, scope);
  const expected = {
    prelude: `\ntype __DigScope__<Name extends string> = \`hello \${Name}\`;\n`,
    reference: '__DigScope__<"Bob">',
  };
  return JSON.stringify(actual) === JSON.stringify(expected);
}
// We want: a parameter the box does not mention to pass `never` when blank,
// because it cannot change the body yet must still satisfy its declaration.
function testUnmentionedBlankPassesNever() {
  const src = 'type Pair<First, Second> = [First, 1];';
  const {ts, checker, scope, body} = previewParts(src, 'Pair', ['string', '']);
  const actual = boxScopeProbe(ts, checker, 'example.ts', body, scope);
  return actual !== undefined && actual.reference === '__DigScope__<string, never>';
}
// We want: no plan when a mentioned input is blank, because evaluating a
// half-bound box would show a bare parameter as if it were the answer.
function testMentionedBlankDeclines() {
  const src = 'type Pair<First, Second> = [Second, First];';
  const {ts, checker, scope, body} = previewParts(src, 'Pair', ['string', ' ']);
  return boxScopeProbe(ts, checker, 'example.ts', body, scope) === undefined;
}
// We want: a reference body to decline, because `Double<Value>` opens its
// own generic view whose inputs inherit the outer values, which says more
// than its evaluated shape.
function testReferenceDeclines() {
  const src = `type Double<Value> = [Value, Value];
  type Quad<Value> = Double<Value>;`;
  const {ts, checker, scope, body} = previewParts(src, 'Quad', ['boolean']);
  return boxScopeProbe(ts, checker, 'example.ts', body, scope) === undefined;
}
export const tests = [
  testBoundTemplatePlansProbe,
  testUnmentionedBlankPassesNever,
  testMentionedBlankDeclines,
  testReferenceDeclines,
];
