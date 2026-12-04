import {createMappingForValue} from './createMappingForValue.js';
const warn = () => undefined;
/**
 * Builds an unresolvable homomorphic mapping over a template name.
 * @returns {*} Mapping node with keyof M iterable.
 */
function unresolvableMapping() {
  return {
    type: 'mapping',
    iterable: {
      type: 'keyof',
      argument: 'M',
    },
    element: 'K',
    result: 'number',
  };
}
// Unpinned templates fall back to the value's own keys: the materialized
// shape carries exactly the passed keys, mirroring TypeScript inferring a
// homomorphic mapped type from its source.
function testFallbackUsesValueKeys() {
  const value = {
    a: 1,
    b: 2,
  };
  const out = createMappingForValue(unresolvableMapping(), value, warn);
  return (
    out !== undefined &&
    out.properties.a === 'number' &&
    out.properties.b === 'number'
  );
}
// Resolvable iterables keep the declared keys: the value's extra keys never
// widen the materialization, so concrete maps still reject excess members.
function testResolvableIgnoresValueKeys() {
  const expect = {
    type: 'mapping',
    iterable: {
      type: 'union',
      members: ['"a"'],
    },
    element: 'K',
    result: 'number',
  };
  const value = {
    a: 1,
    b: 2,
  };
  const out = createMappingForValue(expect, value, warn);
  return (
    out !== undefined &&
    out.properties.a === 'number' &&
    out.properties.b === undefined
  );
}
// Primitives supply no keys: numbers, strings and null stay unresolvable so
// the caller keeps failing closed instead of materializing an empty shape.
function testPrimitiveValueStaysUnresolvable() {
  const first = createMappingForValue(unresolvableMapping(), 1, warn);
  const second = createMappingForValue(unresolvableMapping(), 'x', warn);
  const third = createMappingForValue(unresolvableMapping(), null, warn);
  return first === undefined && second === undefined && third === undefined;
}
// An empty object infers an empty map: no keys means no properties, which
// validates like TypeScript inferring M as {}.
function testEmptyObjectMaterializesEmpty() {
  const out = createMappingForValue(unresolvableMapping(), {}, warn);
  return out !== undefined && Object.keys(out.properties).length === 0;
}
export const tests = [
  testFallbackUsesValueKeys,
  testResolvableIgnoresValueKeys,
  testPrimitiveValueStaysUnresolvable,
  testEmptyObjectMaterializesEmpty,
];
