import {parse         } from '@babel/parser';
import {isPatternParam} from './isPatternParam.js';
import {runChecks     } from './runChecks.js';
/**
 * Runs the helper on the first parameter of a throwaway function.
 * @param {string} parameter - Source of the parameter.
 * @returns {boolean} The verdict.
 */
function verdictOf(parameter) {
  const ast = parse(`function test(${parameter}) {}`);
  const [statement] = ast.program.body;
  return isPatternParam(statement.params[0]);
}
// Patterns leave no variable holding the passed value, whether or not a
// default is there to replace an absent one.
function testPatternsAreFound() {
  const sources = ['{a: x}', '[x]', '{a: x} = {}', '[x] = []', '{}', '[]'];
  return sources.every(verdictOf);
}
// Named parameters are readable by name, even when the default is an object.
function testNamedParametersAreNot() {
  const sources = ['a', 'a = {}', '...a'];
  return !sources.some(verdictOf);
}
// End to end: a default must not switch the check to the declared variables,
// so a wrong value the pattern never names is still reported, and an absent
// argument is fine because the default stands in for it.
function testUnnamedPropertyIsChecked() {
  const src = `
    /**
     * @param {{a: number, b: string}} param0 - The param0.
     * @returns {number} The result.
     */
    function read({a: x} = {a: 1, b: 'one'}) {
      return x;
    }
  `;
  return runChecks(src, 'read', (scope, {hits}) => {
    const {read} = scope;
    const valid = {
      a: 2,
      b: 'two',
    };
    const invalid = {
      a: 2,
      b: 3,
    };
    const before = hits.length;
    const results = [read(), read(valid)];
    const afterValid = hits.length;
    read(invalid);
    return (
      results.join() === '1,2' &&
      afterValid === before &&
      hits.length === before + 1
    );
  });
}
// The wrapper is an implementation detail: length and name of the arrow stay
// what JavaScript assigns to the original, and valid calls stay silent.
function testArrowKeepsLengthAndName() {
  const src = `
    /**
     * @param {{a: number}} param0 - The param0.
     * @param {number} factor - The factor.
     * @param {number} [offset] - The offset.
     * @returns {number} The result.
     */
    const scale = ({a: x}, factor, offset = 1) => x * factor + offset;
  `;
  return runChecks(src, 'scale', (scope, {hits}) => {
    const {scale} = scope;
    const before = hits.length;
    const result = scale({
      a: 2,
    }, 3);
    if (result !== 7 || hits.length !== before) {
      return false;
    }
    scale({
      a: 'wrong',
    }, 3);
    return (
      scale.length === 2 &&
      scale.name === 'scale' &&
      hits.length === before + 1
    );
  });
}
// A computed property names its arrow at runtime: the wrapper takes the
// place of the arrow, so it must receive that name just the same.
function testComputedPropertyNamesTheArrow() {
  const src = `
    const key = 'dynamic';
    const holder = {
      /**
       * @param {{a: number}} param0 - The param0.
       * @returns {number} The result.
       */
      [key]: ({a}) => a,
    };
  `;
  return runChecks(src, 'holder', (scope, {hits}) => {
    const before = hits.length;
    const {dynamic} = scope.holder;
    const result = dynamic({
      a: 1,
    });
    return dynamic.name === 'dynamic' && result === 1 && hits.length === before;
  });
}
// An ignored parameter emits no check, so the arrow needs no wrapper either.
function testIgnoredArrowStaysPlain() {
  const src = `
    /**
     * @ignoreRTI
     * @param {{a: number}} param0 - The param0.
     * @returns {number} The result.
     */
    const plain = ({a}) => a;
  `;
  return runChecks(src, 'plain', (scope, {hits}) => {
    const before = hits.length;
    scope.plain({
      a: 'wrong',
    });
    const source = scope.plain.toString();
    return hits.length === before && !source.includes('rtiOverloadStore');
  });
}
export const tests = [
  testPatternsAreFound,
  testNamedParametersAreNot,
  testUnnamedPropertyIsChecked,
  testArrowKeepsLengthAndName,
  testComputedPropertyNamesTheArrow,
  testIgnoredArrowStaysPlain,
];
