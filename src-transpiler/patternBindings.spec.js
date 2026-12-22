import {parse          } from '@babel/parser';
import {deepEqualType  } from '../src-runtime/deepEqualType.js';
import {expandType     } from './expandType.js';
import {patternBindings} from './patternBindings.js';
import {runChecks      } from './runChecks.js';
/**
 * Runs the helper on the first parameter of a throwaway function.
 * @param {string} parameter - Source of the destructuring parameter.
 * @param {string} type - Type source of the destructured value.
 * @returns {object[]|undefined} The bindings.
 */
function bindingsOf(parameter, type) {
  const ast = parse(`function test(${parameter}) {}`);
  const [statement] = ast.program.body;
  const expanded = expandType(type);
  return patternBindings(statement.params[0], expanded);
}
// The variable is on the value side of a property, so a rename reports the
// new name: the key never becomes a variable. Swapped names must follow too.
function testRenameReportsTheVariable() {
  const bindings = bindingsOf('{a: b, b: a}', '{a: number, b: string}');
  const expected = [{
    name: 'b',
    type: 'number',
  }, {
    name: 'a',
    type: 'string',
  }];
  return deepEqualType(bindings, expected);
}
// Defaults wrap the variable without changing its name or type, both for
// the shorthand and for the renamed spelling.
function testDefaultsAreTransparent() {
  const bindings = bindingsOf('{a = 1, b: x = 2}', '{a: number, b: number}');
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
  const bindings = bindingsOf(parameter, '{a: {b: [string, {c: number}]}}');
  const expected = [{
    name: 'x',
    type: 'string',
  }, {
    name: 'c',
    type: 'number',
  }];
  return deepEqualType(bindings, expected);
}
// A hole has nothing to check, but it must not shift the positions of the
// elements after it.
function testHolesAreSkipped() {
  const bindings = bindingsOf('[, x]', '[string, number]');
  const expected = [{
    name: 'x',
    type: 'number',
  }];
  return deepEqualType(bindings, expected);
}
// A rest element collects positions no single type describes, so the whole
// pattern gives up instead of leaving the collected values unchecked.
function testRestHasNoBindings() {
  const array = bindingsOf('[x, ...others]', 'number[]');
  const object = bindingsOf('{a, ...others}', '{a: number, b: number}');
  return array === undefined && object === undefined;
}
// Quoted and numeric keys are static, so they select like identifiers do.
function testLiteralKeysSelectTheirProperty() {
  const bindings = bindingsOf("{'a-b': x, 0: y}", "{'a-b': number, 0: string}");
  const expected = [{
    name: 'x',
    type: 'number',
  }, {
    name: 'y',
    type: 'string',
  }];
  return deepEqualType(bindings, expected);
}
// A computed key is a runtime value: `[a]` must not be mistaken for the
// property `a`, so there is no type to pair the variable with.
function testComputedKeyIsNotGuessed() {
  const bindings = bindingsOf('{[a]: x}', '{a: number}');
  return bindings === undefined;
}
// Undocumented keys have no type, including names every object inherits: reading
// `constructor` off the property map would yield a function as the type.
function testInheritedNamesAreUndocumented() {
  const bindings = bindingsOf('{constructor: x}', '{a: number}');
  return bindings === undefined;
}
// A nested named type is only known at runtime, so its variables cannot be
// typed here, even though the sibling could.
function testNestedNamedTypeHasNoBindings() {
  const bindings = bindingsOf('{b, bag: {a}}', '{b: number, bag: Bag}');
  return bindings === undefined;
}
// Labelled tuple members are wrapper nodes no value can be inspected against,
// so they give up instead of pairing a type that would reject valid values.
function testLabelledTupleMemberHasNoBindings() {
  const bindings = bindingsOf('[x]', '[first: number]');
  return bindings === undefined;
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
  testHolesAreSkipped,
  testRestHasNoBindings,
  testLiteralKeysSelectTheirProperty,
  testComputedKeyIsNotGuessed,
  testInheritedNamesAreUndocumented,
  testNestedNamedTypeHasNoBindings,
  testLabelledTupleMemberHasNoBindings,
  testRenamedParameterRuns,
];
