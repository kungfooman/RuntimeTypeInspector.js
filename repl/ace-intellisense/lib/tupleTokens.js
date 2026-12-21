/**
 * @import {HeaderToken} from './headerTokens.js'
 */
import {headerTokens} from './headerTokens.js';
import {postfixTypeTokens} from './postfixTypeTokens.js';
/**
 * Spells a tuple as header tokens from TypeScript's own tuple facts, because
 * the element types alone lose what makes the tuple: `[a: 1, b?: 2,
 * ...rest: 3[]]` is not `[1, 2, 3]`. The tuple target carries the element
 * flags (optional, rest, variadic), the labels and the readonly flag, so a
 * reference to a tuple alias reads them there just like a bare tuple.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').TypeChecker} checker - The program checker.
 * @param {import('typescript').TypeReference} type - The tuple type or a reference to one.
 * @param {Array<import('typescript').Type>} ancestry - The ancestor types for cycle guarding.
 * @returns {Array<HeaderToken>} The tokens of the tuple.
 * @example
 * // input: type Tup = [a: 1, b?: 2, ...rest: 3[]];
 * tupleTokens(ts, checker, tupType, []); // returns tokens joining to '[a: 1, b?: 2, ...rest: 3[]]'
 */
export function tupleTokens(ts, checker, type, ancestry) {
  const target = type.target === undefined ? type : type.target;
  const tuple = /** @type {import('typescript').TupleType} */ (target);
  const elements = checker.getTypeArguments(type);
  const elementFlags = tuple.elementFlags ?? [];
  const labels = tuple.labeledElementDeclarations ?? [];
  /** @type {Array<HeaderToken>} */
  const tokens = [];
  if (tuple.readonly === true) {
    tokens.push({text: 'readonly '});
  }
  tokens.push({text: '['});
  elements.forEach((element, index) => {
    if (index > 0) {
      tokens.push({text: ', '});
    }
    const flags = elementFlags[index] ?? ts.ElementFlags.Required;
    const rest = (flags & ts.ElementFlags.Rest) !== 0;
    const variadic = (flags & ts.ElementFlags.Variadic) !== 0;
    const optional = (flags & ts.ElementFlags.Optional) !== 0;
    const label = labels[index];
    if (rest || variadic) {
      tokens.push({text: '...'});
    }
    if (label !== undefined && label.name !== undefined) {
      tokens.push({text: label.name.getText() + (optional ? '?' : '') + ': '});
    }
    if (rest) {
      tokens.push(...postfixTypeTokens(ts, checker, element, '[]', ancestry));
    } else if (optional && label === undefined) {
      tokens.push(...postfixTypeTokens(ts, checker, element, '?', ancestry));
    } else {
      tokens.push(...headerTokens(ts, checker, element, undefined, ancestry));
    }
  });
  tokens.push({text: ']'});
  return tokens;
}
