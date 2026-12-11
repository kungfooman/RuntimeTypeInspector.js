import {isReadonlyArrayType} from './isReadonlyArrayType.js';
import {specProgram} from '../spec-program.js';
function typeOfFirstVariable(checker, sourceFile) {
  const statement = sourceFile.statements[0];
  return checker.getTypeAtLocation(statement.declarationList.declarations[0].name);
}
// We want: a mutable array to report false, because only readonly arrays
// take the structural readonly rendering branch.
function testMutableArrayIsFalse() {
  const src = `const values: Array<string> = [];`;
  const {ts, checker, sourceFile} = specProgram(src);
  return isReadonlyArrayType(ts, checker, typeOfFirstVariable(checker, sourceFile)) === false;
}
// We want: a readonly array to report true, because the tooltip must print
// `readonly string[]` instead of the alias.
function testReadonlyArrayIsTrue() {
  const src = `const values: ReadonlyArray<string> = [];`;
  const {ts, checker, sourceFile} = specProgram(src);
  return isReadonlyArrayType(ts, checker, typeOfFirstVariable(checker, sourceFile)) === true;
}
// We want: a plain string to report false, because non reference types never
// match the readonly array target.
function testPrimitiveIsFalse() {
  const src = `const value: string = '';`;
  const {ts, checker, sourceFile} = specProgram(src);
  return isReadonlyArrayType(ts, checker, typeOfFirstVariable(checker, sourceFile)) === false;
}
const tests = [
  testMutableArrayIsFalse,
  testReadonlyArrayIsTrue,
  testPrimitiveIsFalse,
];
export {tests};
