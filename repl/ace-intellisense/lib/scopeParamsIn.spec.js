import {scopeParamsIn} from './scopeParamsIn.js';
import {declarationParams} from './declarationParams.js';
import {typedefWrittenType} from './typedefWrittenType.js';
import {specService} from '../spec-program.js';
/**
 * Reads one alias's parameters (with symbols) and its written body.
 * @param {string} src - The demo source.
 * @param {string} aliasName - The alias to read.
 * @returns {object} The compiler API, the parameters and the body node.
 */
function aliasParts(src, aliasName) {
  const {ts, checker, sourceFile} = specService(src, 'example.ts');
  const aliases = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.TypeAlias);
  const alias = aliases.find((symbol) => symbol.name === aliasName);
  const declaration = alias === undefined ? undefined : alias.getDeclarations()[0];
  const declared = declaration === undefined ? [] : ts.getEffectiveTypeParameterDeclarations(declaration);
  const params = declarationParams(ts, checker, declared);
  const body = typedefWrittenType(ts, declaration);
  return {ts, checker, params, body};
}
// We want: only the parameters the body mentions, in declaration order and
// once each, because the probe needs values exactly for those.
function testListsMentionedParamsOnce() {
  const src = 'type Pick3<First, Unused, Third> = [Third, First, Third];';
  const {ts, checker, params, body} = aliasParts(src, 'Pick3');
  const found = scopeParamsIn(ts, checker, body, params);
  return JSON.stringify(found) === JSON.stringify([0, 2]);
}
// We want: a mapped key spelled like a parameter not to count, because it
// is its own declaration, and only the symbol tells the two apart.
function testShadowingKeyDoesNotCount() {
  const src = 'type Keyed<Key> = {[Key in "a"]: Key};';
  const {ts, checker, params, body} = aliasParts(src, 'Keyed');
  const found = scopeParamsIn(ts, checker, body, params);
  return JSON.stringify(found) === JSON.stringify([]);
}
// We want: parameters inside template spans to count, because a template
// body is the most common box that needs the enclosing values.
function testTemplateSpansCount() {
  const src = `type Greet<Name extends string> = \`hello \${Name}\`;`;
  const {ts, checker, params, body} = aliasParts(src, 'Greet');
  const found = scopeParamsIn(ts, checker, body, params);
  return JSON.stringify(found) === JSON.stringify([0]);
}
export const tests = [
  testListsMentionedParamsOnce,
  testShadowingKeyDoesNotCount,
  testTemplateSpansCount,
];
