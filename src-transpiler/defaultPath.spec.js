import {parse      } from '@babel/parser';
import {defaultPath} from './defaultPath.js';
/**
 * Path of the only default whose value is `0` in a parameter.
 * @param {string} parameter - Source of the parameter.
 * @returns {(string|number)[]|undefined} The path.
 */
function pathOf(parameter) {
  const ast = parse(`function test(${parameter}) {}`);
  const [statement] = ast.program.body;
  let found;
  const walk = (node, nodes) => {
    if (!node || typeof node.type !== 'string') {
      return;
    }
    const trail = [...nodes, node];
    if (node.type === 'AssignmentPattern' && node.right.value === 0) {
      found = trail;
    }
    const children = [node.left, node.value, node.argument];
    for (const child of [...children, ...node.properties ?? [], ...node.elements ?? []]) {
      walk(child, trail);
    }
  };
  walk(statement.params[0], []);
  return defaultPath(found);
}
// The path holds the names and positions on the way, holes count as positions
// and defaults further out add nothing.
function testNestedPath() {
  const path = pathOf('{a: [, {b: x = 0}] = []} = {}');
  return path.join() === 'a,1,b';
}
// The default of the whole parameter sits at its root.
function testRootPath() {
  return pathOf('{a} = 0').length === 0;
}
// Literal keys are known, with and without brackets.
function testLiteralKeys() {
  const quoted = pathOf("{'a-b': x = 0}");
  const bracketed = pathOf("{['a']: x = 0}");
  const number = pathOf('{[0]: x = 0}');
  return quoted.join() === 'a-b' && bracketed.join() === 'a' && number.join() === '0';
}
// A key variable must not be taken for the name of the property, and a rest
// element shifts the positions behind it.
function testOpenPositions() {
  const computed = pathOf('{[a]: x = 0}');
  const rest = pathOf('[...[x = 0]]');
  return computed === undefined && rest === undefined;
}
export const tests = [
  testNestedPath,
  testRootPath,
  testLiteralKeys,
  testOpenPositions,
];
