import {isPlainFunction} from './isPlainFunction.js';
import {classes, registerClass      } from './registerClass.js';
import {registeredNameOf} from './registeredNameOf.js';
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
  const instance = Object.assign(new PlainNode(), {kind});
  const other = Object.assign(Object.create({}), {kind});
  const fits = (value) => validateType(value, expect, 'loc', 'a', true, () => undefined, 0);
  const isStructural = fits({kind}) && fits(instance) && fits(other);
  delete typedefs.PlainNode;
  return isStructural;
}
// A function may be named like a built-in type, which keeps its meaning.
function testKeywords() {
  const names = ['any', 'string', 'object', 'unknown', 'number', 'boolean', 'bigint', 'symbol', 'undefined'];
  names.forEach((name) => registerClass(function helper() {}, name));
  const fits = (value, type) => validateType(value, type, 'loc', 'a', true, () => undefined, 0);
  const values = [1, 'a', {}, 1, 1, true, BigInt(1), Symbol.iterator, undefined];
  const isKept = names.every((name, i) => fits(values[i], name));
  names.forEach((name) => delete classes[name]);
  return isKept && !fits(1, 'string');
}
// The live function still identifies its instances, unless it only shares its
// name with a typedef.
function testLegacyReference() {
  function PlainLegacy() {}
  class PlainBoth {}
  const fits = (value, ref) => validateType(value, {
    type: 'reference',
    name: `${ref.name}Renamed`,
    ref,
  }, 'loc', 'a', true, () => undefined, 0);
  registerTypedef('PlainBothRenamed', {
    type: 'object',
    properties: {},
  });
  const isNominal = (
    fits(new PlainLegacy(), PlainLegacy) &&
    !fits(new Map(), PlainLegacy) &&
    fits(new PlainBoth(), PlainBoth) &&
    !fits(new Map(), PlainBoth)
  );
  delete typedefs.PlainBothRenamed;
  return isNominal;
}
// A typedef that is just another name does not replace the function.
function testAlias() {
  function PlainAlias() {}
  registerClass(PlainAlias);
  registerTypedef('PlainAlias', 'number');
  const isKept = classes.PlainAlias === PlainAlias;
  delete typedefs.PlainAlias;
  delete classes.PlainAlias;
  return isKept;
}
// The name of a replaced function is forgotten everywhere.
function testForgotten() {
  function PlainGone() {}
  registerClass(PlainGone, 'PlainOld');
  const before = registeredNameOf(PlainGone);
  registerTypedef('PlainOld', {
    type: 'object',
    properties: {},
  });
  const after = registeredNameOf(PlainGone);
  delete typedefs.PlainOld;
  return before === 'PlainOld' && after !== 'PlainOld';
}
export const tests = [
  testLegacyReference,
  testForgotten,
  testAlias,
  testKeywords,
  testReference,
  testKinds,
  testTypedefWins,
  testClassWins,
];
