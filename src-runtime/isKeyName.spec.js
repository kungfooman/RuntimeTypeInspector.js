import {isKeyName} from './isKeyName.js';
// Zero is the first numeric key and falsy, so it must count like any other,
// while unresolved type nodes and holes name nothing.
function testKeyNames() {
  const names = ['a', '', 0, 1.5].every(isKeyName);
  const others = [{
    type: 'condition',
  }, null, undefined, true].some(isKeyName);
  return names && !others;
}
export const tests = [
  testKeyNames,
];
