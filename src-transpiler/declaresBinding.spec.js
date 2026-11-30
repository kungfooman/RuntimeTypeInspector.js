import {declaresBinding} from './declaresBinding.js';
// An identifier declares exactly its own spelling.
function testIdentifierMatch() {
  const pattern = {
    type: 'Identifier',
    name: 'Vec',
  };
  return declaresBinding(pattern, 'Vec') === true &&
    declaresBinding(pattern, 'Box') === false;
}
// Destructuring (object, array, defaults, rest) still declares the leaf:
// `const {Vec} = require(...)` resolves like any other binding.
function testDestructuredDeclares() {
  const objectPattern = {
    type: 'ObjectPattern',
    properties: [
      {
        type: 'ObjectProperty',
        value: {
          type: 'Identifier',
          name: 'Vec',
        },
      },
    ],
  };
  const arrayPattern = {
    type: 'ArrayPattern',
    elements: [
      {
        type: 'Identifier',
        name: 'Vec',
      },
    ],
  };
  const defaulted = {
    type: 'AssignmentPattern',
    left: {
      type: 'Identifier',
      name: 'Vec',
    },
  };
  const rested = {
    type: 'RestElement',
    argument: {
      type: 'Identifier',
      name: 'Vec',
    },
  };
  return declaresBinding(objectPattern, 'Vec') === true &&
    declaresBinding(arrayPattern, 'Vec') === true &&
    declaresBinding(defaulted, 'Vec') === true &&
    declaresBinding(rested, 'Vec') === true &&
    declaresBinding(objectPattern, 'Box') === false;
}
// Nullish and unknown node types declare nothing, never throw.
function testMissingFailsClosed() {
  const literal = {
    type: 'Literal',
    value: 1,
  };
  return declaresBinding(null, 'Vec') === false &&
    declaresBinding(undefined, 'Vec') === false &&
    declaresBinding(literal, 'Vec') === false;
}
const tests = [
  testIdentifierMatch,
  testDestructuredDeclares,
  testMissingFailsClosed,
];
export {tests};
