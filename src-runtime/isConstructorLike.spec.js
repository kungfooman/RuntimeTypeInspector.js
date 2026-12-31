import {expandType       } from '../src-transpiler/expandType.js';
import {isConstructorLike} from './isConstructorLike.js';
import {classes, registerClass     } from './registerClass.js';
import {registerVariable, variables} from './registerVariable.js';
import {validateType} from './validateType.js';
const silent = () => undefined;
/**
 * @param {*} value - The value.
 * @param {string} type - The type as text.
 * @returns {boolean} Whether the value fits.
 */
const fits = (value, type) => validateType(value, expandType(type), 'loc', 'a', true, silent, 0);
// Classes and functions with prototype methods create instances.
function testKinds() {
  function Legacy() {}
  Legacy.prototype.update = () => undefined;
  function write() {}
  return (
    isConstructorLike(class Box {}) &&
    isConstructorLike(Legacy) &&
    !isConstructorLike(write) &&
    !isConstructorLike(() => 1)
  );
}
// `tsc` accepts any function with a fitting signature for `typeof write`. The
// signature is unknown here, so every function passes, but nothing else.
function testTypeofFunction() {
  function writeText() {}
  registerClass(writeText);
  registerVariable('writeArrow', () => 1, 'const');
  const names = ['writeText', 'writeArrow'];
  const isOpen = names.every((name) => (
    fits(() => 2, `typeof ${name}`) && !fits(1, `typeof ${name}`)
  ));
  delete classes.writeText;
  delete variables.writeArrow;
  return isOpen;
}
// The return type of such a function is unknown as well, which is no mistake
// of the value. A written function type is still checked.
function testReturnType() {
  function captureState() {}
  registerClass(captureState);
  const isOpen = fits(1, 'ReturnType<typeof captureState>');
  delete classes.captureState;
  return isOpen && fits(1, 'ReturnType<() => number>') && !fits('a', 'ReturnType<() => number>');
}
// The parameters of a written function type form a tuple.
function testParameters() {
  const written = '(a: string, b: number) => void';
  return (
    fits(1, `Parameters<${written}>[1]`) &&
    !fits('a', `Parameters<${written}>[1]`) &&
    fits('a', `Parameters<${written}>[number]`) &&
    !fits(true, `Parameters<${written}>[number]`) &&
    fits(['a', 1], `Parameters<${written}>`) &&
    !fits([1, 1], `Parameters<${written}>`)
  );
}
// Everything below `any` is `any`.
function testAnyObject() {
  return fits(1, '{a: any}["a"]["b"]["c"]') && fits(1, 'any["b"]');
}
export const tests = [
  testKinds,
  testTypeofFunction,
  testReturnType,
  testParameters,
  testAnyObject,
];
