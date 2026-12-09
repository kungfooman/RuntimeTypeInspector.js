/**
 * Breaks an overloaded call into one row per candidate signature, because
 * the resolved signature silently picks one overload and the dig must show
 * every candidate the checker tried. Each row carries its own call rows and
 * header, so clicking it continues the dig inside that overload.
 * @param {import('typescript').TypeChecker} ts - The TypeScript compiler API.
 * @param {import('typescript').TypeChecker} typeChecker - The program checker.
 * @param {import('typescript').CallExpression} callNode - The clicked call.
 * @param {Array<import('typescript').Signature>} candidates - The tried signatures.
 * @returns {Array<import('./callShapeTree.js').CallShapeRow>} One row per overload.
 * @example
 * callOverloadRows(ts, checker, callNode, candidates); // returns one row per overload
 */
import {callShapeTree} from './callShapeTree.js';
import {signatureBoxes} from './signatureBoxes.js';
export function callOverloadRows(ts, typeChecker, callNode, candidates) {
  return candidates.map((candidate) => {
    const label = typeChecker.signatureToString(candidate, callNode);
    const rows = callShapeTree(ts, typeChecker, callNode, candidate);
    const boxes = signatureBoxes(ts, typeChecker, candidate);
    return {
      label,
      kind: 'overload',
      symbol: undefined,
      type: typeChecker.getReturnTypeOfSignature(candidate),
      rows,
      header: label,
      boxes,
      matches: undefined,
    };
  });
}
