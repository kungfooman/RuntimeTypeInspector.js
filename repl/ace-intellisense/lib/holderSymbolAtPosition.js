/**
 * Resolves the generic holder named at the cursor, because some alias
 * targets never link back to their holder: a variadic spread of a generic
 * reference leaves the hovered type with neither alias nor symbol, so the
 * type-only lookup gives up and the alias would offer no input. JSDoc
 * typedefs hide their parameters on the sibling template tag, so the
 * parameters read through one helper while the name resolves through the
 * scanner token the comment trivia still yields.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').SourceFile} sourceFile - The file under the cursor.
 * @param {number} position - The cursor offset.
 * @param {import('typescript').TypeChecker} checker - The program checker.
 * @returns {import('typescript').Symbol|undefined} The holder symbol, if the cursor names a generic holder.
 * @example
 * holderSymbolAtPosition(ts, sourceFile, tripleNameAt, checker); // returns the Triple alias symbol
 */
import {deepestNodeAtPosition} from './deepestNodeAtPosition.js';
import {typedefTypeParameters} from './typedefTypeParameters.js';
export function holderSymbolAtPosition(ts, sourceFile, position, checker) {
  const candidates = [deepestNodeAtPosition(ts, sourceFile, position)];
  if (position > 0) {
    candidates.push(deepestNodeAtPosition(ts, sourceFile, position - 1));
  }
  for (const candidate of candidates) {
    let node = candidate;
    while (node !== undefined && ts.isIdentifier(node) === false) {
      node = node.parent;
      if (node === sourceFile) {
        break;
      }
    }
    if (node === undefined || ts.isIdentifier(node) === false) {
      continue;
    }
    const symbol = checker.getSymbolAtLocation(node);
    if (symbol === undefined) {
      continue;
    }
    const declarations = symbol.getDeclarations() ?? [];
    for (const decl of declarations) {
      if (decl.name === undefined || decl.name !== node) {
        continue;
      }
      let parameters = typedefTypeParameters(ts, decl);
      if (parameters === undefined && 'typeParameters' in decl) {
        parameters = decl.typeParameters ?? [];
      }
      if ((parameters ?? []).length > 0) {
        return symbol;
      }
    }
  }
  return undefined;
}
