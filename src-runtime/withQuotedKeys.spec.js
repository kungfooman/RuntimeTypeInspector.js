import {deepEqualType } from './deepEqualType.js';
import {withQuotedKeys} from './withQuotedKeys.js';
// Only a text key that looks like a number and still exists needs a note:
// numbers, plain names and dropped keys carry no ambiguity.
function testOnlyAmbiguousKeys() {
  const shape = {
    type: 'object',
    properties: {
      0: 'string',
      1: 'string',
      a: 'string',
    },
  };
  const out = withQuotedKeys(shape, ['0', 1, 'a', '2']);
  return deepEqualType(out.quotedKeys, ['0']) && shape.quotedKeys === undefined;
}
// Without anything to remember the shape keeps its identity, which the type
// caches rely on.
function testIdentity() {
  const shape = {
    type: 'object',
    properties: {
      a: 'string',
    },
  };
  return withQuotedKeys(shape, ['a']) === shape;
}
export const tests = [
  testOnlyAmbiguousKeys,
  testIdentity,
];
