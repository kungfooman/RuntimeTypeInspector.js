import {expandType   } from '../src-transpiler/expandType.js';
import {deepEqualType} from './deepEqualType.js';
import {objectKeys   } from './objectKeys.js';
// A number stays a number and a quoted number stays text, next to each other.
function testKinds() {
  const shape = expandType("{0: string, '1': string, a: string, 'b-c': string}");
  return deepEqualType(objectKeys(shape), [0, '1', 'a', 'b-c']);
}
// The bare `{}` type has no property map at all and therefore no keys.
function testNoProperties() {
  const keys = objectKeys({
    type: 'object',
  });
  return keys.length === 0;
}
export const tests = [
  testKinds,
  testNoProperties,
];
