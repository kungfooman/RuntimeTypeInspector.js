import {unionDisplayMembers} from './unionDisplayMembers.js';
import {specProgram} from '../spec-program.js';
/**
 * Reads the type of one declared variable from a strict program with the
 * real libs.
 * @param {string} src - The demo source.
 * @param {string} name - The variable name.
 * @returns {object} The compiler API, the checker and the variable type.
 */
function variableType(src, name) {
  const {ts, checker, sourceFile} = specProgram(src);
  const variables = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.Variable);
  const symbol = variables.find((candidate) => candidate.name === name);
  const type = checker.getTypeOfSymbol(symbol);
  return {ts, checker, type};
}
/**
 * Joins token texts the way the header renders them.
 * @param {Array<{text: string}>} tokens - The tokens.
 * @returns {string} The rendered text.
 */
function joined(tokens) {
  return tokens.map((token) => token.text).join('');
}
/**
 * Spells the display members of a variable's union with the checker.
 * @param {string} src - The demo source.
 * @param {string} name - The variable name.
 * @returns {Array<string>} The displayed members, spelled.
 */
function displayed(src, name) {
  const {ts, checker, type} = variableType(src, name);
  return unionDisplayMembers(ts, checker, type.types).map((member) => checker.typeToString(member));
}
// We want: null and undefined last, because TypeScript displays them there
// whatever their place in the checker's member list.
function testNullablesMoveLast() {
  const src = 'declare const maybe: undefined | number | null;';
  return JSON.stringify(displayed(src, 'maybe')) === JSON.stringify(['number', 'null', 'undefined']);
}
// We want: a false and true pair to read boolean and a complete enum to
// read its name, because TypeScript collapses both runs for display.
function testBooleanAndEnumCollapse() {
  const src = `enum Color {
    Red,
    Green,
  }
  declare const mixed: Color | boolean | 1;`;
  return JSON.stringify(displayed(src, 'mixed')) === JSON.stringify(['boolean', 'Color', '1']);
}
// We want: a partial enum run to stay member by member, because only a
// complete run is the enum itself.
function testPartialEnumStays() {
  const src = `enum Color {
    Red,
    Green,
    Blue,
  }
  declare const some: Color.Red | Color.Green;`;
  return JSON.stringify(displayed(src, 'some')) === JSON.stringify(['Color.Red', 'Color.Green']);
}
export const tests = [
  testNullablesMoveLast,
  testBooleanAndEnumCollapse,
  testPartialEnumStays,
];
