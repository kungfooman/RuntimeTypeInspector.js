import {registerVariable, variables} from './registerVariable.js';
import {typeofObjectShape} from './typeofObjectShape.js';
// A registered object value behind `typeof` reads as the `any` bag:
// every object passes, primitives and nullish values still fail, exactly
// like `Partial<any>` and direct `typeof` validation already behave.
function testRegisteredObjectYieldsAnyBag() {
  registerVariable(
    'shapeTarget',
    {
      maxZoom: 18,
    },
    'const',
  );
  const shape = {
    type: 'typeof',
    argument: 'shapeTarget',
  };
  const actual = typeofObjectShape(shape);
  delete variables.shapeTarget;
  return actual !== undefined && actual.type === 'object' &&
    Array.isArray(actual.indexSignatures) && actual.indexSignatures.length === 2;
}
// Unregistered names stay unresolvable: the caller fails closed exactly
// like before the `typeof` branch existed.
function testUnregisteredNameYieldsNothing() {
  const shape = {
    type: 'typeof',
    argument: 'noSuchVariableRegistered',
  };
  return typeofObjectShape(shape) === undefined;
}
// Non-`typeof` nodes are not this helper's business: anything else yields
// nothing instead of guessing.
function testNonTypeofYieldsNothing() {
  const shape = {
    type: 'object',
    properties: {},
  };
  return typeofObjectShape(shape) === undefined &&
    typeofObjectShape('TileLayerOptions') === undefined;
}
// Nullish values prove no object lives there: the shape stays
// unresolvable and validation fails closed.
function testNullishValueYieldsNothing() {
  registerVariable(
    'nullTarget',
    null,
    'const',
  );
  const shape = {
    type: 'typeof',
    argument: 'nullTarget',
  };
  const actual = typeofObjectShape(shape);
  delete variables.nullTarget;
  return actual === undefined;
}
export const tests = [
  testRegisteredObjectYieldsAnyBag,
  testUnregisteredNameYieldsNothing,
  testNonTypeofYieldsNothing,
  testNullishValueYieldsNothing,
];
