import {evaluateConstant} from './evaluateConstant.js';
/**
 * @typedef {Record<string, any>} EnumEntry
 * @property {string} name - The member name.
 * @property {number|string|undefined} value - The constant value, if it is known.
 * @property {Record<string, any>|undefined} initializer - Expression to print when the value is not known,
 * or when it is a plain constant expression that reads better as written.
 */
/**
 * Resolves the members of an enum in order. Members may refer to earlier
 * ones (`Both = A | B`), which an object literal cannot do, so those carry
 * their computed value instead of their source.
 * @param {Record<string, any>} node - Babel `TSEnumDeclaration` node.
 * @param {Map<string, number|string|undefined>} known - Values of the members so far. Shared
 * between declarations of the same enum, and extended by this one.
 * @returns {EnumEntry[]} The members with their values.
 * @example
 * const [node] = parse('enum E { A = 1, B, C = A | B }').program.body;
 * enumEntries(node, new Map()).map((entry) => entry.value); // [1, 2, 3]
 */
function enumEntries(node, known) {
  const enumName = node.id.name;
  let next = 0;
  return node.members.map((/** @type {Record<string, any>} */ {id, initializer}) => {
    const name = id.name ?? id.value;
    if (!initializer) {
      const value = next++;
      known.set(name, value);
      return {
        name,
        value,
        initializer,
      };
    }
    let refersToMember = false;
    /**
     * @param {any} reference - A node that is not a constant by itself.
     * @returns {number|string|undefined} The value of the member it names.
     */
    const lookup = (reference) => {
      let member = reference.type === 'Identifier' ? reference.name : undefined;
      if (reference.type === 'MemberExpression' && reference.object.name === enumName) {
        const {property} = reference;
        member = reference.computed ? property.value : property.name;
      }
      if (!known.has(member)) {
        return undefined;
      }
      refersToMember = true;
      return known.get(member);
    };
    const value = evaluateConstant(initializer, lookup);
    if (typeof value === 'number') {
      next = value + 1;
    }
    known.set(name, value);
    return {
      name,
      value,
      initializer: refersToMember && value !== undefined ? undefined : initializer,
    };
  });
}
export {enumEntries};
