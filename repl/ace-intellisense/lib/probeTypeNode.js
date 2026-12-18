/**
 * Finds the type expression of the probe alias in either spelling, because
 * a TypeScript probe is a `type` statement while a JavaScript probe is a
 * JSDoc typedef trailing the file, which the parser hangs on the end of file
 * token instead of any statement.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').SourceFile} sourceFile - The probed file.
 * @param {string} probeName - The alias name the probe declares.
 * @returns {import('typescript').TypeNode|undefined} The probed type expression, if it parsed.
 * @example
 * // input: 'const keep = 1;\ntype __DigProbe__ = [1, 2];\n'
 * probeTypeNode(ts, sourceFile, '__DigProbe__').getText(); // returns '[1, 2]'
 * @example
 * // input: 'const keep = 1;\n/** @typedef {[1, 2]} __DigProbe__ *\/\n'
 * probeTypeNode(ts, sourceFile, '__DigProbe__').getText(); // returns '[1, 2]'
 */
export function probeTypeNode(ts, sourceFile, probeName) {
  const alias = sourceFile.statements.find((statement) => {
    return ts.isTypeAliasDeclaration(statement) && statement.name.text === probeName;
  });
  if (alias !== undefined && ts.isTypeAliasDeclaration(alias)) {
    return alias.type;
  }
  const comments = ts.getJSDocCommentsAndTags(sourceFile.endOfFileToken);
  for (const comment of comments) {
    const tags = ts.isJSDoc(comment) ? comment.tags : undefined;
    for (const tag of tags ?? []) {
      const named = ts.isJSDocTypedefTag(tag) && tag.name !== undefined;
      if (named && tag.name.getText() === probeName && tag.typeExpression !== undefined) {
        if (ts.isJSDocTypeExpression(tag.typeExpression)) {
          return tag.typeExpression.type;
        }
      }
    }
  }
  return undefined;
}
