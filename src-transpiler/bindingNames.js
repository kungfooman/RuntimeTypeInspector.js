/**
 * Lists every name that a binding pattern or a statement declares.
 * @param {Record<string, any>|null|undefined} pattern - Babel node, `null` for a hole.
 * @returns {string[]} The declared names in source order.
 * @example
 * const pattern = parse('const {a, b: [c, ...d]} = x').program.body[0].declarations[0].id;
 * bindingNames(pattern); // ['a', 'c', 'd']
 * @example
 * bindingNames(parse('export let a, b;').program.body[0]); // ['a', 'b']
 */
function bindingNames(pattern) {
  switch (pattern?.type) {
    case 'Identifier':
      return [pattern.name];
    case 'ObjectPattern':
      return pattern.properties.flatMap(
        (/** @type {Record<string, any>} */ property) => bindingNames(property.value ?? property),
      );
    case 'ArrayPattern':
      return pattern.elements.flatMap(bindingNames);
    case 'AssignmentPattern':
      return bindingNames(pattern.left);
    case 'RestElement':
      return bindingNames(pattern.argument);
    case 'TSParameterProperty':
      return bindingNames(pattern.parameter);
    case 'VariableDeclaration':
      return pattern.declarations.flatMap(bindingNames);
    case 'ExportNamedDeclaration':
      return bindingNames(pattern.declaration);
    case 'ExportDefaultDeclaration':
      return bindingNames(pattern.declaration.id);
    default:
      return pattern?.id ? bindingNames(pattern.id) : [];
  }
}
export {bindingNames};
