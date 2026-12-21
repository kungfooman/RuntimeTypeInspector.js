import {signatureTokens} from './signatureTokens.js';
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
// We want: type parameters, optional and rest parameters spelled from the
// signature's own facts, because `(value: T, opt: number, more: string[])`
// would be a different function.
function testGenericOptionalRestSignature() {
  const src = `type Fn = <T extends string>(value: T, opt?: number, ...more: string[]) => T;
  declare const fn: Fn;`;
  const {ts, checker, type} = variableType(src, 'fn');
  const [signature] = type.getCallSignatures();
  const tokens = signatureTokens(ts, checker, signature, {construct: false, arrow: true}, []);
  return joined(tokens) === '<T extends string>(value: T, opt?: number | undefined, ...more: string[]) => T';
}
// We want: the construct and colon forms, because a construct signature
// inside braces reads `new (): Date`.
function testConstructColonForm() {
  const src = `type Both = {(x: number): string; new (): Date};
  declare const both: Both;`;
  const {ts, checker, type} = variableType(src, 'both');
  const [signature] = type.getConstructSignatures();
  const tokens = signatureTokens(ts, checker, signature, {construct: true, arrow: false}, []);
  return joined(tokens) === 'new (): Date';
}
// We want: parameter and return types to stay clickable, because the
// header digs every part of a signature.
function testPartsStayLinked() {
  const src = `type Fn = (name: string) => number;
  declare const fn: Fn;`;
  const {ts, checker, type} = variableType(src, 'fn');
  const [signature] = type.getCallSignatures();
  const tokens = signatureTokens(ts, checker, signature, {construct: false, arrow: true}, []);
  const linked = tokens.filter((token) => token.link === 'type').map((token) => token.text);
  return JSON.stringify(linked) === JSON.stringify(['string', 'number']);
}
export const tests = [
  testGenericOptionalRestSignature,
  testConstructColonForm,
  testPartsStayLinked,
];
