import {parse              } from '@babel/parser';
import {checksWholeArgument} from './checksWholeArgument.js';
import {expandType         } from './expandType.js';
import {runChecks          } from './runChecks.js';
/**
 * Runs the helper on the first parameter of a throwaway function.
 * @param {string} parameter - Source of the parameter.
 * @param {string} type - Type source of the parameter.
 * @returns {boolean} The verdict.
 */
function verdictOf(parameter, type) {
  const ast = parse(`function test(${parameter}) {}`);
  const [statement] = ast.program.body;
  const expanded = expandType(type);
  return checksWholeArgument(statement.params[0], expanded);
}
// A bare pattern leaves no variable holding the documented value, so the
// passed argument is the only thing the check can read.
function testBarePatternsReadTheArgument() {
  const object = verdictOf('{a: x}', '{a: number}');
  const array = verdictOf('[x]', 'number[]');
  return object && array;
}
// Named parameters stay readable by name, with and without a default.
function testNamedParametersReadTheVariable() {
  const plain = verdictOf('a', 'number');
  const defaulted = verdictOf('a = 1', 'number');
  return !plain && !defaulted;
}
// A default is only visible in the declared variables, so written-out
// property types keep the check on them, while a named type cannot be split.
function testDefaultedPatternDependsOnType() {
  const written = verdictOf('{a} = {a: 1}', '{a: number}');
  const named = verdictOf('{a} = {a: 1}', 'Bag');
  return !written && named;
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
  testBarePatternsReadTheArgument,
  testNamedParametersReadTheVariable,
  testDefaultedPatternDependsOnType,
  testArrowKeepsLengthAndName,
  testComputedPropertyNamesTheArrow,
  testIgnoredArrowStaysPlain,
];
