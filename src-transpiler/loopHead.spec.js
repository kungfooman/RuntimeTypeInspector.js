import {parse        } from '@babel/parser';
import {addTypeChecks} from './addTypeChecks.js';
import {expandType   } from './expandType.js';
import {parserOptions} from './parserOptions.js';
/**
 * @param {string} name - The variable that a type refers to.
 * @param {string} code - The code that declares it.
 * @returns {string} The code with checks, which has to parse.
 */
function convert(name, code) {
  const doc = `/** @param {typeof ${name}} a */\nfunction f(a) {}\n`;
  const filename = 'file.js';
  const output = addTypeChecks(doc + code, {expandType, filename});
  parse(output, parserOptions);
  return output;
}
// `typeof` in a type registers the variable, but not inside of `for (...)`.
function testLoopHeads() {
  const outputs = [
    convert('loopItem', 'for (const loopItem of [1]) {}'),
    convert('loopKey', 'for (const loopKey in {}) {}'),
    convert('loopIndex', 'for (let loopIndex = 0; loopIndex < 1; loopIndex++) {}'),
  ];
  return outputs.every((output) => !output.includes('registerVariable('));
}
// A declaration in the body of a loop is an ordinary statement.
function testLoopBody() {
  const output = convert('loopBody', 'for (;;) { const loopBody = 1; break; }');
  return output.includes(`registerVariable('loopBody'`);
}
export const tests = [
  testLoopHeads,
  testLoopBody,
];
