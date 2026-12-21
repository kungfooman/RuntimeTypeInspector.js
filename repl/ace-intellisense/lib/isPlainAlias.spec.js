import {specProgram, specService} from '../spec-program.js';
import {isPlainAlias} from './isPlainAlias.js';
const shapes = `interface Todo {
  title: string;
}
type PartialTodo = Partial<Todo>;
type Double<Value> = [Value, Value];
`;
/**
 * Finds one alias declaration by name, because every case below starts from
 * the handle at the cursor.
 * @param {object} program - The spec program with checker and source.
 * @param {string} name - The alias name to look up.
 * @returns {import('typescript').Symbol|undefined} The handle, if any.
 */
function symbolFor(program, name) {
  const {ts, checker, sourceFile} = program;
  let target;
  ts.forEachChild(sourceFile, (node) => {
    if (ts.isTypeAliasDeclaration(node) && node.name.text === name) {
      target = node;
    }
  });
  if (target === undefined) {
    return undefined;
  }
  return checker.getSymbolAtLocation(target.name);
}
/**
 * A bare alias counts as plain, because PartialTodo declares no parameters
 * and its click must stay on the resolved shape with no Inputs section.
 * @returns {boolean} True when PartialTodo counts as plain.
 */
function testBareAliasCountsAsPlain() {
  const program = specProgram(shapes);
  return isPlainAlias(program.ts, symbolFor(program, 'PartialTodo')) === true;
}
/**
 * A generic alias is not plain, because Double declares Value and its click
 * keeps the abstract input the live view specializes.
 * @returns {boolean} True when Double is left alone.
 */
function testGenericAliasIsNotPlain() {
  const program = specProgram(shapes);
  return isPlainAlias(program.ts, symbolFor(program, 'Double')) === false;
}
/**
 * An interface is not plain, because interfaces keep their existing
 * declaration path instead of the alias gate.
 * @returns {boolean} True when Todo is left alone.
 */
function testInterfaceIsNotPlain() {
  const program = specProgram(shapes);
  const {ts, checker, sourceFile} = program;
  let target;
  ts.forEachChild(sourceFile, (node) => {
    if (ts.isInterfaceDeclaration(node) && node.name.text === 'Todo') {
      target = node;
    }
  });
  const symbol = checker.getSymbolAtLocation(target.name);
  return isPlainAlias(ts, symbol) === false;
}
/**
 * A missing symbol is not plain, because there is no declaration to read
 * parameters from and the caller keeps its existing fallback.
 * @returns {boolean} True when undefined stays false.
 */
function testMissingSymbolIsNotPlain() {
  const {ts} = specProgram(shapes);
  return isPlainAlias(ts, undefined) === false;
}
/**
 * A JSDoc typedef without a template is plain, because no template tag
 * means no parameters and the dig stays on the resolved shape.
 * @returns {boolean} True when the JSDoc typedef counts as plain.
 */
function testJsdocBareTypedefCountsAsPlain() {
  const program = specService(`/** @typedef {1 | 2} X */\nconst keep = 1;`, 'example.js');
  const symbol = program.checker.getSymbolsInScope(program.sourceFile, program.ts.SymbolFlags.TypeAlias).find((candidate) => candidate.name === 'X');
  return isPlainAlias(program.ts, symbol) === true;
}
/**
 * A JSDoc typedef with a template is not plain, because the template tag
 * declares the input the live view specializes.
 * @returns {boolean} True when the JSDoc generic is left alone.
 */
function testJsdocGenericTypedefIsNotPlain() {
  const program = specService(`/** @template T\n * @typedef {T} Box */\nconst keep = 1;`, 'example.js');
  const symbol = program.checker.getSymbolsInScope(program.sourceFile, program.ts.SymbolFlags.TypeAlias).find((candidate) => candidate.name === 'Box');
  return isPlainAlias(program.ts, symbol) === false;
}
export const tests = [testBareAliasCountsAsPlain, testGenericAliasIsNotPlain, testInterfaceIsNotPlain, testMissingSymbolIsNotPlain, testJsdocBareTypedefCountsAsPlain, testJsdocGenericTypedefIsNotPlain];
