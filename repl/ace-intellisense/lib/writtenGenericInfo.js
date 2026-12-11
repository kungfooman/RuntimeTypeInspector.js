/**
 * @import {GenericTargetParam} from './genericTargetInfo.js'
 */
/**
 * @typedef {object} WrittenGenericView
 * @property {import('typescript').Symbol} symbol - The holder handle for the declaration preview.
 * @property {object} generic - The inputs tracking the specialization.
 * @property {string} generic.qualified - The holder name the probe text uses.
 * @property {Array<GenericTargetParam>} generic.params - One entry per type parameter.
 * @property {Array<string>} generic.args - The written argument texts, positionally.
 * @property {Array<import('typescript').Type>} generic.argTypes - The evaluated inputs, positionally.
 */
/**
 * Builds the generic view from the written reference itself, because a
 * variadic tuple alias like `DSDF<string, number>` spreads before the
 * sidebar ever sees it: the instantiation carries four element types and
 * no alias link, so the evaluated shape cannot name its two parameters
 * while the reference still spells them. The holder comes from the name
 * at the cursor and every argument from its written syntax, so the view
 * matches what the user clicked. References without arguments, names
 * outside an alias declaration and mismatched counts stay undefined, so
 * every existing path keeps its own resolution.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').TypeChecker} checker - The program checker.
 * @param {import('typescript').TypeReferenceNode} reference - The clicked reference.
 * @returns {WrittenGenericView|undefined} The holder inputs, if the name declares a matching alias.
 * @example
 * writtenGenericInfo(ts, checker, dsdfReference); // returns DSDF with First and Second inputs
 */
import {declarationParams} from './declarationParams.js';
export function writtenGenericInfo(ts, checker, reference) {
  const written = reference.typeArguments;
  if (written === undefined) {
    return undefined;
  }
  if (ts.isIdentifier(reference.typeName) === false) {
    return undefined;
  }
  const viewed = checker.getSymbolAtLocation(reference.typeName);
  if (viewed === undefined) {
    return undefined;
  }
  const declarations = viewed.getDeclarations();
  const decl = declarations === undefined || declarations.length === 0 ? undefined : declarations[0];
  if (decl === undefined || ts.isTypeAliasDeclaration(decl) === false) {
    return undefined;
  }
  const typeParameters = decl.typeParameters;
  if (typeParameters === undefined || typeParameters.length !== written.length) {
    return undefined;
  }
  const params = declarationParams(ts, checker, typeParameters);
  const generic = {
    qualified: reference.typeName.getText(),
    params,
    args: written.map((arg) => arg.getText()),
    argTypes: written.map((arg) => checker.getTypeFromTypeNode(arg)),
  };
  return {symbol: viewed, generic};
}
