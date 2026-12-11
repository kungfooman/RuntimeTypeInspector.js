/**
 * Fills unwritten generic inputs from the evaluated argument types, because
 * digging `todo: TodoPreview` writes no arguments while the alias binds
 * `Todo` and `"title" | "completed"` behind it: the inputs must show what
 * the rows already know instead of erroring the live specialization until
 * the user retypes it. Written arguments always win, so `Box<string>` never
 * changes.
 * @param {import('typescript').TypeChecker} ts - The TypeScript compiler API.
 * @param {import('typescript').TypeChecker} typeChecker - The program checker.
 * @param {Array<string>} written - The argument texts written at the reference.
 * @param {readonly import('typescript').Type[]} argTypes - The evaluated inputs, positionally.
 * @returns {Array<string>} Written texts with the missing tail filled in.
 * @example
 * filledGenericArgs(ts, checker, [], argTypes); // returns ['Todo', '"completed" | "title"']
 */
import {expandedTypeString} from './expandedTypeString.js';
export function filledGenericArgs(ts, typeChecker, written, argTypes) {
  const filled = written.slice();
  while (filled.length < argTypes.length) {
    const missing = argTypes[filled.length];
    if (missing === undefined) {
      filled.push('');
    } else {
      filled.push(expandedTypeString(ts, missing, typeChecker, true, 0));
    }
  }
  return filled;
}
