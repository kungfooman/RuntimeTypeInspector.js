import {expandType   } from '../src-transpiler/expandType.js';
import {deepEqualType} from './deepEqualType.js';
import {shapeOfKeys  } from './shapeOfKeys.js';
const anyNumber = {
  atomType: 'number',
};
// Names become properties and kinds signatures, and a quoted number stays text.
function testBothForms() {
  const shape = shapeOfKeys(['a', '1', anyNumber], () => 'string');
  return deepEqualType(shape, expandType("{a: string, '1': string, [key: number]: string}"));
}
// A single key adds nothing to its own kind, so it is not required.
function testKindTakesInSingleKeys() {
  const shape = shapeOfKeys([0, anyNumber], () => 'string');
  const [signature] = shape.indexSignatures;
  return !Object.keys(shape.properties).length && signature.indexType === 'string';
}
// Keys without a type are left out, whatever form they have.
function testUntypedKeys() {
  const shape = shapeOfKeys(['a', 'b', anyNumber], (key) => (key === 'a' ? 'string' : undefined));
  return deepEqualType(shape, expandType('{a: string}'));
}
export const tests = [
  testBothForms,
  testKindTakesInSingleKeys,
  testUntypedKeys,
];
