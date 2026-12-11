import {boxTokens} from './boxTokens.js';
/**
 * Boxes a call signature's declaration, because the TYPE header shows the
 * flattened signature string while the way into a function-typed parameter
 * like `(value: number) => unknown` lives in the written syntax: boxing the
 * declaration keeps every parameter and return type clickable, so `every`
 * digs its predicate instead of ending at dead text. Signatures without a
 * declaration stay on the string header, and the cap matches the declaration
 * previews so long implementations never flood the header.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').TypeChecker} checker - The program checker.
 * @param {import('typescript').Signature} signature - The resolved call signature.
 * @returns {Array<import('./boxTokens.js').BoxToken>|undefined} The declaration boxes, if it has one.
 * @example
 * signatureBoxes(ts, checker, everySignature); // returns boxes for the predicate and the return
 */
export function signatureBoxes(ts, checker, signature) {
  const declaration = signature.getDeclaration();
  if (declaration === undefined) {
    return undefined;
  }
  return boxTokens(ts, checker, declaration, [], 8);
}
