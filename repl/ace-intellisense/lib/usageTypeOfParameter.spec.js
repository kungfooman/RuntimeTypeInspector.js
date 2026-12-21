import {specService} from '../spec-program.js';
import {usageTypeOfParameter} from './usageTypeOfParameter.js';
/**
 * Infers the type of the named parameter of the first function in a source.
 * @param {string} src - The JavaScript source.
 * @param {string} name - The parameter name.
 * @returns {string|undefined} The inferred type text.
 */
function inferParameter(src, name) {
  const {ts, services, sourceFile} = specService(src, 'code.js');
  let parameter;
  const visit = (node) => {
    if (ts.isParameter(node) && node.name.getText() === name) {
      parameter = node;
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return usageTypeOfParameter(services, 'code.js', parameter);
}
// We want: a parameter added to a number to read as number, because the
// uses are all the reader wrote about it.
function testAdditionWithNumberGivesNumber() {
  const src = `function add(a = 0, b) {
  return a + b;
}`;
  return inferParameter(src, 'b') === 'number';
}
// We want: an arrow parameter to read through the inline type comment the
// fix writes there instead of a param tag.
function testArrowParameterReadsInlineType() {
  const src = 'const half = (value) => value / 2;';
  return inferParameter(src, 'value') === 'number';
}
// We want: a parameter with a default to give nothing, because it is not
// any and TypeScript offers no usage fix for it.
function testDefaultedParameterGivesNothing() {
  const src = `function add(a = 0, b) {
  return a + b;
}`;
  return inferParameter(src, 'a') === undefined;
}
// We want: the right name picked when the fix documents several
// parameters, because each line carries its own type.
function testPicksTheNamedParameter() {
  const src = `function mix(count, label) {
  return label.repeat(count - 1);
}`;
  return (
    inferParameter(src, 'count') === 'number' &&
    inferParameter(src, 'label') !== 'number'
  );
}
const tests = [
  testAdditionWithNumberGivesNumber,
  testArrowParameterReadsInlineType,
  testDefaultedParameterGivesNothing,
  testPicksTheNamedParameter,
];
export {tests};
