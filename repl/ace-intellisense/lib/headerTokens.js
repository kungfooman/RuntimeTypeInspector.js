/**
 * @typedef {object} HeaderToken
 * @property {string} text - The rendered text.
 * @property {import('typescript').Type} [type] - The dig target, if clickable.
 * @property {import('typescript').Symbol} [symbol] - The named handle, if any.
 * @property {string} [link] - Property or type when clickable.
 */
/**
 * Splits a hovered type into clickable header tokens, because the single
 * line header `{ title: string; completed: boolean; }` should dig where it
 * points instead of wasting vertical space on rows that repeat it. Property
 * names link to the property itself and type names to their shapes, while
 * punctuation stays plain text. Only a real object breaks into properties,
 * and the outermost named type breaks too when asked: digging `Todo` must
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
 * @returns {Array<HeaderToken>} One token per text part.
 * @example
 * headerTokens(ts, checker, objectType); // returns linked tokens spelling the shape
 */
import {expandedTypeString} from './expandedTypeString.js';
import {isReadonlyArrayType} from './isReadonlyArrayType.js';
export function headerTokens(ts, typeChecker, type, isRoot) {
  if (type.isUnion() || type.isIntersection()) {
    const members = type.types;
    const isBooleanLiteral = (member) => (member.flags & ts.TypeFlags.BooleanLiteral) !== 0;
    if (members.length === 2 && members.every(isBooleanLiteral)) {
      return [{text: 'boolean', link: 'type', type, symbol: type.aliasSymbol}];
    }
    const separator = type.isUnion() ? ' | ' : ' & ';
    /** @type {Array<HeaderToken>} */
    const tokens = [];
    members.forEach((member, index) => {
      if (index > 0) {
        tokens.push({text: separator});
      }
      headerTokens(ts, typeChecker, member).forEach((token) => {
        tokens.push(token);
      });
    });
    return tokens;
  }
  const isTuple = ((type.objectFlags & ts.ObjectFlags.Tuple) !== 0);
  if (isTuple) {
    const elements = typeChecker.getTypeArguments(type);
    /** @type {Array<HeaderToken>} */
    const tokens = [{text: '['}];
    elements.forEach((element, index) => {
      if (index > 0) {
        tokens.push({text: ', '});
      }
      headerTokens(ts, typeChecker, element).forEach((token) => {
        tokens.push(token);
      });
    });
    tokens.push({text: ']'});
    return tokens;
  }
  const readonlyArray = isReadonlyArrayType(ts, typeChecker, type);
  if (readonlyArray || typeChecker.isArrayType(type)) {
    const element = type.typeArguments[0];
    /** @type {Array<HeaderToken>} */
    const tokens = [];
    if (readonlyArray) {
      tokens.push({text: 'readonly '});
    }
    headerTokens(ts, typeChecker, element).forEach((token) => {
      tokens.push(token);
    });
    tokens.push({text: '[]'});
    return tokens;
  }
  const properties = type.getProperties();
  const isCallable = type.getCallSignatures().length > 0;
  const isObject = (type.flags & ts.TypeFlags.Object) !== 0;
  const symbol = type.aliasSymbol === undefined ? type.symbol : undefined;
  const hasName = symbol !== undefined && symbol.name !== '__type';
  if (hasName && (isRoot !== true || properties.length === 0 || isCallable)) {
    const text = expandedTypeString(ts, type, typeChecker, false, 0);
    return [{text, link: 'type', type, symbol: type.symbol}];
  }
  if (properties.length === 0 || isCallable || isObject === false) {
    const text = expandedTypeString(ts, type, typeChecker, false, 0);
    return [{text, link: 'type', type, symbol: type.aliasSymbol}];
  }
  /** @type {Array<HeaderToken>} */
  const tokens = [{text: isRoot === true ? '{' : '{ '}];
  properties.forEach((property) => {
    const propertyType = typeChecker.getTypeOfSymbol(property);
    if (isRoot === true) {
      tokens.push({text: '\n  '});
    }
    tokens.push({text: property.name, link: 'property', type: propertyType, symbol: property});
    tokens.push({text: ': '});
    headerTokens(ts, typeChecker, propertyType).forEach((token) => {
      tokens.push(token);
    });
    if (isRoot === true) {
      tokens.push({text: ';'});
    } else {
      tokens.push({text: '; '});
    }
  });
  if (isRoot === true) {
    tokens.push({text: '\n}'});
  } else {
    tokens.push({text: '}'});
  }
  return tokens;
}
