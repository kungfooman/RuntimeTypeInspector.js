import {isTypeOnlyStatement} from './isTypeOnlyStatement.js';
/**
 * Removes the statements and class members that have neither a runtime
 * meaning nor a JSDoc spelling, so no stray `export` or orphaned comment
 * stays behind. Types stay: they become `@typedef` comments.
 * @param {Record<string, any>[]} body - Statements of a block or members of a class.
 * @returns {Record<string, any>[]} What is left to print.
 * @example
 * const {body} = parse('declare let a: 1; let b;').program;
 * dropAmbient(body).length; // 1
 */
function dropAmbient(body) {
  return body.filter((node) => {
    if (node.type === 'TSIndexSignature' || node.type === 'TSDeclareMethod') {
      return false;
    }
    if (node.type === 'ClassProperty') {
      return !node.declare && !node.abstract;
    }
    const inner = node.declaration ?? node;
    if (inner.type === 'TSInterfaceDeclaration' || inner.type === 'TSTypeAliasDeclaration') {
      return true;
    }
    if (inner.type === 'TSModuleDeclaration' && !inner.declare) {
      return true;
    }
    return !isTypeOnlyStatement(node);
  });
}
export {dropAmbient};
