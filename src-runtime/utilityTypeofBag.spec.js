import {validateType} from './validateType.js';
import {expandType  } from '../src-transpiler/expandType.js';
import {registerVariable, variables} from './registerVariable.js';
import {registerTypedef, typedefs, typedefTemplates} from './registerTypedef.js';
const silent = () => undefined;
function clearTypedefs() {
  Object.keys(typedefs).forEach((key) => delete typedefs[key]);
  Object.keys(typedefTemplates).forEach((key) => delete typedefTemplates[key]);
  Object.keys(variables).forEach((key) => delete variables[key]);
}
// Every case stages the same world: a `typeof` alias over a registered
// object, so utilities read the bag the helper builds for it.
function prepare() {
  clearTypedefs();
  registerVariable(
    'bagDefaults',
    {
      maxZoom: 18,
    },
    'const',
  );
  const shape = {
    type: 'typeof',
    argument: 'bagDefaults',
  };
  registerTypedef('BagDefaults', shape);
}
// `Partial<typeof defaults>` keeps every object: the members behind the
// `typeof` are declaration-side knowledge, so the `any` bag behind the
// utility must not reject the value before its own members are read.
function testPartialTypeofKeepsObjects() {
  prepare();
  const expect = expandType('Partial<BagDefaults>');
  const value = {
    maxZoom: 19,
  };
  const valid = validateType(value, expect, 'loc', 'name', true, silent, 0);
  return valid === true;
}
// Primitives still fail through the same path: the bag admits objects,
// never non-objects.
function testPartialTypeofRejectsPrimitives() {
  prepare();
  const expect = expandType('Partial<BagDefaults>');
  return validateType(42, expect, 'loc', 'name', true, silent, 0) === false;
}
// Declared siblings keep their checks: a wrong-typed known member warns
// even while unknown members ride the bag.
function testPartialTypeofChecksDeclared() {
  prepare();
  const expect = expandType('Partial<BagDefaults> & {touchZoom?: boolean}');
  const value = {
    touchZoom: 'far',
  };
  const valid = validateType(value, expect, 'loc', 'name', true, silent, 0);
  return valid === false;
}
// Unknown members pass through the intersection: the value shares no key
// with the declared sibling, but the bag behind it may hold the key, so
// neither the weak-type gate nor fresh excess may fire.
function testIntersectionBagSuppressesWeakAndExcess() {
  prepare();
  const expect = expandType('Partial<BagDefaults> & {touchZoom?: boolean}');
  const value = {
    zoomControl: false,
  };
  const valid = validateType(value, expect, 'loc', 'name', true, silent, 0);
  return valid === true;
}
export const tests = [
  testPartialTypeofKeepsObjects,
  testPartialTypeofRejectsPrimitives,
  testPartialTypeofChecksDeclared,
  testIntersectionBagSuppressesWeakAndExcess,
];
