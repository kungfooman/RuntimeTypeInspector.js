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
// Erased markers in eager positions never bail: tsc pins the base from the
// source, so unions like `M[K] | undefined` and arrays like `Array<M[K]>`
// always accept the value and the fallback must run instead.
function testEagerPositionsPass() {
  const unionNode = {
    type: 'union',
    members: [
      {
        type: 'indexedAccess',
        index: '"a"',
        object: 'any',
      },
      'undefined',
    ],
  };
  const arrayNode = {
    type: 'array',
    elementType: {
      type: 'indexedAccess',
      index: 'K',
      object: 'any',
    },
  };
  const bareNode = {
    type: 'indexedAccess',
    index: 'K',
    object: 'any',
  };
  return (
    hasUnresolvedBase(unionNode) === false &&
    hasUnresolvedBase(arrayNode) === false &&
    hasUnresolvedBase(bareNode) === false
  );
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
// Nested mappings recurse per key in the fallback, so they never bail:
// each level materializes from its own value exactly like tsc infers it.
function testNestedMappingPasses() {
  const node = {
    type: 'mapping',
    iterable: {
      type: 'keyof',
      argument: {
        type: 'indexedAccess',
        index: 'K',
        object: 'any',
      },
    },
    element: 'J',
    result: 'number',
  };
  return hasUnresolvedBase(node) === false;
}
// `keyof` over an erased base still blocks: its keys cannot be enumerated
// from the value alone, so a result like `keyof M` stays failing closed.
function testErasedKeyofBlocks() {
  const erased = {
    type: 'keyof',
    argument: 'any',
  };
  const named = {
    type: 'keyof',
    argument: 'Widget',
  };
  return hasUnresolvedBase(erased) === true && hasUnresolvedBase(named) === false;
}
export const tests = [
  testConditionOverErasedBlocks,
  testBareErasedPasses,
  testConcreteConditionPasses,
  testEagerPositionsPass,
  testEagerAnyPasses,
  testNestedMappingPasses,
  testErasedKeyofBlocks,
];
