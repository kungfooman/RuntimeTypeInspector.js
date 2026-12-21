import ts from 'typescript';
import {fetchModuleGraph} from './fetchModuleGraph.js';
/**
 * Serves a fixed set of module texts by URL, counting every request.
 * @param {Object<string, string>} served - The module texts by URL.
 * @returns {{fetchFunction: Function, requests: Array<string>}} The stub fetch and its log.
 */
function stubFetch(served) {
  const requests = [];
  const fetchFunction = (url) => {
    requests.push(url);
    const text = () => Promise.resolve(served[url]);
    return Promise.resolve({text});
  };
  return {fetchFunction, requests};
}
// We want: the whole relative import graph keyed by URL path, including a
// module above the entry folder, because the runtime imports from its
// sibling folders and the language service resolves those paths verbatim.
async function testCrawlsRelativeGraph() {
  const {fetchFunction} = stubFetch({
    'https://host/runtime/index.js': `export * from './a.js';
import {b} from '../shared/b.js';`,
    'https://host/runtime/a.js': 'export const a = 1;',
    'https://host/shared/b.js': 'export const b = 2;',
  });
  const files = await fetchModuleGraph(ts, fetchFunction, 'https://host/runtime/index.js');
  const paths = Object.keys(files).sort();
  return (
    paths.join(',') === '/runtime/a.js,/runtime/index.js,/shared/b.js' &&
    files['/shared/b.js'] === 'export const b = 2;'
  );
}
// We want: bare specifiers skipped and every module fetched once, because
// packages and node built-ins have no URL next to the entry, and a cycle
// between two modules must not loop forever.
async function testSkipsBareAndFetchesOnce() {
  const {fetchFunction, requests} = stubFetch({
    'https://host/index.js': `import fs from 'fs';
import {a} from './a.js';`,
    'https://host/a.js': `import './index.js';
export const a = 1;`,
  });
  await fetchModuleGraph(ts, fetchFunction, 'https://host/index.js');
  return requests.sort().join(',') === 'https://host/a.js,https://host/index.js';
}
const tests = [
  testCrawlsRelativeGraph,
  testSkipsBareAndFetchesOnce,
];
export {tests};
