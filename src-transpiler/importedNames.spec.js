import {parse        } from '@babel/parser';
import {addTypeChecks} from './addTypeChecks.js';
import {expandType   } from './expandType.js';
import {importedNames} from './importedNames.js';
import {parserOptions} from './parserOptions.js';
/**
 * @param {string} head - The import.
 * @returns {boolean} Whether the `Node` of the DOM library is registered.
 */
function registersNode(head) {
  const code = `${head}\n/** @param {Node} a */\nfunction f(a) {}`;
  const filename = 'file.js';
  return addTypeChecks(code, {expandType, filename}).includes(`registerTypedef('Node'`);
}
// Every spelling of an import gives its local name.
function testSpellings() {
  const code = `import A, {b as B} from './a.js';
import * as C from './c.js';
/** @import D, {e as E,
 *   F} from './d.js' */
/** @import * as G from "./g.js" */`;
  return [...importedNames(parse(code, parserOptions))].sort().join('') === 'ABCDEFG';
}
// An import wins over the DOM library, which still fills in other names.
function testImportedNode() {
  return (
    registersNode('') &&
    !registersNode(`import {Node} from './types.js';`) &&
    !registersNode(`/** @import {Node} from './types.js' */`)
  );
}
// `Element` extends the `Node` of the DOM, which must not come in that way.
function testHeritage() {
  const code = `import {Node} from './types.js';
/** @param {Element} a */
function f(a) {}`;
  const filename = 'file.js';
  const output = addTypeChecks(code, {expandType, filename});
  return (
    output.includes(`registerTypedef('Element'`) &&
    !output.includes(`registerTypedef('Node'`)
  );
}
export const tests = [
  testSpellings,
  testImportedNode,
  testHeritage,
];
