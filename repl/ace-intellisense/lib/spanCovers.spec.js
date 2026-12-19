import {spanCovers} from './spanCovers.js';
import {specService} from '../spec-program.js';
// We want: the documented example to hold, because the JSDoc promises it.
function testDocumentedExample() {
  return spanCovers({start: 6, length: 3}, 8) === true;
}
// We want: the first character to count, because the span starts there.
function testStartCovered() {
  return spanCovers({start: 6, length: 3}, 6) === true;
}
// We want: the offset just past the span to miss, because the end is
// exclusive and that offset belongs to the next character.
function testEndExcluded() {
  return spanCovers({start: 6, length: 3}, 9) === false;
}
// We want: the space after a name to miss its quick info, because the
// language service answers there with the name before it and the card
// must only open while the pointer is over the name itself.
function testQuickInfoAfterNameMisses() {
  const src = 'const foo = 1;';
  const {services} = specService(src);
  const offset = src.indexOf('foo') + 3;
  const info = services.getQuickInfoAtPosition('example.ts', offset);
  return (
    info !== undefined &&
    spanCovers(info.textSpan, offset) === false
  );
}
const tests = [
  testDocumentedExample,
  testStartCovered,
  testEndExcluded,
  testQuickInfoAfterNameMisses,
];
export {tests};
