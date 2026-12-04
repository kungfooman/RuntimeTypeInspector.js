import {hasUnresolvedBase} from './hasUnresolvedBase.js';
// Conditions over an erased indexed access block inference in tsc.
function testConditionOverErasedBlocks() {
  const node = {
    type: 'condition',
    checkType: {
      type: 'indexedAccess',
      index: 'K',
      object: 'any',
    },
    extendsType: 'number',
    trueType: 'number',
    falseType: 'string',
  };
  return hasUnresolvedBase(node) === true;
}
// Bare erased markers are final verdicts both checkers agree on.
function testBareErasedPasses() {
  return (
    hasUnresolvedBase('any') === false &&
    hasUnresolvedBase('unknown') === false &&
    hasUnresolvedBase('number') === false
  );
}
// Concrete conditions decide normally and never trigger the bail.
function testConcreteConditionPasses() {
  const node = {
    type: 'condition',
    checkType: 'K',
    extendsType: 'number',
    trueType: 'number',
    falseType: 'string',
  };
  return hasUnresolvedBase(node) === false;
}
// Nested lazy spots (arrays of erased indexed access) are found.
function testNestedLazySpotFound() {
  const node = {
    type: 'array',
    elementType: {
      type: 'indexedAccess',
      index: 'K',
      object: 'any',
    },
  };
  return hasUnresolvedBase(node) === true;
}
// Eager containers over final types (even `any`) stay on the fallback.
function testEagerAnyPasses() {
  const node = {
    type: 'array',
    elementType: 'any',
  };
  const arrayHolds = hasUnresolvedBase(node);
  const unionNode = {
    type: 'union',
    members: ['any', 'string'],
  };
  const unionHolds = hasUnresolvedBase(unionNode);
  return arrayHolds === false && unionHolds === false;
}
export const tests = [
  testConditionOverErasedBlocks,
  testBareErasedPasses,
  testConcreteConditionPasses,
  testNestedLazySpotFound,
  testEagerAnyPasses,
];
