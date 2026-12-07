import {createLanguageServiceHost} from './createLanguageServiceHost.js';
import {specService} from '../spec-program.js';
// We want: the documented example to answer file queries, because the JSDoc
// promises the host serves the files it was built with.
function testDocumentedExample() {
  const {ts} = specService(`const a = 1;`);
  const host = createLanguageServiceHost(ts, {'a.ts': ''}, {'a.ts': '0'}, {}, 'lib.d.ts');
  return host.fileExists('a.ts') === true && host.fileExists('missing.ts') === false;
}
// We want: the versions record to stay shared, because the editor bumps it
// per keystroke and the service must observe the same object.
function testVersionsStayShared() {
  const {ts} = specService(`const a = 1;`);
  const versions = {'a.ts': '0'};
  const host = createLanguageServiceHost(ts, {'a.ts': 'x'}, versions, {}, 'lib.d.ts');
  versions['a.ts'] = '1';
  return host.getScriptVersion('a.ts') === '1';
}
// We want: unknown versions to default to zero, because fresh files enter
// the service before their first keystroke bump.
function testUnknownVersionDefaultsToZero() {
  const {ts} = specService(`const a = 1;`);
  const host = createLanguageServiceHost(ts, {}, {}, {}, 'lib.d.ts');
  return host.getScriptVersion('fresh.ts') === '0';
}
// We want: snapshots to carry file contents, because the service diffs
// snapshots to decide what to recheck.
function testSnapshotCarriesContents() {
  const {ts} = specService(`const a = 1;`);
  const host = createLanguageServiceHost(ts, {'a.ts': 'hello'}, {'a.ts': '0'}, {}, 'lib.d.ts');
  return host.getScriptSnapshot('a.ts').getText(0, 5) === 'hello';
}
const tests = [
  testDocumentedExample,
  testVersionsStayShared,
  testUnknownVersionDefaultsToZero,
  testSnapshotCarriesContents,
];
export {tests};
