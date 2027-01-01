import {typeOfKey            } from './typeOfKey.js';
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
// Direct identity over an erased base passes every key as `unknown`,
// mirroring tsc inferring the source shape for `{[K in keyof M]: M[K]}`.
function testIdentityMaterializesUnknown() {
  const expect = {
    type: 'mapping',
    iterable: {
      type: 'keyof',
      argument: 'any',
    },
    element: 'K',
    result: {
      type: 'indexedAccess',
      index: 'K',
      object: 'any',
    },
  };
  const value = {
    a: 1,
    b: 'x',
  };
  const out = createMappingForValue(expect, value, warn);
  return (
    out !== undefined &&
    out.properties.a === 'unknown' &&
    out.properties.b === 'unknown'
  );
}
// Conditional results over an erased base stay failing closed: tsc cannot
// infer through them either and rejects every call the same way.
function testDeferredConditionBails() {
  const expect = {
    type: 'mapping',
    iterable: {
      type: 'keyof',
      argument: 'any',
    },
    element: 'K',
    result: {
      type: 'condition',
      checkType: {
        type: 'indexedAccess',
        index: 'K',
        object: 'any',
      },
      extendsType: 'number',
      trueType: 'number',
      falseType: 'string',
    },
  };
  const value = {
    a: 1,
  };
  return createMappingForValue(expect, value, warn) === undefined;
}
// Class instances materialize prototype members too, so a method checked
// against a data type fails exactly like tsc reports it.
function testClassInstanceSeesMethods() {
  class Widget {
    constructor() {
      this.name = 'w';
    }
    render() {
      return this.name;
    }
  }
  const out = createMappingForValue(unresolvableMapping(), new Widget(), warn);
  return (
    out !== undefined &&
    out.properties.name === 'number' &&
    out.properties.render === 'number'
  );
}
// A key variable shadowing its own iterable is degenerate: tsc scopes the
// name to the key and rejects every call, so the fallback stays closed too.
function testShadowedElementBails() {
  const expect = {
    type: 'mapping',
    iterable: {
      type: 'keyof',
      argument: 'M',
    },
    element: 'M',
    result: 'number',
  };
  const value = {
    a: 1,
  };
  return createMappingForValue(expect, value, warn) === undefined;
}
// A nested mapping result recurses per key: each level materializes from
// its own value, mirroring tsc inferring every level from the source.
function testNestedMappingRecurses() {
  const expect = {
    type: 'mapping',
    iterable: {
      type: 'keyof',
      argument: 'any',
    },
    element: 'K',
    result: {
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
    },
  };
  const value = {
    outer: {
      inner: 1,
    },
  };
  const out = createMappingForValue(expect, value, warn);
  return (
    out !== undefined &&
    out.properties.outer.properties.inner === 'number'
  );
}
// A primitive where a nested map belongs stays unresolvable: the recursion
// finds no keys, so the whole fallback fails closed like tsc rejects it.
function testNestedPrimitiveBails() {
  const expect = {
    type: 'mapping',
    iterable: {
      type: 'keyof',
      argument: 'any',
    },
    element: 'K',
    result: {
      type: 'mapping',
      iterable: {
        type: 'keyof',
        argument: 'any',
      },
      element: 'J',
      result: 'number',
    },
  };
  const value = {
    outer: 5,
  };
  return createMappingForValue(expect, value, warn) === undefined;
}
// A nested conditional stays failing closed: the inner bail propagates out,
// matching tsc rejecting every call through the undecidable condition.
function testNestedConditionBails() {
  const expect = {
    type: 'mapping',
    iterable: {
      type: 'keyof',
      argument: 'any',
    },
    element: 'K',
    result: {
      type: 'mapping',
      iterable: {
        type: 'keyof',
        argument: 'any',
      },
      element: 'J',
      result: {
        type: 'condition',
        checkType: {
          type: 'indexedAccess',
          index: 'J',
          object: 'any',
        },
        extendsType: 'number',
        trueType: 'number',
        falseType: 'string',
      },
    },
  };
  const value = {
    outer: {
      inner: 1,
    },
  };
  return createMappingForValue(expect, value, warn) === undefined;
}
// A union with an erased member materializes: tsc pins the base from the
// source, so `M[K] | undefined` accepts every value for the key.
function testUnionResultMaterializes() {
  const expect = {
    type: 'mapping',
    iterable: {
      type: 'keyof',
      argument: 'any',
    },
    element: 'K',
    result: {
      type: 'union',
      members: [
        {
          type: 'indexedAccess',
          index: 'K',
          object: 'any',
        },
        'undefined',
      ],
    },
  };
  const value = {
    a: 'x',
  };
  const out = createMappingForValue(expect, value, warn);
  return out !== undefined && out.properties.a !== undefined;
}
// An identity over a record constraint resolves every key against the
// constraint: tsc pins the template to the source shape, so a conforming
// value materializes with the constraint member for every key.
function testConstraintIdentityResolves() {
  const base = {
    type: 'record',
    key: 'string',
    val: 'number',
  };
  const expect = {
    type: 'mapping',
    iterable: {
      type: 'keyof',
      argument: base,
    },
    element: 'K',
    result: {
      type: 'indexedAccess',
      index: 'K',
      object: base,
    },
  };
  const value = {
    a: 1,
  };
  const out = createMappingForValue(expect, value, warn);
  return typeOfKey(out, 'a') === 'number';
}
// An identity over an array constraint checks indices against the element
// type: tsc checks the inferred tuple against the constraint member by
// member, so a conforming array materializes with the element per index.
function testConstraintArrayResolves() {
  const base = {
    type: 'array',
    elementType: 'number',
  };
  const expect = {
    type: 'mapping',
    iterable: {
      type: 'keyof',
      argument: base,
    },
    element: 'K',
    result: {
      type: 'indexedAccess',
      index: 'K',
      object: base,
    },
  };
  const value = [1, 2];
  const out = createMappingForValue(expect, value, warn);
  return (
    out !== undefined &&
    out.properties[0] === 'number' &&
    out.properties[1] === 'number'
  );
}
export const tests = [
  testFallbackUsesValueKeys,
  testResolvableIgnoresValueKeys,
  testPrimitiveValueStaysUnresolvable,
  testEmptyObjectMaterializesEmpty,
  testIdentityMaterializesUnknown,
  testDeferredConditionBails,
  testClassInstanceSeesMethods,
  testShadowedElementBails,
  testNestedMappingRecurses,
  testNestedPrimitiveBails,
  testNestedConditionBails,
  testUnionResultMaterializes,
  testConstraintIdentityResolves,
  testConstraintArrayResolves,
];
