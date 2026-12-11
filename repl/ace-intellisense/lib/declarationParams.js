/**
 * @import {GenericTargetParam} from './genericTargetInfo.js'
 */
/**
 * Reads one info entry per declared type parameter, because concrete
 * instantiations, abstract holders and written references all spell the
 * same names, constraints and handles from the same declaration list.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').TypeChecker} checker - The program checker.
 * @param {import('typescript').NodeArray<import('typescript').TypeParameterDeclaration>} typeParameters - The declared parameter list.
 * @returns {Array<GenericTargetParam>} One entry per type parameter.
 * @example
 * declarationParams(ts, checker, cappedParams); // returns Item with string and Value bare
 */
export function declarationParams(ts, checker, typeParameters) {
  return typeParameters.map((param) => {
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
}
