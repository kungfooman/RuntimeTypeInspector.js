import {recurseCandidates} from './templateCandidates.js';
import {typedefs         } from './registerTypedef.js';
// Parts that stand for any text of their kind.
const openParts = ['string', 'number', 'any'];
// Parts that are written out as text, `boolean` for both of its values.
const wordParts = {
  boolean: ['false', 'true'],
  null: ['null'],
  undefined: ['undefined'],
};
/**
 * Splits a template literal type into one pattern per combination of its known
 * parts. A pattern without `types` is a plain text.
 * @example
 * // input: {type: 'templateLiteral', quasis: ['a-', ''], types: [{type: 'union', members: ["'x'", 'string']}]}
 * templatePatterns(expandType("`a-${'x' | string}`"));
 * // [{type: 'templateLiteral', quasis: ['a-x'], types: []},
 * //  {type: 'templateLiteral', quasis: ['a-', ''], types: ['string']}]
 * @param {*} type - The template literal or one of its parts.
 * @param {number} depth - The depth to detect recursion.
 * @returns {{type?: string, quasis: string[], types: *[]}[]|undefined} The
 * patterns, undefined when a part is unknown. Those of a part have no `type`.
 */
function templatePatterns(type, depth = 0) {
  /**
   * @param {string} text - A text.
   * @returns {{quasis: string[], types: *[]}} Its pattern.
   */
  const plain = (text) => ({
    quasis: [text],
    types: [],
  });
  if (depth > 16 || type === undefined) {
    return undefined;
  }
  const texts = wordParts[type] ?? recurseCandidates(type, () => undefined, depth);
  if (texts) {
    return texts.map(plain);
  }
  if (typeof type === 'string' && !openParts.includes(type)) {
    return templatePatterns(typedefs[type], depth + 1);
  }
  if (type.type === 'union') {
    /** @type {*[]} */
    const {members} = type;
    const lists = members.map((member) => templatePatterns(member, depth + 1));
    return lists.includes(undefined) ? undefined : lists.flat();
  }
  if (type.type !== 'templateLiteral') {
    return [{
      quasis: ['', ''],
      types: [type],
    }];
  }
  let patterns = [plain(type.quasis[0])];
  for (const [index, part] of type.types.entries()) {
    const middles = templatePatterns(part, depth + 1);
    if (!middles) {
      return undefined;
    }
    const after = type.quasis[index + 1];
    patterns = patterns.flatMap((before) => middles.map((middle) => {
      const quasis = [...before.quasis];
      quasis[quasis.length - 1] += middle.quasis[0];
      quasis.push(...middle.quasis.slice(1));
      quasis[quasis.length - 1] += after;
      return {
        type: 'templateLiteral',
        quasis,
        types: [...before.types, ...middle.types],
      };
    }));
  }
  return patterns;
}
export {templatePatterns};
