/** @typedef {import('@babel/types').Node} Node */
/**
 * Renders one interface heritage entry (`extends` clause member) as a JSDoc
 * type string, keeping type arguments: `extends Partial<Base>` becomes the
 * string `Partial<Base>`, so interface inheritance survives `ts2js` as an
 * intersection member instead of dropping the parent entirely. The type
 * renderer rides along as a parameter (like `expandType` rides into the
 * Asserter) so this module stays dependency-free and cycle-safe.
 * @example
 * heritageEntryToJSDoc({type: 'TSExpressionWithTypeArguments', expression: {type: 'Identifier', name: 'Base'}}, (node) => node.name);
 * @param {Node} node - The heritage entry node.
 * @param {(node: Node) => string} renderType - Renders a type node to a JSDoc string.
 * @returns {string} The JSDoc type string.
 */
function heritageEntryToJSDoc(node, renderType) {
  if (!node || node.type !== 'TSExpressionWithTypeArguments') {
    return 'any';
  }
  const name = renderType(node.expression);
  const params = node.typeParameters?.params;
  if (params?.length) {
    return `${name}<${params.map(renderType).join(', ')}>`;
  }
  return name;
}
export {heritageEntryToJSDoc};
