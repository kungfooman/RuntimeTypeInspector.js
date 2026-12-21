/**
 * @typedef {object} HeaderToken
 * @property {string} text - The rendered text.
 * @property {number} [param] - The parameter index when bound to a tracked input.
 * @property {import('typescript').Type} [type] - The dig target, if clickable.
 * @property {import('typescript').Symbol} [symbol] - The named handle, if any.
 * @property {string} [link] - Property or type when clickable.
 * @property {Array<HeaderToken>|undefined} [parts] - The nested part tokens,
 * when the whole token is a clickable box around clickable parts.
 */
/**
 * Splits a hovered type into clickable header tokens, because the single
 * line header `{ title: string; completed: boolean; }` should dig where it
 * points instead of wasting vertical space on rows that repeat it. Property
 * names link to the property itself and type names to their shapes, while
 * punctuation stays plain text. Only a real object breaks into properties,
 * while every function nests its parameter and return parts inside one
 * clickable whole box, because a single flat token for the viewed function
 * points at the screen itself and the guard renders it dead, while the
 * whole box digs the function and every part token leads somewhere deeper.
 * The whole box keeps only the alias handle, so digging it shows the alias
 * declaration or none at all instead of re-showing the member it came from.
 * The viewed root breaks down even when named, because the crumb keeps the
 * name the same way it keeps `Todo` for the expanded interface, and one
 * line of parts never floods the way nested objects would. The ancestor
 * bound still stops the recursion a self-referential alias would otherwise
 * open, and the outermost named type breaks too when asked: digging `Todo` must
 * link every member instead of showing one dead string, while nested named
 * types always stay single tokens so recursive types stay finite. The
 * outermost expansion takes one line per member, because a wide interface
 * needs vertical space more than it needs a single line, while every nested
 * shape stays inline so the header never floods.
 * primitives keep one linked token even though apparent members like the
 * String methods exist.
 * @param {import('typescript').TypeChecker} ts - The TypeScript compiler API.
 * @param {import('typescript').TypeChecker} typeChecker - The program checker.
 * @param {import('typescript').Type} type - The hovered type.
 * @param {boolean} [isRoot] - True to expand the outermost named type, one line per member.
 * @param {Array<import('typescript').Type>} [seen] - The ancestor types, so an
 * alias that names itself falls back to one token instead of recursing forever.
 * @returns {Array<HeaderToken>} One token per text part.
 * @example
 * headerTokens(ts, checker, objectType); // returns linked tokens spelling the shape
 */
import {expandedTypeString} from './expandedTypeString.js';
import {isReadonlyArrayType} from './isReadonlyArrayType.js';
import {objectTokens} from './objectTokens.js';
import {postfixTypeTokens} from './postfixTypeTokens.js';
import {signatureTokens} from './signatureTokens.js';
import {tupleTokens} from './tupleTokens.js';
import {unionTokens} from './unionTokens.js';
export function headerTokens(ts, typeChecker, type, isRoot, seen) {
  const ancestry = seen === undefined ? [] : seen;
  if (ancestry.indexOf(type) !== -1) {
    const text = expandedTypeString(ts, type, typeChecker, true, 0);
    return [{text, link: 'type', type, symbol: type.aliasSymbol}];
  }
  const next = ancestry.concat([type]);
  // An enum is a union of its members to the checker, but a named type to
  // the reader, so it stays one linked token the way interfaces do.
  const enumType = type.symbol !== undefined && (type.symbol.flags & ts.SymbolFlags.Enum) !== 0;
  if (type.isUnion() && enumType) {
    return [{text: typeChecker.typeToString(type), link: 'type', type, symbol: type.symbol}];
  }
  if (type.isUnion() || type.isIntersection()) {
    return unionTokens(ts, typeChecker, type.types, type.isUnion(), type, next);
  }
  // A reference to a tuple alias carries Reference on itself with the
  // Tuple flag on its target, so without unwrapping the header falls
  // through to dumping every array member as plain text.
  const {target} = type;
  const targetTuple = target !== undefined && ((target.objectFlags & ts.ObjectFlags.Tuple) !== 0);
  const isTuple = (((type.objectFlags & ts.ObjectFlags.Tuple) !== 0) || targetTuple);
  if (isTuple) {
    return tupleTokens(ts, typeChecker, type, next);
  }
  const readonlyArray = isReadonlyArrayType(ts, typeChecker, type);
  if (readonlyArray || typeChecker.isArrayType(type)) {
    const element = type.typeArguments[0];
    /** @type {Array<HeaderToken>} */
    const tokens = [];
    if (readonlyArray) {
      tokens.push({text: 'readonly '});
    }
    tokens.push(...postfixTypeTokens(ts, typeChecker, element, '[]', next));
    return tokens;
  }
  const properties = type.getProperties();
  const callSignatures = type.getCallSignatures();
  const constructSignatures = type.getConstructSignatures();
  const isCallable = callSignatures.length + constructSignatures.length > 0;
  const isObject = (type.flags & ts.TypeFlags.Object) !== 0;
  const symbol = type.aliasSymbol === undefined ? type.symbol : undefined;
  const hasName = symbol !== undefined && symbol.name !== '__type';
  if (isCallable && properties.length === 0) {
    // A lone signature reads as an arrow, several (overloads, or call and
    // construct together) as colon members inside braces, as TypeScript
    // prints them.
    const lone = callSignatures.length + constructSignatures.length === 1;
    const signatures = callSignatures.map((signature) => {
      return {signature, construct: false};
    }).concat(constructSignatures.map((signature) => {
      return {signature, construct: true};
    }));
    /** @type {Array<HeaderToken>} */
    const parts = [];
    if (!lone) {
      parts.push({text: '{ '});
    }
    signatures.forEach(({signature, construct}, index) => {
      if (index > 0) {
        parts.push({text: '; '});
      }
      parts.push(...signatureTokens(ts, typeChecker, signature, {construct, arrow: lone}, next));
    });
    if (!lone) {
      parts.push({text: '; }'});
    }
    const text = parts.map((part) => part.text).join('');
    return [{text, type, symbol: type.aliasSymbol, parts}];
  }
  if (hasName && (isRoot !== true || properties.length === 0 || isCallable)) {
    const text = expandedTypeString(ts, type, typeChecker, false, 0);
    return [{text, link: 'type', type, symbol: type.symbol}];
  }
  if (properties.length === 0 || isCallable || isObject === false) {
    const text = expandedTypeString(ts, type, typeChecker, false, 0);
    return [{text, link: 'type', type, symbol: type.aliasSymbol}];
  }
  return objectTokens(ts, typeChecker, type, isRoot === true, next);
}
