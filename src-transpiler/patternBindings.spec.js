import {parse          } from '@babel/parser';
import {deepEqualType  } from '../src-runtime/deepEqualType.js';
import {expandType     } from './expandType.js';
import {patternBindings} from './patternBindings.js';
import {runChecks      } from './runChecks.js';
/**
 * Runs the helper on the first parameter of a throwaway function.
 * @param {string} parameter - Source of the destructuring parameter.
 * @param {string} type - Type source of the destructured value.
 * @returns {{bindings: object[], warnings: string[]}} Bindings and warnings.
 */
function bindingsOf(parameter, type) {
  const ast = parse(`function test(${parameter}) {}`);
  const [statement] = ast.program.body;
  const expanded = expandType(type);
  const warnings = [];
  const bindings = patternBindings(
    statement.params[0],
    expanded,
    message => warnings.push(message),
  );
  return {bindings, warnings};
}
// The variable is on the value side of a property, so a rename reports the
// new name: the key never becomes a variable. Swapped names must follow too.
function testRenameReportsTheVariable() {
  const {bindings, warnings} = bindingsOf('{a: b, b: a}', '{a: number, b: string}');
  const expected = [{
    name: 'b',
    type: 'number',
  }, {
    name: 'a',
    type: 'string',
  }];
  return deepEqualType(bindings, expected) && warnings.length === 0;
}
// Defaults wrap the variable without changing its name or type, both for
// the shorthand and for the renamed spelling.
function testDefaultsAreTransparent() {
  const {bindings} = bindingsOf('{a = 1, b: x = 2}', '{a: number, b: number}');
  const expected = [{
    name: 'a',
    type: 'number',
  }, {
    name: 'x',
    type: 'number',
  }];
  return deepEqualType(bindings, expected);
}
// Nested patterns declare only their leaves, so the outer keys stay absent.
function testNestedPatternsReportLeaves() {
  const parameter = '{a: {b: [x, {c}]}}';
  const {bindings} = bindingsOf(parameter, '{a: {b: [string, {c: number}]}}');
  const expected = [{
    name: 'x',
    type: 'string',
  }, {
    name: 'c',
    type: 'number',
  }];
  return deepEqualType(bindings, expected);
}
// Holes and rest elements have nothing to check, but they must not shift the
// positions of the elements around them.
function testHolesAndRestAreSkipped() {
  const {bindings, warnings} = bindingsOf('[, x, ...others]', '[string, number, boolean]');
  const expected = [{
    name: 'x',
    type: 'number',
  }];
  return deepEqualType(bindings, expected) && warnings.length === 0;
}
// A computed key is a runtime value: `[a]` must not be mistaken for the
// property `a`, so it warns instead of guessing a type.
function testComputedKeyIsNotGuessed() {
  const {bindings, warnings} = bindingsOf('{[a]: x}', '{a: number}');
  return bindings.length === 0 && warnings.length === 1;
}
// Undocumented keys warn, including names every object inherits: reading
// `constructor` off the property map would yield a function as the type.
function testInheritedNamesAreUndocumented() {
  const {bindings, warnings} = bindingsOf('{constructor: x}', '{a: number}');
  return bindings.length === 0 && warnings.length === 1;
}
// A nested named type is only known at runtime, so its variables are
// reported as unresolvable instead of emitting a check on a missing name.
function testNestedNamedTypeWarns() {
  const {bindings, warnings} = bindingsOf('{bag: {a}}', '{bag: Bag}');
  return bindings.length === 0 && warnings.length === 1;
}
// Labelled tuple members are wrapper nodes no value can be inspected against,
// so they warn instead of emitting a check that would reject valid values.
function testLabelledTupleMemberWarns() {
  const {bindings, warnings} = bindingsOf('[x]', '[first: number]');
  return bindings.length === 0 && warnings.length === 1;
}
// End to end: the emitted check reads the renamed variable, so valid calls
// run silently and a wrong value is reported exactly once.
function testRenamedParameterRuns() {
  const src = `
    /**
     * @param {{a: number}} [param0] - The param0.
     * @returns {number} The result.
     */
    function double({a: x} = {a: 1}) {
      return x + x;
    }
  `;
  return runChecks(src, 'double', (scope, {hits}) => {
    const before = hits.length;
    const byDefault = scope.double();
    const renamed = scope.double({
      a: 10,
    });
    if (byDefault !== 2 || renamed !== 20 || hits.length !== before) {
      return false;
    }
    scope.double({
      a: 'wrong',
    });
    return hits.length === before + 1;
  });
}
export const tests = [
  testRenameReportsTheVariable,
  testDefaultsAreTransparent,
  testNestedPatternsReportLeaves,
  testHolesAndRestAreSkipped,
  testComputedKeyIsNotGuessed,
  testInheritedNamesAreUndocumented,
  testNestedNamedTypeWarns,
  testLabelledTupleMemberWarns,
  testRenamedParameterRuns,
];
