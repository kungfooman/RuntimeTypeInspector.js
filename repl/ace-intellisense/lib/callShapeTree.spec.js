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
  return bound.length === 3 && bound[0].label === 'A = 1 (extends number)' && bound[1].label === 'B = 1 (extends number)' && bound[2].label === 'C = -0.5 (extends number)' && bound.every(row => row.type !== undefined && row.symbol !== undefined);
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
// We want: an indirect type parameter to bind its inferred value, because
// the checker's inference record names T even inside T & {id: number},
// where the direct parameter scan sees no single binding.
function testIndirectTypeParameterBindsInferred() {
  const src = `function foo<T>(arg: T & {id: number}): T { return arg; }\nconst f = foo({id: 7, extra: "x"});`;
  const {rows} = rowsForCall(src, 'foo({id: 7');
  const bound = rows.filter(row => row.kind === 'typeparam');
  const checked = rows.filter(row => row.kind === 'argument');
  return bound.length === 1 && bound[0].label === 'T = { id: number; extra: string; }' && checked.length === 1 && checked[0].matches === true;
}
// We want: the direct parameter scan to survive an old compiler, because a
// custom ?ts= build predating the inference record still binds A in a: A,
// so the fallback keeps working where the record API is missing.
function testFallbackScanBindsDirectParameters() {
  const src = factory + `const good = line(1, 1, -0.5);`;
  const {ts, checker, sourceFile} = specService(src);
  const legacy = new Proxy(checker, {
    get(target, property) {
      if (property === 'getTypeArgumentsForResolvedSignature') {
        return undefined;
      }
      const value = target[property];
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
  const call = callExpressionAtCallee(ts, sourceFile, src.indexOf('line(1, 1, -0.5)'));
  const rows = call === undefined ? [] : callShapeTree(ts, legacy, call);
  const bound = rows.filter(row => row.kind === 'typeparam');
  return bound.length === 3 && bound[0].label === 'A = 1 (extends number)' && bound[1].label === 'B = 1 (extends number)' && bound[2].label === 'C = -0.5 (extends number)';
}
// We want: an unconstrained parameter to bind bare, because with no
// We want: an unconstrained parameter to bind bare, because with no
// declared constraint there is nothing to explain, so the row stays short.
function testUnconstrainedParameterBindsBare() {
  const src = `function id<X>(x: X): X { return x; }\nconst v = id("s");`;
  const {rows} = rowsForCall(src, 'id("s")');
  const bound = rows.filter(row => row.kind === 'typeparam');
  return bound.length === 1 && bound[0].label === 'X = "s"';
}
// We want: a plain call to bind nothing, because a function without type
// parameters offers no bindings, only checked arguments and a return row.
function testPlainCallBindsNoTypeParameters() {
  const src = `function plain(a, b) { return [a, b]; }\nconst q = plain(1, "s");`;
  const {rows} = rowsForCall(src, 'plain(1, "s")');
  const bound = rows.filter(row => row.kind === 'typeparam');
  const checked = rows.filter(row => row.kind === 'argument');
  const returned = rows.filter(row => row.kind === 'return');
  return bound.length === 0 && checked.length === 2 && checked.every(row => row.matches === true) && returned.length === 1;
}
// We want: a surplus argument to get its own row, because the check needs a
// place for values no parameter claims, without blaming a parameter.
function testExtraArgumentGetsItsOwnRow() {
  const src = `function single(a) { return a; }\nconst v = single(1, 2);`;
  const {rows} = rowsForCall(src, 'single(1, 2)');
  const checked = rows.filter(row => row.kind === 'argument');
  return checked.length === 2 && checked[0].matches === true && checked[1].matches === undefined && checked[1].label === 'extra argument: 2' && checked[1].symbol === undefined;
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
// We want: a JSDoc function template to show its constraint like a
// TypeScript one, because a .js function declares `@template {string}` in
// a tag, where the declaration's own typeParameters list never looks.
function testJsdocFunctionTemplateShowsConstraint() {
  const src = `/**
   * @template {string} Name - The greeted name
   * @param {Name} name - The name to greet
   * @returns {\`hello \${Name}\`} The greeting
   */
  function greet(name) {
    return /** @type {\`hello \${Name}\`} */ (\`hello \${name}\`);
  }
  const greeted = greet("Bob");`;
  const {ts, checker, sourceFile} = specService(src, 'example.js');
  const call = callExpressionAtCallee(ts, sourceFile, src.indexOf('greet("Bob")'));
  const rows = call === undefined ? [] : callShapeTree(ts, checker, call);
  const bound = rows.filter((row) => row.kind === 'typeparam');
  const labels = bound.map((row) => row.label);
  return JSON.stringify(labels) === JSON.stringify(['Name = "Bob" (extends string)']);
}
const tests = [
  testJsdocFunctionTemplateShowsConstraint,
  testConstGenericCallBindsTypeParameters,
  testGoodCallPassesEveryArgument,
  testWrongArgumentFailsItsCheck,
  testReturnRowCarriesInstantiatedTuple,
  testIndirectTypeParameterBindsInferred,
  testFallbackScanBindsDirectParameters,
  testUnconstrainedParameterBindsBare,
  testPlainCallBindsNoTypeParameters,
  testExtraArgumentGetsItsOwnRow,
  testErroneousCallShowsRecoveryRow,
];
export {tests};
