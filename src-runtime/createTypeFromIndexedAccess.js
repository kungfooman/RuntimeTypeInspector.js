/** @import {IndexedAccess} from './validateIndexedAccess.js' */
import {indexRecordValue } from './indexRecordValue.js';
import {getTypeKeys      } from './getTypeKeys.js';
import {resolveObjectSide} from './resolveObjectSide.js';
import {resolveSequence, sequenceElement} from './sequenceElement.js';
import {stripKey} from './stripKey.js';
/**
 * @param {IndexedAccess} expect - The supposed type information of said value.
 * @param {console["warn"]} warn - Function to warn with.
 * @returns {import('./validateType.js').TypeObject|undefined} - New type that can be used for validation.
 * @example
 * // input: {type: 'indexedAccess', object: {type: 'object', properties: {a: 'K'}}, index: '"a"'}
 * createTypeFromIndexedAccess(expandType('Obj["a"]'), console.warn);
 * // 'K'
 */
function createTypeFromIndexedAccess(expect, warn) {
  const {object, index} = expect;
  const isNested = object?.type === 'indexedAccess';
  const outer = isNested ? createTypeFromIndexedAccess(object, warn) : object;
  if (outer === 'any' || outer?.atomType === 'any') {
    return 'any';
  }
  const sequence = resolveSequence(outer, warn);
  const resolvedObject = sequence ?? resolveObjectSide(object, warn);
  if (!sequence && !resolvedObject?.properties) {
    // Records carry no property map, but a string-literal index names the
    // value type exactly (`Record<string, number>["a"]` is `number`), so it
    // resolves instead of failing closed. Anything else keeps the failure
    // below, exactly as before.
    const fromRecord = indexRecordValue(object, index);
    if (fromRecord !== undefined) {
      return fromRecord;
    }
    warn('validateIndexedAccess: unresolvable indexed access', {expect});
    return;
  }
  const isAnyIndex = index === 'number';
  const isPosition = typeof index === 'number';
  const position = isAnyIndex ? {
    atomType: index,
  } : index;
  const indexKeys = isAnyIndex || isPosition ? [position] : getTypeKeys(index, warn);
  //console.log("createTypeFromIndexedAccess", {resolvedObject, object, index, indexKeys});
  if (!indexKeys) {
    warn('createTypeFromIndexedAccess: missing indexKeys');
    return;
  }
  /** @type {import('./validateType.js').Type[]} */
  const members = [];
  for (const indexKey of indexKeys) {
    const prop = sequence ?
      sequenceElement(sequence, stripKey(indexKey)) :
      resolvedObject.properties[stripKey(indexKey)];
    if (prop === undefined) {
      continue;
    }
    // NB: quoted literals stay quoted, they are types: '"x"' validates
    // the value 'x', while bare 'x' would warn unchecked and always fail.
    members.push(prop);
  }
  if (!members.length) {
    warn('validateIndexedAccess: unresolvable indexed access', {expect});
    return;
  }
  if (members.length === 1) {
    // Single property: return it directly so source flags (`optional`,
    // `readonly`) survive instead of hiding behind a required wrapper.
    return members[0];
  }
  return {
    type: 'union',
    members,
    optional: false,
  };
}
export {createTypeFromIndexedAccess};
