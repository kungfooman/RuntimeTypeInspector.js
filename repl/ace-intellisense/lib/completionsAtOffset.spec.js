import {completionsAtOffset} from './completionsAtOffset.js';
import {specService} from '../spec-program.js';
// We want: a mid identifier offset to offer the declared name, because the
// completer must surface locals before keywords.
function testLocalNameOffered() {
  const src = `const helloWorld = 1;\nhel`;
  const {ts, services} = specService(src);
  const found = completionsAtOffset(services, ts, 'example.ts', src.length);
  return found.some(entry => entry.value === 'helloWorld');
}
// We want: completion records to carry tooltip HTML, because ACE shows the
// doc popup from docHTML and an empty string would blank it.
function testRecordsCarryDocHtml() {
  const src = `const helloWorld = 1;\nhel`;
  const {ts, services} = specService(src);
  const found = completionsAtOffset(services, ts, 'example.ts', src.length);
  const entry = found.find(candidate => candidate.value === 'helloWorld');
  return entry !== undefined && typeof entry.docHTML === 'string' && entry.docHTML.includes('helloWorld');
}
// We want: an empty file start to return an array, because the completer
// callback must receive a list even when nothing matches.
function testEmptyPositionReturnsArray() {
  const {ts, services} = specService(``);
  const found = completionsAtOffset(services, ts, 'example.ts', 0);
  return Array.isArray(found);
}
const tests = [
  testLocalNameOffered,
  testRecordsCarryDocHtml,
  testEmptyPositionReturnsArray,
];
export {tests};
