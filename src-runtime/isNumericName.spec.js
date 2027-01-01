import {isNumericName} from './isNumericName.js';
// Only text that a number turns into counts, because only that can stem from
// a number written as a key.
function testCanonicalNumbers() {
  return ['0', '1', '1.5', '-1', '1e+21'].every(isNumericName);
}
// Lookalikes are ordinary names: JavaScript never produces them from a finite
// number, and the empty text must not count as zero.
function testLookalikes() {
  return !['', ' ', '01', '1.50', '+1', '-0', 'NaN', 'Infinity', 'a'].some(isNumericName);
}
export const tests = [
  testCanonicalNumbers,
  testLookalikes,
];
