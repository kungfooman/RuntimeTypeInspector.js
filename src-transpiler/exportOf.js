/**
 * Finds the `export` a declaration is directly part of. That is where Babel
 * attaches the JSDoc of an exported function or class. An `export` further
 * out belongs to an enclosing function and says nothing about this node.
 * @template {{type: string}} T
 * @param {T} node - The function or class node.
 * @param {T[]} parents - The ancestors, outermost first, up to the node or beyond.
 * @returns {T|undefined} The named or default export, if there is one.
 * @example
 * const node = {type: 'FunctionDeclaration'};
 * const parent = {type: 'ExportDefaultDeclaration'};
 * exportOf(node, [parent, node]); // {type: 'ExportDefaultDeclaration'}
 */
function exportOf(node, parents) {
  const parent = parents[parents.lastIndexOf(node) - 1];
  const type = parent?.type;
  if (type === 'ExportNamedDeclaration' || type === 'ExportDefaultDeclaration') {
    return parent;
  }
}
export {exportOf};
