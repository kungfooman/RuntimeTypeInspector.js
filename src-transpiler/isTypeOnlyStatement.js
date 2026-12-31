/**
 * Whether a TypeScript statement leaves nothing behind at runtime: types,
 * ambient declarations, overload signatures, and namespaces that hold
 * nothing else.
 * @param {Record<string, any>} statement - Babel statement node, possibly an export.
 * @returns {boolean} True when the statement only exists for the type checker.
 * @example
 * const [statement] = parse('namespace A { export type B = 1; }').program.body;
 * isTypeOnlyStatement(statement); // true
 */
function isTypeOnlyStatement(statement) {
  const {type, declaration} = statement;
  if (type === 'ExportNamedDeclaration' || type === 'ExportDefaultDeclaration') {
    return Boolean(declaration) && isTypeOnlyStatement(declaration);
  }
  if (statement.declare) {
    return true;
  }
  if (type === 'TSModuleDeclaration') {
    // `namespace A.B {}` nests the inner declaration as the body.
    const {body} = statement;
    const inner = body.type === 'TSModuleBlock' ? body.body : [body];
    return inner.every(isTypeOnlyStatement);
  }
  return (
    type === 'TSInterfaceDeclaration' ||
    type === 'TSTypeAliasDeclaration' ||
    type === 'TSDeclareFunction'
  );
}
export {isTypeOnlyStatement};
