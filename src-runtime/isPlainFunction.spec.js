import {isPlainFunction} from './isPlainFunction.js';
import {classes, registerClass      } from './registerClass.js';
import {registerTypedef, typedefs   } from './registerTypedef.js';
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
export const tests = [
  testKinds,
  testTypedefWins,
  testClassWins,
];
