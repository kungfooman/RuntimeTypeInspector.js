/**
 * @import {GenericTargetParam} from './genericTargetInfo.js'
 */
import {effectiveConstraintNode} from './effectiveConstraintNode.js';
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
    // A JSDoc constraint lives on the template tag, not on the parameter
    // node, so TypeScript's effective lookup reads both spellings.
    const constraintNode = effectiveConstraintNode(ts, param);
    let constraint;
    if (constraintNode !== undefined) {
      constraint = checker.getTypeFromTypeNode(constraintNode);
    }
    return {
      name: param.name.getText(),
      constraint,
      constraintNode,
      symbol: checker.getSymbolAtLocation(param.name),
    };
  });
}
