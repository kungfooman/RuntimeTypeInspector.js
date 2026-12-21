/**
 * @typedef {object} GenericTargetParam
 * @property {string} name - The parameter name the rows and inputs show.
 * @property {import('typescript').Type|undefined} constraint - The declared constraint, if any.
 * @property {import('typescript').TypeNode|undefined} constraintNode - The constraint syntax, if written.
 * @property {import('typescript').Symbol|undefined} symbol - The parameter handle, if any.
 */
/**
 * @typedef {object} GenericTargetInfo
 * @property {string} targetName - The generic target name the probe text uses.
 * @property {import('typescript').Symbol|undefined} symbol - The target handle for the declaration preview.
 * @property {Array<GenericTargetParam>} params - One entry per type parameter.
 * @property {readonly import('typescript').Type[]} argTypes - The evaluated inputs, positionally.
 * @property {Array<string>} aliasArgs - The arguments written in the alias, if alias-mediated.
 */
/**
 * Describes the generic target behind a hovered type, because the sidebar
 * shows the general definition first and lets the user specialize it live.
 * Direct references like `Box<string>` read their inputs from the checker's
 * own inference record, while alias-mediated ones like `TodoPreview` read
 * the inputs written in the alias declaration. Mismatched counts and bare
 * parameter aliases bind nothing instead of a wrong row.
 * @param {import('typescript').TypeChecker} ts - The TypeScript compiler API.
 * @param {import('typescript').Type|undefined} type - The hovered type, if any.
 * @param {import('typescript').TypeChecker} typeChecker - The program checker.
 * @returns {GenericTargetInfo|undefined} The generic target, if the type has one.
 * @example
 * genericTargetInfo(ts, pickType, checker); // returns Pick with T and K plus their inputs
 */
import {declarationParams} from './declarationParams.js';
import {typedefTypeParameters} from './typedefTypeParameters.js';
import {typedefWrittenType} from './typedefWrittenType.js';
export function genericTargetInfo(ts, type, typeChecker) {
  if (type === undefined) {
    return undefined;
  }
  /** @type {readonly import('typescript').Type[]|undefined} */
  let argTypes;
  /** @type {import('typescript').Type|undefined} */
  let target;
  /** @type {Array<string>} */
  let aliasArgs = [];
  const directArgs = typeChecker.getTypeArguments(type);
  if (directArgs !== undefined && directArgs.length > 0 && type.target !== undefined) {
    target = type.target;
    argTypes = directArgs;
  } else {
    const aliasSymbol = type.aliasSymbol;
    const aliasDeclarations = aliasSymbol === undefined ? undefined : aliasSymbol.getDeclarations();
    const missingAlias = aliasDeclarations === undefined || aliasDeclarations.length === 0;
    const aliasDecl = missingAlias ? undefined : aliasDeclarations[0];
    const aliasType = typedefWrittenType(ts, aliasDecl);
    if (aliasType !== undefined && ts.isTypeReferenceNode(aliasType)) {
      const referenceArgs = aliasType.typeArguments;
      if (referenceArgs !== undefined) {
        const aliasTarget = typeChecker.getTypeFromTypeNode(aliasType).target;
        if (aliasTarget !== undefined) {
          target = aliasTarget;
          argTypes = referenceArgs.map((arg) => typeChecker.getTypeFromTypeNode(arg));
          aliasArgs = referenceArgs.map((arg) => arg.getText());
        }
      }
    }
  }
  if (target === undefined || argTypes === undefined) {
    return undefined;
  }
  let holder = target.symbol;
  if (target.aliasSymbol !== undefined) {
    holder = target.aliasSymbol;
  }
  const holderDeclarations = holder === undefined ? undefined : holder.getDeclarations();
  const missingHolder = holderDeclarations === undefined || holderDeclarations.length === 0;
  const holderDecl = missingHolder ? undefined : holderDeclarations[0];
  const holderParams = typedefTypeParameters(ts, holderDecl);
  const fallbackParams = holderDecl !== undefined && 'typeParameters' in holderDecl ? holderDecl.typeParameters : undefined;
  const paramNodes = holderParams === undefined ? (fallbackParams ?? []) : holderParams;
  if (paramNodes.length !== argTypes.length) {
    return undefined;
  }
  const params = declarationParams(ts, typeChecker, paramNodes);
  return {
    targetName: holder === undefined ? '' : holder.name,
    symbol: holder,
    params,
    argTypes,
    aliasArgs,
  };
}
