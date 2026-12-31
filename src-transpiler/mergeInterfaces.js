/**
 * Joins interfaces of the same name into the first one, as TypeScript does,
 * since JSDoc allows only one `@typedef` per name.
 * @param {Record<string, any>[]} body - The statements of one block.
 * @returns {Record<string, any>[]} The statements without the later declarations.
 * @example
 * const {body} = parse('interface A { a: 1 } interface A { b: 2 }').program;
 * mergeInterfaces(body).length; // 1
 */
function mergeInterfaces(body) {
  const first = new Map();
  return body.filter((statement) => {
    const node = statement.declaration ?? statement;
    if (node.type !== 'TSInterfaceDeclaration') {
      return true;
    }
    const {name} = node.id;
    const earlier = first.get(name);
    if (!earlier) {
      first.set(name, node);
      return true;
    }
    earlier.body.body.push(...node.body.body);
    const parents = [...earlier.extends ?? [], ...node.extends ?? []];
    earlier.extends = parents;
    return false;
  });
}
export {mergeInterfaces};
