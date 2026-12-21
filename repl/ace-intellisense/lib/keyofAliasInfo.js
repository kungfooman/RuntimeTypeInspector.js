/**
 * @import {AliasMemberInfo} from './aliasMemberInfo.js'
 */
/**
 * Recovers the written keyof alias behind a resolved key union, because
 * resolving `TodoKeys` drops the alias link entirely: the union reports
 * no symbol to name it, so the reference name and the hovered name are
 * the only handles left. The header keeps the written operator while
 * each resolved key gets its row, so the general rule and its evaluation
 * stay on one screen. JSDoc typedefs wrap the same operator inside the
 * type expression, so both spellings read through one helper. Aliases with
 * parameters and non-keyof declarations stay undefined for their own paths.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').TypeChecker} checker - The program checker.
 * @param {import('typescript').Symbol|undefined} symbol - The named handle, if any.
 * @returns {AliasMemberInfo|undefined} The alias members, if the name declares a bare keyof.
 * @example
 * keyofAliasInfo(ts, checker, keysSymbol); // returns TodoKeys with title and completed rows
 */
import {typedefTypeParameters} from './typedefTypeParameters.js';
import {typedefWrittenType} from './typedefWrittenType.js';
export function keyofAliasInfo(ts, checker, symbol) {
  if (symbol === undefined) {
    return undefined;
  }
  const declarations = symbol.getDeclarations();
  const decl = declarations === undefined || declarations.length === 0 ? undefined : declarations[0];
  const params = typedefTypeParameters(ts, decl);
  if (params === undefined || params.length > 0) {
    return undefined;
  }
  const written = typedefWrittenType(ts, decl);
  if (written === undefined) {
    return undefined;
  }
  let aliased = written;
  while (ts.isParenthesizedTypeNode(aliased)) {
    aliased = aliased.type;
  }
  if (ts.isTypeOperatorNode(aliased) === false || aliased.operator !== ts.SyntaxKind.KeyOfKeyword) {
    return undefined;
  }
  const keys = checker.getTypeFromTypeNode(aliased);
  const listed = keys.isUnion() ? keys.types : [keys];
  const members = listed.map((member) => {
    return {text: checker.typeToString(member), type: member, node: aliased.type};
  });
  return {symbol, node: aliased, members};
}
