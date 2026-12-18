/**
 * @typedef {object} CallShapeRow
 * @property {string} label - The row text the sidebar shows.
 * @property {string} kind - One of typeparam, argument, return or overload.
 * @property {import('typescript').Symbol|undefined} symbol - The named handle, if any.
 * @property {import('typescript').Type|undefined} type - The type the row digs into.
 * @property {boolean|undefined} matches - The per-argument check verdict, if any.
 * @property {Array<CallShapeRow>|undefined} rows - Precomputed child rows, if any.
 * @property {string|undefined} header - Precomputed header, if any.
 * @property {Array<import('./boxTokens.js').BoxToken>|undefined} boxes - Clickable header boxes, if any.
 */
/**
 * Breaks a call into clickable dig rows, because the hovered function type
 * has no properties and would otherwise be a dead end. Type arguments come
 * from the checker's own inference record, so indirect positions like `T`
 * inside `T & {id: number}` bind too; compilers older than that record fall
 * back to matching direct `a: A` parameters instead, never to a wrong row.
 * Each binding names its declared constraint, so a value that fell back to
 * the constraint reads `B = number (extends number)` instead of hiding why.
 * Every argument gets its own check row against the instantiated parameter
 * type, and the return row carries the instantiated return type deeper into
 * the type tree.
 * @param {import('typescript').TypeChecker} ts - The TypeScript compiler API.
 * @param {import('typescript').TypeChecker} typeChecker - The program checker.
 * @param {import('typescript').CallExpression} callNode - The clicked call.
 * @param {import('typescript').Signature|undefined} selectedSignature - The overload to break down, resolving the call when omitted.
 * @returns {Array<CallShapeRow>} Type argument, per-argument and return rows.
 * @example
 * callShapeTree(ts, checker, callNode); // returns typeparam, argument and return rows
 */
import {effectiveConstraintNode} from './effectiveConstraintNode.js';
import {expandedTypeString} from './expandedTypeString.js';
export function callShapeTree(ts, typeChecker, callNode, selectedSignature) {
  let signature = selectedSignature;
  if (signature === undefined) {
    signature = typeChecker.getResolvedSignature(callNode);
  }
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
  const inferArgs = typeChecker.getTypeArgumentsForResolvedSignature;
  /** @type {readonly import('typescript').Type[]|undefined} */
  let inferred;
  if (typeof inferArgs === 'function') {
    inferred = inferArgs.call(typeChecker, signature);
  } else {
    inferred = undefined;
  }
  /** @type {Array<import('typescript').TypeParameterDeclaration>} */
  const typeParamNodes = [];
  // JSDoc functions declare their templates in tags, which only the
  // effective lookup sees.
  if (declaration !== undefined) {
    typeParamNodes.push(...ts.getEffectiveTypeParameterDeclarations(declaration));
  }
  /** @type {Object<string, string>} */
  const constraintTexts = {};
  typeParamNodes.forEach((typeParam) => {
    const constraintNode = effectiveConstraintNode(ts, typeParam);
    if (constraintNode === undefined) {
      return;
    }
    const constraintType = typeChecker.getTypeFromTypeNode(constraintNode);
    const constraintString = expandedTypeString(ts, constraintType, typeChecker, true, 0);
    constraintTexts[typeParam.name.getText()] = ' (extends ' + constraintString + ')';
  });
  if (inferred !== undefined && inferred.length === typeParamNodes.length) {
    typeParamNodes.forEach((typeParam, index) => {
      const symbol = typeChecker.getSymbolAtLocation(typeParam.name);
      if (symbol === undefined) {
        return;
      }
      const inferredText = expandedTypeString(ts, inferred[index], typeChecker, true, 0);
      const suffix = constraintTexts[symbol.name] === undefined ? '' : constraintTexts[symbol.name];
      rows.push({
        label: symbol.name + ' = ' + inferredText + suffix,
        kind: 'typeparam',
        symbol,
        type: inferred[index],
        matches: undefined,
      });
    });
  } else {
    declaredParams.forEach((declaredParam, index) => {
      const declared = typeChecker.getTypeOfSymbol(declaredParam);
      if (declared.isTypeParameter() === false || declared.symbol === undefined) {
        return;
      }
      const instantiatedParam = instantiatedParams[index];
      if (instantiatedParam === undefined) {
        return;
      }
      const fallback = typeChecker.getTypeOfSymbolAtLocation(instantiatedParam, callNode);
      const fallbackText = expandedTypeString(ts, fallback, typeChecker, true, 0);
      const stored = constraintTexts[declared.symbol.name];
      const suffix = stored === undefined ? '' : stored;
      rows.push({
        label: declared.symbol.name + ' = ' + fallbackText + suffix,
        kind: 'typeparam',
        symbol: declared.symbol,
        type: fallback,
        matches: undefined,
      });
    });
  }
  callNode.arguments.forEach((argument, index) => {
    const argumentType = typeChecker.getTypeAtLocation(argument);
    const instantiated = instantiatedParams[index];
    if (instantiated === undefined) {
      const extraText = expandedTypeString(ts, argumentType, typeChecker, true, 0);
      rows.push({
        label: 'extra argument: ' + extraText,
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
  const returnText = expandedTypeString(ts, returnType, typeChecker, true, 0);
  rows.push({
    label: 'return: ' + returnText,
    kind: 'return',
    symbol: undefined,
    type: returnType,
    matches: undefined,
  });
  return rows;
}
