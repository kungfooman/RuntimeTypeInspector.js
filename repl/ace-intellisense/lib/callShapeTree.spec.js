import {callShapeTree} from './callShapeTree.js';
import {callExpressionAtCallee} from './callExpressionAtCallee.js';
import {specService} from '../spec-program.js';
const factory = `function line<const A extends number, const B extends number, const C extends number>(a: A, b: B, c: C): [0, C, A, B, 0, 0, 0, 0] {
  return [0, c, a, b, 0, 0, 0, 0] as const;
}
`;
function rowsForCall(src, marker) {
  const {ts, checker, sourceFile} = specService(src);
  const call = callExpressionAtCallee(ts, sourceFile, src.indexOf(marker));
  const rows = call === undefined ? [] : callShapeTree(ts, checker, call);
  return {ts, checker, rows};
}
// We want: a const generic call to bind every type parameter, because each
// inferred argument is the interesting half of the signature.
function testConstGenericCallBindsTypeParameters() {
  const {rows} = rowsForCall(factory + `const good = line(1, 1, -0.5);`, 'line(1, 1, -0.5)');
  const bound = rows.filter(row => row.kind === 'typeparam');
  return bound.length === 3 && bound[0].label === 'A = 1' && bound[1].label === 'B = 1' && bound[2].label === 'C = -0.5' && bound.every(row => row.type !== undefined && row.symbol !== undefined);
}
// We want: every argument of a good call to pass its check, because the row
// must say what the argument is and what the parameter declared.
function testGoodCallPassesEveryArgument() {
  const {checker, rows} = rowsForCall(factory + `const good = line(1, 1, -0.5);`, 'line(1, 1, -0.5)');
  const checked = rows.filter(row => row.kind === 'argument');
  const first = checked[0];
  return checked.length === 3 && checked.every(row => row.matches === true) && first.label === 'a: 1 (expects A)' && first.symbol !== undefined && first.symbol.name === 'a' && checker.typeToString(first.type) === '1';
}
// We want: a wrong argument to fail its check, because the dig is the place
// that names which argument broke the call and what was expected.
function testWrongArgumentFailsItsCheck() {
  const {rows} = rowsForCall(factory + `const bad = line(1, "two", 3);`, 'line(1, "two", 3)');
  const checked = rows.filter(row => row.kind === 'argument');
  return checked.length === 3 && checked[0].matches === true && checked[1].matches === false && checked[1].label === 'b: "two" (expects B)' && checked[2].matches === true;
}
// We want: the return row to carry the instantiated tuple, because clicking
// it continues the dig into the tuple elements the factory builds.
function testReturnRowCarriesInstantiatedTuple() {
  const {rows} = rowsForCall(factory + `const good = line(1, 1, -0.5);`, 'line(1, 1, -0.5)');
  const returned = rows.filter(row => row.kind === 'return');
  return returned.length === 1 && returned[0].label === 'return: [0, -0.5, 1, 1, 0, 0, 0, 0]' && returned[0].type !== undefined && returned[0].symbol === undefined;
}
// We want: an indirect type parameter to bind nothing, because T inside
// T & {id: number} has no single inferred value and a wrong row is worse
// than a missing one. The argument check still applies.
function testIndirectTypeParameterBindsNothing() {
  const src = `function foo<T>(arg: T & {id: number}): T { return arg; }\nconst f = foo({id: 7, extra: "x"});`;
  const {rows} = rowsForCall(src, 'foo({id: 7');
  const bound = rows.filter(row => row.kind === 'typeparam');
  const checked = rows.filter(row => row.kind === 'argument');
  return bound.length === 0 && checked.length === 1 && checked[0].matches === true;
}
// We want: calling a non function to show the checker's recovery, because
// the resolved any signature is what the rest of the program sees, and the
// row keeps the dig honest about it instead of hiding the error.
function testErroneousCallShowsRecoveryRow() {
  const src = `const n = 5;\nconst v = n();`;
  const {ts, checker, sourceFile} = specService(src);
  const call = callExpressionAtCallee(ts, sourceFile, src.indexOf('n()'));
  const rows = call === undefined ? [] : callShapeTree(ts, checker, call);
  return rows.length === 1 && rows[0].kind === 'return' && rows[0].label === 'return: any';
}
const tests = [
  testConstGenericCallBindsTypeParameters,
  testGoodCallPassesEveryArgument,
  testWrongArgumentFailsItsCheck,
  testReturnRowCarriesInstantiatedTuple,
  testIndirectTypeParameterBindsNothing,
  testErroneousCallShowsRecoveryRow,
];
export {tests};
