import {indexRecordValue} from './indexRecordValue.js';
// A string-literal index into a string-keyed record resolves to the value
// type: this is exactly how tsc reads `Record<string, number>["a"]`.
function testLiteralIndexResolves() {
  const object = {
    type: 'record',
    key: 'string',
    val: 'number',
  };
  return indexRecordValue(object, '"a"') === 'number';
}
// Every literal key resolves the same way: the value type does not depend
// on which member is named, only on the record itself.
function testEveryLiteralResolves() {
  const object = {
    type: 'record',
    key: 'string',
    val: {
      type: 'array',
      elementType: 'string',
    },
  };
  const first = indexRecordValue(object, '"a"');
  const second = indexRecordValue(object, "'b'");
  return first === second && first === object.val;
}
// A bare index cannot name a member: `string` resolves to nothing upstream,
// so the miss below stays unresolvable and the caller fails closed.
function testBareIndexMisses() {
  const object = {
    type: 'record',
    key: 'string',
    val: 'number',
  };
  return indexRecordValue(object, 'string') === undefined;
}
// A template index cannot name a member either: without a literal there is
// nothing to look up, so resolution stays undefined.
function testTemplateIndexMisses() {
  const object = {
    type: 'record',
    key: 'string',
    val: 'number',
  };
  return indexRecordValue(object, 'K') === undefined;
}
// Non-record objects are not this helper's job: object literals resolve
// through their property map on the normal path, never here.
function testNonRecordMisses() {
  const object = {
    type: 'object',
    properties: {
      a: 'number',
    },
  };
  return indexRecordValue(object, '"a"') === undefined;
}
// A non-string-keyed record stays unresolvable: numeric index semantics
// differ from string members, so the conservative miss is deliberate.
function testNonStringKeyMisses() {
  const object = {
    type: 'record',
    key: 'number',
    val: 'string',
  };
  return indexRecordValue(object, '"1"') === undefined;
}
// A union of literals resolves the same way: every member names the value
// type, so the record still answers with it.
function testUnionIndexResolves() {
  const object = {
    type: 'record',
    key: 'string',
    val: 'number',
  };
  const index = {
    type: 'union',
    members: ['"a"', '"b"'],
  };
  return indexRecordValue(object, index) === 'number';
}
// A non-string key type stays unresolvable: only string-keyed records have
// a single value type to answer with.
function testNodeKeyMisses() {
  const object = {
    type: 'record',
    key: {
      type: 'union',
      members: ['"a"'],
    },
    val: 'number',
  };
  return indexRecordValue(object, '"a"') === undefined;
}
// A missing key field stays unresolvable: every producer names the key, so
// a keyless record is malformed and fails closed.
function testMissingKeyMisses() {
  const object = {
    type: 'record',
    val: 'number',
  };
  return indexRecordValue(object, '"a"') === undefined;
}
export const tests = [
  testLiteralIndexResolves,
  testEveryLiteralResolves,
  testBareIndexMisses,
  testTemplateIndexMisses,
  testNonRecordMisses,
  testNonStringKeyMisses,
  testUnionIndexResolves,
  testNodeKeyMisses,
  testMissingKeyMisses,
];
