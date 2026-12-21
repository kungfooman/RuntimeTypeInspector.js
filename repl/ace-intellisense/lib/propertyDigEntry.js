/**
 * @import {HeaderToken} from './headerTokens.js'
 * @import {TypeShapeRow} from './typeShapeTree.js'
 */
/**
 * @typedef {object} PropertyDigEntry
 * @property {string} label - The crumb text the sidebar shows.
 * @property {Array<HeaderToken>} tokens - The property view header, name plus clickable type.
 * @property {import('typescript').Symbol|undefined} symbol - The property handle.
 * @property {import('typescript').Type} type - The property value type.
 * @property {Array<TypeShapeRow>} rows - The single type row leading deeper.
 */
/**
 * Builds the dig entry a property click lands on, because clicking
 * `title: string` should show the property itself first instead of jumping
 * straight into the String methods: the header keeps the name beside a
 * clickable type, the preview shows the declaration, and one type row leads
 * deeper, so the method flood is a second click away instead of the first
 * screen.
 * @param {import('typescript').TypeChecker} ts - The TypeScript compiler API.
 * @param {import('typescript').TypeChecker} typeChecker - The program checker.
 * @param {TypeShapeRow} row - The property row that was clicked.
 * @returns {PropertyDigEntry|undefined} The property view entry, if the row has a type.
 * @example
 * propertyDigEntry(ts, checker, titleRow); // returns the title property entry
 */
import {expandedTypeString} from './expandedTypeString.js';
import {headerTokens} from './headerTokens.js';
export function propertyDigEntry(ts, typeChecker, row) {
  if (row.type === undefined) {
    return undefined;
  }
  const valueType = row.type;
  const typeText = expandedTypeString(ts, valueType, typeChecker, true, 0);
  const name = row.symbol === undefined ? row.label : row.symbol.name;
  /** @type {Array<HeaderToken>} */
  const tokens = [{text: name}, {text: ': '}];
  headerTokens(ts, typeChecker, valueType).forEach((token) => {
    tokens.push(token);
  });
  return {
    label: row.label,
    tokens,
    symbol: row.symbol,
    type: valueType,
    rows: [{label: typeText, kind: 'type', symbol: undefined, type: valueType}],
  };
}
