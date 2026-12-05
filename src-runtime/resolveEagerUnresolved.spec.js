import {resolveEagerUnresolved} from './resolveEagerUnresolved.js';
import {deepEqualType         } from './deepEqualType.js';
// A union member over an erased base becomes `unknown`: tsc pins the base
// from the source, so `M[K] | undefined` accepts every value for the key.
function testUnionMemberResolves() {
  const node = {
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
  const expected = {
    type: 'union',
    members: ['unknown', 'undefined'],
  };
  return deepEqualType(resolveEagerUnresolved(node), expected);
}
// Array elements are eager too: `Array<M[K]>` checks members against the
// inferred base, which the source always satisfies.
function testArrayElementResolves() {
  const node = {
    type: 'array',
    elementType: {
      type: 'indexedAccess',
      index: 'K',
      object: 'unknown',
    },
  };
  const expected = {
    type: 'array',
    elementType: 'unknown',
  };
  return deepEqualType(resolveEagerUnresolved(node), expected);
}
// Conditions are lazy and stay untouched: the condition itself blocks
// inference in tsc, so the bail in `hasUnresolvedBase` must still see it.
function testConditionUntouched() {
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
  return deepEqualType(resolveEagerUnresolved(node), node);
}
// Nested mappings stay untouched: the fallback recurses per key instead,
// so rewriting the inner iterable here would corrupt that recursion.
function testMappingUntouched() {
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
  return deepEqualType(resolveEagerUnresolved(node), node);
}
// `keyof` nodes stay untouched: keys over an erased base cannot be
// enumerated, so they keep failing closed through `hasUnresolvedBase`.
function testKeyofUntouched() {
  const node = {
    type: 'keyof',
    argument: 'any',
  };
  return deepEqualType(resolveEagerUnresolved(node), node);
}
// Concrete markers never rewrite: an indexed access over a named template
// still has its base, and the input node is never mutated in place.
function testConcreteUntouched() {
  const node = {
    type: 'indexedAccess',
    index: 'K',
    object: 'M',
  };
  const before = JSON.stringify(node);
  const out = resolveEagerUnresolved(node);
  return deepEqualType(out, node) && JSON.stringify(node) === before;
}
export const tests = [
  testUnionMemberResolves,
  testArrayElementResolves,
  testConditionUntouched,
  testMappingUntouched,
  testKeyofUntouched,
  testConcreteUntouched,
];
