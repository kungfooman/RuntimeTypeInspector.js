import {declaresBinding} from './declaresBinding.js';
/**
 * Finds a declaration of `name` directly in `scope` (no recursion: the
 * caller walks outward level by level, so inner shadowing wins).
 * Covers `function`/`class` declarations, `const/let/var` declarators,
 * and all three import-binding spellings at program top.
 * @param {object} scope - Babel block/program/function node.
 * @param {string} name - Binding name.
 * @returns {string|undefined} The name when declared, else undefined.
 * @example
 * declarationInScope({type: 'Program', body: []}, 'Vec'); // undefined
 */
function declarationInScope(scope, name) {
  const body = Array.isArray(scope.body) ? scope.body : scope.body?.body;
  if (!Array.isArray(body)) {
    return undefined;
  }
  for (const stmt of body) {
    if (!stmt || typeof stmt.type !== 'string') {
      continue;
    }
    const declared = stmt.id?.name === name;
    const isDeclarator = stmt.type === 'FunctionDeclaration' || stmt.type === 'ClassDeclaration';
    if (isDeclarator && declared) {
      return name;
    }
    if (stmt.type === 'VariableDeclaration') {
      for (const decl of stmt.declarations || []) {
        if (declaresBinding(decl.id, name)) {
          return name;
        }
      }
    }
    if (stmt.type === 'ImportDeclaration') {
      for (const spec of stmt.specifiers || []) {
        if (spec?.local?.name === name) {
          return name;
        }
      }
    }
  }
  return undefined;
}
export {declarationInScope};
