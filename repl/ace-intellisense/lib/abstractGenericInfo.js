/**
 * @import {GenericTargetParam} from './genericTargetInfo.js'
 */
/**
 * @typedef {object} AbstractGenericInfo
 * @property {string} targetName - The generic holder name the probe text uses.
 * @property {import('typescript').Symbol} symbol - The holder handle for the declaration preview.
 * @property {Array<GenericTargetParam>} params - One entry per type parameter.
 * @property {Array<import('typescript').Type|undefined>} argTypes - The declared inputs, unbound when abstract.
 */
/**
 * Describes the type parameters behind a generic holder itself, because
 * clicking the `Double` name in `type Double<T> = [T, T]` should offer a
 * `T` input that specializes live instead of landing on a dead abstract view:
 * concrete instantiations resolve through genericTargetInfo, but the
 * abstract alias never instantiates anything, so this reads the parameters
 * straight from the holder declaration. Holders without parameters stay
 * undefined, and the alias-mediated union view keeps its own path, so only
 * genuinely abstract shapes arrive here. When the hovered type links
 * nothing, the caller passes the holder symbol resolved from the name at
 * the cursor instead: a variadic spread of a generic reference leaves the
 * type with neither alias nor symbol, but the name still resolves.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').Type|undefined} type - The hovered type, if any.
 * @param {import('typescript').TypeChecker} checker - The program checker.
 * @param {import('typescript').Symbol|undefined} [holder] - The holder handle, when the type links nothing.
 * @returns {AbstractGenericInfo|undefined} The holder parameters, if it declares any.
 * @example
 * abstractGenericInfo(ts, doubleType, checker); // returns Double with T and no bound input
 * @example
 * abstractGenericInfo(ts, undefined, checker, tripleSymbol); // returns Triple with Value and no bound input
 */
export function abstractGenericInfo(ts, type, checker, holder) {
  let resolved = holder;
  if (resolved === undefined && type !== undefined) {
    resolved = type.aliasSymbol === undefined ? type.symbol : type.aliasSymbol;
  }
  if (resolved === undefined) {
    return undefined;
  }
  const declarations = resolved.getDeclarations();
  const missing = declarations === undefined || declarations.length === 0;
  const decl = missing ? undefined : declarations[0];
  if (decl === undefined) {
    return undefined;
  }
  if (
    ts.isTypeAliasDeclaration(decl) === false &&
    ts.isInterfaceDeclaration(decl) === false &&
    ts.isClassDeclaration(decl) === false
  ) {
    return undefined;
  }
  const typeParameters = decl.typeParameters;
  if (typeParameters === undefined || typeParameters.length === 0) {
    return undefined;
  }
  const params = typeParameters.map((param) => {
    let constraint;
    let constraintNode;
    if (param.constraint !== undefined) {
      constraint = checker.getTypeFromTypeNode(param.constraint);
      constraintNode = param.constraint;
    } else {
      constraint = undefined;
      constraintNode = undefined;
    }
    return {
      name: param.name.getText(),
      constraint,
      constraintNode,
      symbol: checker.getSymbolAtLocation(param.name),
    };
  });
  const declaredArgs = type === undefined ? undefined : checker.getTypeArguments(type);
  const argTypes = params.map((param, index) => {
    if (declaredArgs === undefined) {
      return undefined;
    }
    return declaredArgs[index];
  });
  return {
    targetName: resolved.name,
    symbol: resolved,
    params,
    argTypes,
  };
}
