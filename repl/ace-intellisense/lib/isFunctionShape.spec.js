import {isFunctionShape} from './isFunctionShape.js';
import {specProgram} from '../spec-program.js';
/**
 * Reads the declared type of one alias from a strict program.
 * @param {string} src - The demo source.
 * @param {string} name - The alias name.
 * @returns {object} The compiler API and the alias type.
 */
function aliasType(src, name) {
  const {ts, checker, sourceFile} = specProgram(src);
  const aliases = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.TypeAlias);
  const symbol = aliases.find((candidate) => candidate.name === name);
  const type = checker.getDeclaredTypeOfSymbol(symbol);
  return {ts, type};
}
// We want: call and construct types to count, because both spell as an
// arrow that needs grouping next to an operator.
function testArrowsAreFunctionShapes() {
  const src = `type Handler = () => void;
  type Factory = new () => Date;`;
  const handler = aliasType(src, 'Handler');
  const factory = aliasType(src, 'Factory');
  return isFunctionShape(handler.type) && isFunctionShape(factory.type);
}
// We want: a callable object with properties to be excluded, because it
// spells inside braces and needs no grouping.
function testCallableWithPropertiesIsNot() {
  const src = 'type Callable = {(): void; name: string};';
  const {type} = aliasType(src, 'Callable');
  return isFunctionShape(type) === false;
}
// We want: plain objects and primitives to be excluded, because they have
// no signatures at all.
function testPlainTypesAreNot() {
  const src = `type Plain = {a: 1};
  type Word = string;`;
  const plain = aliasType(src, 'Plain');
  const word = aliasType(src, 'Word');
  return isFunctionShape(plain.type) === false && isFunctionShape(word.type) === false;
}
export const tests = [
  testArrowsAreFunctionShapes,
  testCallableWithPropertiesIsNot,
  testPlainTypesAreNot,
];
