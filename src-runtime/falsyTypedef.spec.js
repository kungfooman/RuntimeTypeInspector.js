import {expandType} from '../src-transpiler/expandType.js';
import {registerTypedef, typedefs} from './registerTypedef.js';
import {validateType} from './validateType.js';
const silent = () => undefined;
/**
 * @param {*} value - The value.
 * @param {string} type - The type as text.
 * @returns {boolean} Whether the value fits.
 */
const fits = (value, type) => validateType(value, expandType(type), 'loc', 'a', true, silent, 0);
// The first member of an enum is usually 0, and a name for it is a normal type.
function testZero() {
  registerTypedef('FalsyKind.First', 0);
  registerTypedef('FalsyKind.Second', 1);
  const isRight = fits(0, 'FalsyKind.First') && !fits(1, 'FalsyKind.First');
  const type = '{kind: FalsyKind.First} | {kind: FalsyKind.Second}';
  const isFound = [0, 1].every((kind) => fits({kind}, type));
  delete typedefs['FalsyKind.First'];
  delete typedefs['FalsyKind.Second'];
  return isRight && isFound;
}
// `false` has the same problem.
function testFalse() {
  registerTypedef('FalsyFlag', false);
  const isRight = fits(false, 'FalsyFlag') && !fits(true, 'FalsyFlag');
  delete typedefs.FalsyFlag;
  return isRight;
}
// A property with the type 0 is found, too.
function testProperty() {
  return fits(0, '{kind: 0}["kind"]') && !fits(1, '{kind: 0}["kind"]');
}
export const tests = [
  testZero,
  testFalse,
  testProperty,
];
