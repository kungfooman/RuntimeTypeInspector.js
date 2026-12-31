import {addTypeChecks} from './addTypeChecks.js';
import {expandType   } from './expandType.js';
import {keepOnLine   } from './keepOnLine.js';
// `return` followed by a line break returns undefined, so the operand is wrapped.
function testCommentWithLineBreak() {
  return keepOnLine('/** a */\nfunction () {}') === '(/** a */\nfunction () {})';
}
// A line break further inside the operand does no harm.
function testLaterLineBreak() {
  return keepOnLine('/* a */ {\n}') === '/* a */ {\n}';
}
// The checks turn `x => y => z` into a block with a `return`, which must still
// return the documented inner function.
function testDocumentedInnerArrow() {
  const code = `
const add = (a) =>
  /**
   * @param {number} b - b.
   */
  (b) => a + b;`;
  const output = addTypeChecks(code, {
    expandType,
    filename: 'add.js',
  });
  const body = output.split('\n').filter((line) => !/^(import|export) /.test(line)).join('\n');
  // eslint-disable-next-line no-new-func -- must execute converted code to prove the value
  const run = new Function('inspectType', `${body}\nreturn add(1)(2);`);
  return run(() => true) === 3;
}
export const tests = [
  testDocumentedInnerArrow,
  testCommentWithLineBreak,
  testLaterLineBreak,
];
