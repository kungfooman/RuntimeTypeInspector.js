import {fetchRealLibFiles} from './fetchRealLibFiles.js';
// We want: the documented example to hold, because the JSDoc promises it.
function testDocumentedExample() {
  const fetchFunction = async () => ({text: async () => ''});
  return fetchRealLibFiles(fetchFunction, '', ['a']).then(files => files.a === '');
}
// We want: every requested file to land keyed by name, because the host
// indexes virtual files by name and a shifted order would swap contents.
function testFilesKeyedByName() {
  const bodies = {'x/lib.a': 'aaa', 'x/lib.b': 'bbb'};
  const fetchFunction = async url => ({text: async () => bodies[url]});
  return fetchRealLibFiles(fetchFunction, 'x/', ['lib.a', 'lib.b']).then(files => files['lib.a'] === 'aaa' && files['lib.b'] === 'bbb');
}
const tests = [
  testDocumentedExample,
  testFilesKeyedByName,
];
export {tests};
