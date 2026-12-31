import {isPlainFunction} from './isPlainFunction.js';
import {classes, registerClass      } from './registerClass.js';
import {registerTypedef, typedefs   } from './registerTypedef.js';
import {validateType} from './validateType.js';
// Built-in classes are functions with native code.
function testKinds() {
  const arrow = () => 1;
  return (
    isPlainFunction(testKinds) &&
    isPlainFunction(arrow) &&
    !isPlainFunction(class {}) &&
    !isPlainFunction(Map)
  );
}
// A helper function that has the name of a type must not replace the type,
// whichever of the two is registered first.
function testTypedefWins() {
  const shape = {
    type: 'object',
    properties: {},
  };
  function PlainShape() {}
  registerTypedef('PlainShape', shape);
  registerClass(PlainShape);
  const isKept = !classes.PlainShape;
  delete typedefs.PlainShape;
  registerClass(PlainShape);
  const isRegistered = classes.PlainShape === PlainShape;
  registerTypedef('PlainShape', shape);
  const isReplaced = !classes.PlainShape;
  delete typedefs.PlainShape;
  return isKept && isRegistered && isReplaced;
}
// A real class keeps its nominal check.
function testClassWins() {
  class PlainBox {}
  registerTypedef('PlainBox', {
    type: 'object',
    properties: {},
  });
  registerClass(PlainBox);
  const isKept = classes.PlainBox === PlainBox;
  delete typedefs.PlainBox;
  delete classes.PlainBox;
  return isKept;
}
// The check carries the function along as `ref`, which must not count either.
function testReference() {
  function PlainNode() {}
  registerTypedef('PlainNode', {
    type: 'object',
    properties: {
      kind: 'number',
    },
  });
  const expect = {
    type: 'reference',
    name: 'PlainNode',
    args: [],
    ref: PlainNode,
  };
  const kind = 1;
  const fits = validateType({kind}, expect, 'loc', 'a', true, () => undefined, 0);
  delete typedefs.PlainNode;
  return fits;
}
// A function may be named like a built-in type, which keeps its meaning.
function testKeywords() {
  const names = ['any', 'string', 'object', 'unknown'];
  names.forEach((name) => registerClass(function helper() {}, name));
  const fits = (value, type) => validateType(value, type, 'loc', 'a', true, () => undefined, 0);
  const isKept = fits(1, 'any') && fits('a', 'string') && fits({}, 'object') && fits(1, 'unknown');
  names.forEach((name) => delete classes[name]);
  return isKept && !fits(1, 'string');
}
export const tests = [
  testKeywords,
  testReference,
  testKinds,
  testTypedefWins,
  testClassWins,
];
