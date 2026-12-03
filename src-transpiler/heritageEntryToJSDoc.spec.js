import {heritageEntryToJSDoc} from './heritageEntryToJSDoc.js';
// A bare-name heritage entry renders to its name, so `extends Base`
// survives as the intersection member `Base`.
function testBareNameHeritage() {
  const node = {
    type: 'TSExpressionWithTypeArguments',
    expression: {
      type: 'Identifier',
      name: 'Base',
    },
  };
  const actual = heritageEntryToJSDoc(node, (inner) => inner.name);
  return actual === 'Base';
}
// Type arguments survive the render, so `extends Partial<Base>` keeps
// its argument instead of collapsing to the bare `Partial`.
function testHeritageKeepsTypeArguments() {
  const node = {
    type: 'TSExpressionWithTypeArguments',
    expression: {
      type: 'Identifier',
      name: 'Partial',
    },
    typeParameters: {
      params: [{
        type: 'Identifier',
        name: 'Base',
      }],
    },
  };
  const actual = heritageEntryToJSDoc(node, (inner) => inner.name);
  return actual === 'Partial<Base>';
}
// Non-heritage nodes fail closed to `any`: the `extends` renderer must
// never crash on shapes it does not own.
function testNonHeritageRendersAny() {
  const node = {
    type: 'Identifier',
    name: 'Base',
  };
  const actual = heritageEntryToJSDoc(node, (inner) => inner.name);
  return actual === 'any';
}
export const tests = [
  testBareNameHeritage,
  testHeritageKeepsTypeArguments,
  testNonHeritageRendersAny,
];
