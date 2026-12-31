/**
 * Lists every name that a binding pattern declares.
 * @param {Record<string, any>|null|undefined} pattern - Babel pattern node, `null` for a hole.
 * @returns {string[]} The declared names in source order.
 * @example
 * const pattern = parse('const {a, b: [c, ...d]} = x').program.body[0].declarations[0].id;
 * bindingNames(pattern); // ['a', 'c', 'd']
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
    default:
      return [];
  }
}
export {bindingNames};
