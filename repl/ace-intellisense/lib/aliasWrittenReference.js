/**
 * Finds the written reference behind an alias name: digging a declaration
 * name like `PartialTodo` resolves the alias away, so the evaluated type
 * names `Partial` and the sidebar loses the written `Partial<Todo>`, while
 * the alias symbol still points at the declaration spelling both. JSDoc
 * typedefs wrap the same reference inside the type expression, so both
 * spellings read through one helper.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').Symbol|undefined} symbol - The symbol under the cursor.
 * @returns {import('typescript').TypeReferenceNode|undefined} The right hand reference, if any.
 * @example
 * aliasWrittenReference(ts, partialTodo)?.typeName.getText(); // 'Partial'
 * @example
 * aliasWrittenReference(ts, todoKeys); // undefined, keyof is not a reference
 */
import {typedefWrittenType} from './typedefWrittenType.js';
export function aliasWrittenReference(ts, symbol) {
  if (symbol === undefined) {
    return undefined;
  }
  const [first] = symbol.getDeclarations() ?? [];
  const written = typedefWrittenType(ts, first);
  if (written !== undefined && ts.isTypeReferenceNode(written)) {
    return written;
  }
  return undefined;
}
