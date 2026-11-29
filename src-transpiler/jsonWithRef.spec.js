import {jsonWithRef} from './jsonWithRef.js';
// The splice preserves every other byte: only the ref line differs from
// a plain stringify of the same node without the binding.
function testSplicePreservesBytes() {
  const obj = {
    type: 'reference',
    name: 'Vec',
    args: [],
  };
  const spliced = jsonWithRef(obj, 'Vec');
  const marked = {
    ...obj,
    ref: '__RTI_REF__',
  };
  const plain = JSON.stringify(marked, null, 2);
  const expected = plain.replace(JSON.stringify('__RTI_REF__'), 'Vec');
  return spliced === expected;
}
// The spliced tree keeps every field: names and args ride along next
// to the live binding, pretty-printed one property per line.
function testSplicedShapeSurvives() {
  const obj = {
    type: 'reference',
    name: 'Box',
    args: ['number'],
  };
  const spliced = jsonWithRef(obj, 'Box');
  return spliced.includes('"name": "Box"') === true &&
    spliced.includes('"number"') === true &&
    spliced.includes('"ref": Box') === true;
}
const tests = [
  testSplicePreservesBytes,
  testSplicedShapeSurvives,
];
export {tests};
