/**
 * @import {HeaderToken} from './headerTokens.js'
 */
import {headerTokens} from './headerTokens.js';
import {memberSpellings} from './memberSpellings.js';
import {signatureTokens} from './signatureTokens.js';
/**
 * Spells an object's members as header tokens, with the modifiers
 * TypeScript itself reports for them (`readonly`, `?`, method form), because
 * dropping them changes the type: `{ a: number; b: string; }` is not
 * `{ a?: number; readonly b: string; }`. Member names link to the property
 * and member types stay clickable. The viewed root takes one line per
 * member, every nested object stays inline.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').TypeChecker} checker - The program checker.
 * @param {import('typescript').Type} type - The object type.
 * @param {boolean} isRoot - True for the viewed root, one line per member.
 * @param {Array<import('typescript').Type>} ancestry - The ancestor types for cycle guarding.
 * @returns {Array<HeaderToken>} The tokens of the object.
 * @example
 * // input: type Lit = {a?: number, readonly b: string, m(): void};
 * objectTokens(ts, checker, litType, false, []);
 * // returns tokens joining to '{ a?: number; readonly b: string; m(): void; }'
 */
export function objectTokens(ts, checker, type, isRoot, ancestry) {
  const spellings = memberSpellings(ts, checker, type);
  const fallback = {readonly: false, optional: false, method: false};
  const methodForm = {construct: false, arrow: false};
  /** @type {Array<HeaderToken>} */
  const tokens = [{text: isRoot ? '{' : '{ '}];
  const close = isRoot ? ';' : '; ';
  type.getProperties().forEach((property) => {
    const propertyType = checker.getTypeOfSymbol(property);
    const spelling = spellings.get(property.name) ?? fallback;
    const signatures = propertyType.getCallSignatures();
    const nameToken = {text: property.name, link: 'property', type: propertyType, symbol: property};
    if (spelling.method && signatures.length > 0) {
      // Each overload of a method is its own member, as TypeScript prints it.
      signatures.forEach((signature) => {
        if (isRoot) {
          tokens.push({text: '\n  '});
        }
        tokens.push(nameToken);
        tokens.push(...signatureTokens(ts, checker, signature, methodForm, ancestry));
        tokens.push({text: close});
      });
      return;
    }
    if (isRoot) {
      tokens.push({text: '\n  '});
    }
    if (spelling.readonly) {
      tokens.push({text: 'readonly '});
    }
    tokens.push(nameToken);
    tokens.push({text: spelling.optional ? '?: ' : ': '});
    tokens.push(...headerTokens(ts, checker, propertyType, undefined, ancestry));
    tokens.push({text: close});
  });
  tokens.push({text: isRoot ? '\n}' : '}'});
  return tokens;
}
