import {mentionsErased} from './mentionsErased.js';
// An erased indexed access is found: this is what an unpinned `M[K]`
// erases to, so the conservative scan must report it.
function testErasedIndexedAccessFound() {
  const node = {
    type: 'indexedAccess',
    index: 'K',
    object: 'any',
  };
  return mentionsErased(node) === true;
}
// An erased `keyof` argument is found: its keys cannot be enumerated
// without the base, so it counts as needing the erased template.
function testErasedKeyofFound() {
  const node = {
    type: 'keyof',
    argument: 'unknown',
  };
  return mentionsErased(node) === true;
}
// Markers hide inside conditions: the scan descends into check and branch
// types because evaluating any of them needs the erased base.
function testMarkerInsideConditionFound() {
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
  return mentionsErased(node) === true;
}
// Markers hide inside nested mappings: the scan descends through the
// iterable because resolving those keys needs the erased base too.
function testMarkerInsideMappingFound() {
  const node = {
    type: 'mapping',
    iterable: {
      type: 'keyof',
      argument: 'any',
    },
    element: 'J',
    result: 'number',
  };
  return mentionsErased(node) === true;
}
// Bare `any` and `unknown` are final verdicts, not missing information:
// both checkers agree on them, so they never count as erased markers.
function testBareErasedIgnored() {
  const unionNode = {
    type: 'union',
    members: ['any', 'unknown', 'number'],
  };
  return mentionsErased('any') === false && mentionsErased(unionNode) === false;
}
// Concrete markers never fire: an indexed access over a named template or
// a concrete object still has its base, so nothing is erased.
function testConcreteIndexedAccessIgnored() {
  const named = {
    type: 'indexedAccess',
    index: 'K',
    object: 'M',
  };
  const keyed = {
    type: 'keyof',
    argument: 'Widget',
  };
  return mentionsErased(named) === false && mentionsErased(keyed) === false;
}
export const tests = [
  testErasedIndexedAccessFound,
  testErasedKeyofFound,
  testMarkerInsideConditionFound,
  testMarkerInsideMappingFound,
  testBareErasedIgnored,
  testConcreteIndexedAccessIgnored,
];
