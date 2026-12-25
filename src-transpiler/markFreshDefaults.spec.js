import {parse            } from '@babel/parser';
import {markFreshDefaults} from './markFreshDefaults.js';
/**
 * Marks the first parameter of a throwaway function.
 * @param {string} parameter - Source of the parameter.
 * @returns {object} The marked parameter node.
 */
function mark(parameter) {
  const ast = parse(`function test(${parameter}) {}`);
  const [statement] = ast.program.body;
  const [param] = statement.params;
  markFreshDefaults(param);
  return param;
}
// Literals are marked at every level, past holes and rest elements.
function testNestedDefaultsAreMarked() {
  const param = mark('{a: [, b = {c: 1}], ...others} = {d: 1}');
  const [property] = param.left.properties;
  const inner = property.value.elements[1];
  return (
    param.right.callee?.name === 'markFresh' &&
    inner.right.callee?.name === 'markFresh'
  );
}
// A parameter without defaults has nothing to mark.
function testPlainParameter() {
  const param = mark('a');
  return param.type === 'Identifier';
}
export const tests = [
  testNestedDefaultsAreMarked,
  testPlainParameter,
];
