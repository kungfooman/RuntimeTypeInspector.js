import {specProgram, specService} from '../spec-program.js';
import {aliasWrittenReference} from './aliasWrittenReference.js';
const shapes = `interface Todo {
  title: string;
}
type PartialTodo = Partial<Todo>;
type TodoKeys = keyof Todo;
interface Boxed<Value> {
  value: Value;
}
`;
/**
 * A reference right hand side comes back intact, because the declaration
 * still spells the target and the arguments the evaluated type forgot.
 * @returns {boolean} True when the Partial reference survives.
 */
function testReferenceRightHandSurvives() {
  const {ts, checker, sourceFile} = specProgram(shapes);
  const found = [];
  ts.forEachChild(sourceFile, (node) => {
    if (ts.isTypeAliasDeclaration(node)) {
      found.push(node);
    }
  });
  const decl = found.find((node) => node.name.text === 'PartialTodo');
  const symbol = checker.getSymbolAtLocation(decl.name);
  const reference = aliasWrittenReference(ts, symbol);
  return reference !== undefined && reference.typeName.getText() === 'Partial' && reference.typeArguments?.length === 1;
}
/**
 * A keyof right hand side declines, because it is an operator, not a
 * reference, and the keyof recovery owns that shape instead.
 * @returns {boolean} True when the keyof alias is left alone.
 */
function testKeyofRightHandDeclines() {
  const {ts, checker, sourceFile} = specProgram(shapes);
  const found = [];
  ts.forEachChild(sourceFile, (node) => {
    if (ts.isTypeAliasDeclaration(node)) {
      found.push(node);
    }
  });
  const decl = found.find((node) => node.name.text === 'TodoKeys');
  const symbol = checker.getSymbolAtLocation(decl.name);
  return aliasWrittenReference(ts, symbol) === undefined;
}
/**
 * A non alias declaration declines, because interfaces have no right hand
 * type to recover and must keep their existing abstract view.
 * @returns {boolean} True when the interface is left alone.
 */
function testInterfaceDeclines() {
  const {ts, checker, sourceFile} = specProgram(shapes);
  let target;
  ts.forEachChild(sourceFile, (node) => {
    if (ts.isInterfaceDeclaration(node) && node.name.text === 'Todo') {
      target = node;
    }
  });
  const symbol = checker.getSymbolAtLocation(target.name);
  return aliasWrittenReference(ts, symbol) === undefined;
}
/**
 * A missing symbol declines, because there is no declaration to read a
 * right hand side from.
 * @returns {boolean} True when undefined stays undefined.
 */
function testMissingSymbolDeclines() {
  const {ts} = specProgram(shapes);
  return aliasWrittenReference(ts, undefined) === undefined;
}
/**
 * A JSDoc reference right hand side comes back intact, because the type
 * expression wraps the same reference TypeScript spells directly.
 * @returns {boolean} True when the JSDoc reference survives.
 */
function testJsdocReferenceSurvives() {
  const {ts, checker, sourceFile} = specService(`/** @template T\n * @typedef {T} Box */\n/** @typedef {Box<6>} X */\nconst keep = 1;`, 'example.js');
  const symbol = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.TypeAlias).find((candidate) => candidate.name === 'X');
  const reference = aliasWrittenReference(ts, symbol);
  return reference !== undefined && reference.typeName.getText() === 'Box' && reference.typeArguments?.length === 1;
}
export const tests = [testReferenceRightHandSurvives, testKeyofRightHandDeclines, testInterfaceDeclines, testMissingSymbolDeclines, testJsdocReferenceSurvives];
