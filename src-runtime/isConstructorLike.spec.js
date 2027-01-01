import {expandType       } from '../src-transpiler/expandType.js';
import {isConstructorLike} from './isConstructorLike.js';
import {classes, registerClass     } from './registerClass.js';
import {registerTypedef, typedefs  } from './registerTypedef.js';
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
// An inherited prototype counts as well, even without methods of its own.
function testInherited() {
  function Child() {}
  Child.prototype = Object.create(Map.prototype);
  return isConstructorLike(Child);
}
// Nothing is known about the parameters of a function without a signature, but
// they are a list. Any other type has no parameters at all.
function testUnknownParameters() {
  function sendText() {}
  registerClass(sendText);
  registerVariable('sendArrow', () => 1, 'const');
  const isOpen = ['sendText', 'sendArrow'].every((name) => (
    fits([1, 'a'], `Parameters<typeof ${name}>`) && !fits(1, `Parameters<typeof ${name}>`)
  ));
  delete classes.sendText;
  delete variables.sendArrow;
  return isOpen && !fits([], 'Parameters<string>') && !fits([], 'Parameters<{a: 1}>');
}
// Names, constructors and rest parameters lead to a tuple too.
function testParametersOfNames() {
  registerTypedef('SendType', expandType('(a: string, ...b: number[]) => void'));
  const type = 'Parameters<SendType>';
  const isKnown = fits(['a', 1, 2], type) && !fits(['a', 'b'], type) && !fits([1], type);
  const isIndexed = fits('a', `${type}[0]`) && !fits(1, `${type}[0]`);
  delete typedefs.SendType;
  const constructed = 'ConstructorParameters<new (a: string) => Map>';
  return (
    isKnown &&
    isIndexed &&
    fits(['a'], constructed) &&
    !fits([1], constructed) &&
    fits('a', `${constructed}[0]`) &&
    !fits(1, `${constructed}[0]`)
  );
}
// `any` may also be optional.
function testAnyOptional() {
  return fits(1, '{a?: any}["a"]["b"]');
}
export const tests = [
  testInherited,
  testUnknownParameters,
  testParametersOfNames,
  testAnyOptional,
  testKinds,
  testTypeofFunction,
  testReturnType,
  testParameters,
  testAnyObject,
];
