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
// We want: completion records to carry tooltip text, because ACE shows the
// doc popup from docText and an empty string would blank it.
function testRecordsCarryDocText() {
  const src = `const helloWorld = 1;\nhel`;
  const {ts, services} = specService(src);
  const found = completionsAtOffset(services, ts, 'example.ts', src.length);
  const entry = found.find(candidate => candidate.value === 'helloWorld');
  return entry !== undefined && typeof entry.docText === 'string' && entry.docText.includes('helloWorld');
}
// We want: an empty file start to return an array, because the completer
// callback must receive a list even when nothing matches.
function testEmptyPositionReturnsArray() {
  const {ts, services} = specService(``);
  const found = completionsAtOffset(services, ts, 'example.ts', 0);
  return Array.isArray(found);
}
// We want: a typed prefix to keep only the names starting with it, case
// ignored, because fetching details for every other name is what made
// completion take seconds with the DOM lib loaded.
function testPrefixKeepsMatchingNames() {
  const src = `const helloWorld = 1;\nconst HelpText = 2;\nconst other = 3;\nhel`;
  const {ts, services} = specService(src);
  const found = completionsAtOffset(services, ts, 'example.ts', src.length, 'hel');
  const values = found.map((entry) => entry.value).sort();
  return values.join(',') === 'HelpText,helloWorld';
}
// We want: entries past the detail budget to keep their bare name as caption
// and no doc, because their details are never fetched, while the entries
// within the budget still show their declaration.
function testDetailBudgetLimitsDetails() {
  const declarations = [];
  for (let index = 0; index < 120; index++) {
    declarations.push(`const name${String(index).padStart(3, '0')} = ${index};`);
  }
  const src = declarations.join('\n') + '\nname';
  const {ts, services} = specService(src);
  const offered = completionsAtOffset(services, ts, 'example.ts', src.length, 'name');
  const found = offered.filter((entry) => /^name\d{3}$/.test(entry.value));
  const detailed = found.filter((entry) => entry.docText !== '');
  const bare = found.filter((entry) => entry.docText === '');
  return (
    found.length === 120 &&
    detailed.length === 100 &&
    bare.every((entry) => entry.caption === entry.value)
  );
}
const tests = [
  testLocalNameOffered,
  testRecordsCarryDocText,
  testEmptyPositionReturnsArray,
  testPrefixKeepsMatchingNames,
  testDetailBudgetLimitsDetails,
];
export {tests};
