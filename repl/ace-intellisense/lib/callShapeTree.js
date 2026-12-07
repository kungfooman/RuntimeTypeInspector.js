/**
 * @typedef {object} CallShapeRow
 * @property {string} label - The row text the sidebar shows.
 * @property {string} kind - One of typeparam, argument or return.
 * @property {import('typescript').Symbol|undefined} symbol - The named handle, if any.
 * @property {import('typescript').Type|undefined} type - The type the row digs into.
 * @property {boolean|undefined} matches - The per-argument check verdict, if any.
 */
/**
 * Breaks a call into clickable dig rows, because the hovered function type
 * has no properties and would otherwise be a dead end. Type parameters bind
 * where a parameter's declared type is the parameter itself, so `line(1, 1,
 * -0.5)` offers `A = 1`, while indirect positions like `T & {id: number}`
 * simply offer no binding instead of a wrong one. Every argument gets its
 * own check row against the instantiated parameter type, and the return row
 * carries the instantiated return type deeper into the type tree.
 * @param {import('typescript').TypeChecker} ts - The TypeScript compiler API.
 * @param {import('typescript').TypeChecker} typeChecker - The program checker.
 * @param {import('typescript').CallExpression} callNode - The clicked call.
 * @returns {Array<CallShapeRow>} Type argument, per-argument and return rows.
 * @example
 * callShapeTree(ts, checker, callNode); // returns typeparam, argument and return rows
 */
import {expandedTypeString} from './expandedTypeString.js';
export function callShapeTree(ts, typeChecker, callNode) {
  const signature = typeChecker.getResolvedSignature(callNode);
  if (signature === undefined) {
    return [];
  }
  const declaration = signature.getDeclaration();
  let declaredSignature;
  if (declaration === undefined) {
    declaredSignature = undefined;
  } else {
    declaredSignature = typeChecker.getSignatureFromDeclaration(declaration);
  }
  const declaredParams = declaredSignature === undefined ? [] : declaredSignature.getParameters();
  const instantiatedParams = signature.getParameters();
  const rows = [];
  declaredParams.forEach((declaredParam, index) => {
    const declared = typeChecker.getTypeOfSymbol(declaredParam);
    if (declared.isTypeParameter() === false || declared.symbol === undefined) {
      return;
    }
    const instantiatedParam = instantiatedParams[index];
    if (instantiatedParam === undefined) {
      return;
    }
    const inferred = typeChecker.getTypeOfSymbolAtLocation(instantiatedParam, callNode);
    const inferredText = expandedTypeString(ts, inferred, typeChecker, true, 0);
    rows.push({
      label: declared.symbol.name + ' = ' + inferredText,
      kind: 'typeparam',
      symbol: declared.symbol,
      type: inferred,
      matches: undefined,
    });
  });
  callNode.arguments.forEach((argument, index) => {
    const argumentType = typeChecker.getTypeAtLocation(argument);
    const instantiated = instantiatedParams[index];
    if (instantiated === undefined) {
      rows.push({
        label: 'extra argument: ' + expandedTypeString(ts, argumentType, typeChecker, true, 0),
        kind: 'argument',
        symbol: undefined,
        type: argumentType,
        matches: undefined,
      });
      return;
    }
    const instantiatedType = typeChecker.getTypeOfSymbolAtLocation(instantiated, callNode);
    const declaredParam = declaredParams[index];
    let expects = instantiatedType;
    if (declaredParam !== undefined) {
      expects = typeChecker.getTypeOfSymbol(declaredParam);
    }
    const argumentText = expandedTypeString(ts, argumentType, typeChecker, true, 0);
    const expectsText = expandedTypeString(ts, expects, typeChecker, true, 0);
    rows.push({
      label: instantiated.name + ': ' + argumentText + ' (expects ' + expectsText + ')',
      kind: 'argument',
      symbol: instantiated,
      type: argumentType,
      matches: typeChecker.isTypeAssignableTo(argumentType, instantiatedType),
    });
  });
  const returnType = typeChecker.getReturnTypeOfSignature(signature);
  rows.push({
    label: 'return: ' + expandedTypeString(ts, returnType, typeChecker, true, 0),
    kind: 'return',
    symbol: undefined,
    type: returnType,
    matches: undefined,
  });
  return rows;
}
