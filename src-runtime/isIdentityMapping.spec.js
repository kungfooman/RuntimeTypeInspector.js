import {isIdentityMapping} from './isIdentityMapping.js';
// Direct identity over an erased base is detected.
function testDirectIdentityDetected() {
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
  return isIdentityMapping(expect) === true;
}
// A value result is not an identity, even over an erased base.
function testValueResultNotIdentity() {
  const expect = {
    type: 'mapping',
    iterable: {
      type: 'keyof',
      argument: 'any',
    },
    element: 'K',
    result: 'number',
  };
  return isIdentityMapping(expect) === false;
}
// Indexing a different base than the iterable iterates is not identity.
function testOtherBaseNotIdentity() {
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
      object: 'WidgetEventMap',
    },
  };
  return isIdentityMapping(expect) === false;
}
// Concrete bases never reach the fallback, so they are never identities.
function testConcreteBaseNotIdentity() {
  const expect = {
    type: 'mapping',
    iterable: {
      type: 'keyof',
      argument: 'WidgetEventMap',
    },
    element: 'K',
    result: {
      type: 'indexedAccess',
      index: 'K',
      object: 'WidgetEventMap',
    },
  };
  return isIdentityMapping(expect) === false;
}
// Non-mapping inputs safely report false.
function testNonMappingNotIdentity() {
  const missing = isIdentityMapping(undefined);
  const bare = isIdentityMapping('any');
  const plain = {
    type: 'object',
    properties: {},
  };
  const shaped = isIdentityMapping(plain);
  return missing === false && bare === false && shaped === false;
}
export const tests = [
  testDirectIdentityDetected,
  testValueResultNotIdentity,
  testOtherBaseNotIdentity,
  testConcreteBaseNotIdentity,
  testNonMappingNotIdentity,
];
