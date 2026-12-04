import {createConstraintIdentity} from './createConstraintIdentity.js';
import {registerTypedef         } from './registerTypedef.js';
import {expandType              } from '../src-transpiler/expandType.js';
// An identity over a record constraint resolves every key against the
// constraint: tsc pins the template to the source shape and checks each
// value against the constraint member.
function testRecordConstraintResolves() {
  const base = {
    type: 'record',
    key: 'string',
    val: 'number',
  };
  const mapping = {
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
  const properties = createConstraintIdentity(mapping, value);
  return properties !== undefined && properties.a === 'number';
}
// Keys the literal constraint does not name pass as `unknown`: the inferred
// shape extends the constraint with them, exactly like tsc accepts extras.
function testAbsentKeyPassesUnknown() {
  const base = {
    type: 'object',
    properties: {
      a: 'number',
    },
  };
  const mapping = {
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
    b: 2,
  };
  const properties = createConstraintIdentity(mapping, value);
  return properties !== undefined && properties.a === 'number' && properties.b === 'unknown';
}
// Keys a record constraint does not list still check against the value
// type: tsc reads `Record<string, number>["b"]` as `number`, so a wrong
// member fails instead of passing as `unknown`.
function testRecordAbsentKeyChecked() {
  const base = {
    type: 'record',
    key: 'string',
    val: 'number',
  };
  const mapping = {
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
    b: 2,
  };
  const properties = createConstraintIdentity(mapping, value);
  return properties !== undefined && properties.a === 'number' && properties.b === 'number';
}
// A non-object value yields nothing: without keys there is no property
// map to build, so the caller keeps failing closed.
function testPrimitiveValueMisses() {
  const base = {
    type: 'record',
    key: 'string',
    val: 'number',
  };
  const mapping = {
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
  const first = createConstraintIdentity(mapping, 5);
  const second = createConstraintIdentity(mapping, null);
  return first === undefined && second === undefined;
}
// A property-less object constraint passes every key: the inferred shape
// extends the empty constraint with all of them.
function testPropertylessObjectPassesUnknown() {
  const base = {
    type: 'object',
  };
  const mapping = {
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
  const properties = createConstraintIdentity(mapping, value);
  return properties !== undefined && properties.a === 'unknown';
}
// A typedef-named constraint resolves like tsc resolves it: the reference
// instantiates to the declared shape, so per-key checks read the real
// members instead of failing on the bare name.
function testReferenceBaseResolves() {
  registerTypedef('HostileRecord', expandType('Record<string, number>'));
  const base = {
    type: 'reference',
    name: 'HostileRecord',
  };
  const mapping = {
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
  const properties = createConstraintIdentity(mapping, value);
  return properties !== undefined && properties.a === 'number';
}
// An unregistered reference yields nothing: without a declared shape there
// is no member to check against, so the caller fails closed.
function testMissingReferenceMisses() {
  const base = {
    type: 'reference',
    name: 'HostileMissing',
  };
  const mapping = {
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
  return createConstraintIdentity(mapping, value) === undefined;
}
// An array constraint checks indices against the element type: tsc checks
// the inferred tuple against the constraint member by member.
function testArrayConstraintResolves() {
  const base = {
    type: 'array',
    elementType: 'number',
  };
  const mapping = {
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
  const properties = createConstraintIdentity(mapping, [1, 2]);
  return (
    properties !== undefined &&
    properties[0] === 'number' &&
    properties[1] === 'number'
  );
}
// Non-index keys on an array value ride along as `unknown`: extra members
// extend the inferred tuple, which still satisfies the constraint.
function testArrayNonIndexPassesUnknown() {
  const base = {
    type: 'array',
    elementType: 'number',
  };
  const mapping = {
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
  const value = [1];
  value.foo = 'x';
  const properties = createConstraintIdentity(mapping, value);
  return (
    properties !== undefined &&
    properties[0] === 'number' &&
    properties.foo === 'unknown'
  );
}
// A bare-name typedef constraint chases the registry: constraints
// substitute to the plain name, so the declared shape behind it answers.
function testBareNameBaseResolves() {
  registerTypedef('HostileNamed', expandType('Record<string, number>'));
  const mapping = {
    type: 'mapping',
    iterable: {
      type: 'keyof',
      argument: 'HostileNamed',
    },
    element: 'K',
    result: {
      type: 'indexedAccess',
      index: 'K',
      object: 'HostileNamed',
    },
  };
  const value = {
    a: 1,
  };
  const properties = createConstraintIdentity(mapping, value);
  return properties !== undefined && properties.a === 'number';
}
// An `any`-erased base is not this helper's job: `isIdentityMapping`
// already passes those keys as `unknown` on its own path.
function testErasedBaseMisses() {
  const mapping = {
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
  };
  return createConstraintIdentity(mapping, value) === undefined;
}
// Mismatched bases are not identities: the result must read from the same
// base the keys enumerate, or per-key resolution would check the wrong type.
function testMismatchedBasesMiss() {
  const keys = {
    type: 'record',
    key: 'string',
    val: 'number',
  };
  const values = {
    type: 'record',
    key: 'string',
    val: 'string',
  };
  const mapping = {
    type: 'mapping',
    iterable: {
      type: 'keyof',
      argument: keys,
    },
    element: 'K',
    result: {
      type: 'indexedAccess',
      index: 'K',
      object: values,
    },
  };
  const value = {
    a: 1,
  };
  return createConstraintIdentity(mapping, value) === undefined;
}
// Non-identity results stay out: a computed result needs full substitution
// per key, which this per-key resolver does not attempt.
function testNonIdentityResultMisses() {
  const base = {
    type: 'record',
    key: 'string',
    val: 'number',
  };
  const mapping = {
    type: 'mapping',
    iterable: {
      type: 'keyof',
      argument: base,
    },
    element: 'K',
    result: 'number',
  };
  const value = {
    a: 1,
  };
  return createConstraintIdentity(mapping, value) === undefined;
}
// A non-mapping expect stays out: there is no iterable to enumerate keys
// from, so no property map can be built.
function testNonMappingMisses() {
  const value = {
    a: 1,
  };
  return createConstraintIdentity('number', value) === undefined;
}
export const tests = [
  testRecordConstraintResolves,
  testRecordAbsentKeyChecked,
  testAbsentKeyPassesUnknown,
  testErasedBaseMisses,
  testMismatchedBasesMiss,
  testNonIdentityResultMisses,
  testNonMappingMisses,
  testPrimitiveValueMisses,
  testPropertylessObjectPassesUnknown,
  testReferenceBaseResolves,
  testBareNameBaseResolves,
  testMissingReferenceMisses,
  testArrayConstraintResolves,
  testArrayNonIndexPassesUnknown,
];
