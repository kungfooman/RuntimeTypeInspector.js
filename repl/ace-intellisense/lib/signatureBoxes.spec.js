import {signatureBoxes} from './signatureBoxes.js';
import {specProgram} from '../spec-program.js';
/** @import {BoxToken} from './boxTokens.js'; */
function everySignature() {
  const src = `declare function take(cb: () => number): void;\ntake(() => 2);`;
  const {ts, checker, sourceFile} = specProgram(src);
  if (sourceFile === undefined) {
    return {ts, checker, signature: undefined};
  }
  const call = sourceFile.statements.map((statement) => {
    if (ts.isExpressionStatement(statement)) {
      return statement.expression;
    }
    return undefined;
  }).find((node) => node !== undefined && ts.isCallExpression(node));
  const expression = call === undefined || ts.isCallExpression(call) === false ? undefined : call;
  const signature = expression === undefined ? undefined : checker.getResolvedSignature(expression);
  return {ts, checker, signature};
}
/** @param {Array<BoxToken>} tokens @param {string} text @returns {BoxToken|undefined} */
function findBox(tokens, text) {
  for (const token of tokens) {
    if (token.text === text) {
      return token;
    }
    if (token.parts !== undefined) {
      const nested = findBox(token.parts, text);
      if (nested !== undefined) {
        return nested;
      }
    }
  }
  return undefined;
}
// We want: a declared signature to box its declaration, because the call
// header shows the flattened string while the boxes keep every part clickable.
function testDeclaredSignatureBoxesDeclaration() {
  const {ts, checker, signature} = everySignature();
  if (signature === undefined) {
    return false;
  }
  const boxes = signatureBoxes(ts, checker, signature);
  return boxes !== undefined && boxes.length > 0;
}
// We want: the function-typed parameter box to carry its type and parts,
// because clicking `() => number` must dig the signature instead of dying.
function testFunctionParameterBoxCarriesTypeAndParts() {
  const {ts, checker, signature} = everySignature();
  if (signature === undefined) {
    return false;
  }
  const boxes = signatureBoxes(ts, checker, signature);
  if (boxes === undefined) {
    return false;
  }
  const param = findBox(boxes, '() => number');
  return param !== undefined && param.type !== undefined && param.parts !== undefined;
}
// We want: the return type box to carry its type, because the header must
// link `void` the same way the declaration preview does.
function testReturnTypeBoxCarriesType() {
  const {ts, checker, signature} = everySignature();
  if (signature === undefined) {
    return false;
  }
  const boxes = signatureBoxes(ts, checker, signature);
  if (boxes === undefined) {
    return false;
  }
  const returned = findBox(boxes, 'void');
  return returned !== undefined && returned.type !== undefined;
}
export const tests = [
  testDeclaredSignatureBoxesDeclaration,
  testFunctionParameterBoxCarriesTypeAndParts,
  testReturnTypeBoxCarriesType,
];
