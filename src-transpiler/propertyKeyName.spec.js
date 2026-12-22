import {deepEqualType    } from '../src-runtime/deepEqualType.js';
import {expandType       } from './expandType.js';
import {expandTypeBabelTS} from './expandTypeBabelTS.js';
import {expandTypeDepFree} from './expandTypeDepFree.js';
import {propertyKeyName  } from './propertyKeyName.js';
import {runChecks        } from './runChecks.js';
// Quotes belong to the spelling of a key, never to the property name, and a
// lone inner quote is part of the name.
function testQuotesAreStripped() {
  const single = propertyKeyName("'a-b'");
  const double = propertyKeyName('"a-b"');
  const inner = propertyKeyName('"it\'s"');
  const escaped = propertyKeyName("'it\\'s'");
  return (
    single === 'a-b' &&
    double === 'a-b' &&
    inner === "it's" &&
    escaped === "it's"
  );
}
// JavaScript stores numeric keys under their canonical string, whichever
// parser delivers them as a number or as source text.
function testNumericKeysAreCanonical() {
  const number = propertyKeyName(0);
  const text = propertyKeyName('0x10');
  return number === '0' && text === '16';
}
// Identifiers pass through, and a key without a static name stays absent.
function testOtherKeys() {
  const identifier = propertyKeyName('$name1');
  const unknown = propertyKeyName(undefined);
  return identifier === '$name1' && unknown === undefined;
}
// All three type parsers must agree on the bare names, flags included.
function testParsersStoreBareNames() {
  const source = "{'a-b': number, \"c\"?: string, readonly 0: boolean}";
  const expected = {
    type: 'object',
    properties: {
      'a-b': 'number',
      c: {
        type: 'atom',
        atomType: 'string',
        optional: true,
      },
      0: {
        type: 'atom',
        atomType: 'boolean',
        readonly: true,
      },
    },
  };
  return [expandType, expandTypeBabelTS, expandTypeDepFree].every((expand) => {
    const actual = expand(source);
    return deepEqualType(actual, expected);
  });
}
// End to end: a quoted key finds its property, so a valid literal is silent
// instead of being reported as carrying an excess property.
function testQuotedKeyFindsItsProperty() {
  const src = `
    /**
     * @param {{'a-b': number}} options - The options.
     * @returns {number} The value.
     */
    function read(options) {
      return options['a-b'];
    }
    const valid = () => read({'a-b': 1});
    const invalid = () => read({'a-b': 'wrong'});
    const calls = {valid, invalid};
  `;
  return runChecks(src, 'calls', (scope, {hits}) => {
    const {valid, invalid} = scope.calls;
    const before = hits.length;
    valid();
    const afterValid = hits.length;
    invalid();
    return afterValid === before && hits.length === before + 1;
  });
}
export const tests = [
  testQuotesAreStripped,
  testNumericKeysAreCanonical,
  testOtherKeys,
  testParsersStoreBareNames,
  testQuotedKeyFindsItsProperty,
];
