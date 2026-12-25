import {expandType     } from '../src-transpiler/expandType.js';
import {deepEqualType  } from './deepEqualType.js';
import {recordKeys     } from './recordKeys.js';
import {registerTypedef} from './registerTypedef.js';
import './resolveTemplateLiteralCandidates.js';
import './validateType.js';
const silent = () => undefined;
/**
 * @param {string} source - The key type.
 * @param {*[]|undefined} expected - The keys it stands for.
 * @returns {boolean} Whether exactly these come out.
 */
function standsFor(source, expected) {
  return deepEqualType(recordKeys(expandType(source), silent), expected);
}
// However the names are written, they arrive without quotes and by kind.
function testFixedKeys() {
  registerTypedef('RecordKeysNames', expandType("'a' | 'b'"));
  registerTypedef('RecordKeysMore', expandType('RecordKeysNames | 0'));
  const literal = standsFor("'a'", ['a']);
  const numbers = standsFor("0 | '1'", [0, '1']);
  const named = standsFor('RecordKeysMore', ['a', 'b', 0]);
  const keys = standsFor('keyof {a: 1, 0: 1}', [0, 'a']);
  const property = standsFor("{names: RecordKeysNames}['names']", ['a', 'b']);
  const template = standsFor("`x-${RecordKeysNames}`", ['x-a', 'x-b']); // eslint-disable-line no-template-curly-in-string
  return literal && numbers && named && keys && property && template;
}
// `string` and `number` name no key but a kind, and `never` names nothing.
function testKinds() {
  const text = {
    atomType: 'string',
  };
  const number = {
    atomType: 'number',
  };
  const mixed = standsFor("'a' | number", ['a', number]);
  return standsFor('string', [text]) && mixed && standsFor('never', []);
}
// Exclude takes away single names, a whole kind or names behind a typedef.
function testExclude() {
  registerTypedef('RecordKeysOut', expandType("'a' | 'z'"));
  const names = standsFor("Exclude<'a' | 'b', RecordKeysOut>", ['b']);
  const kind = standsFor("Exclude<'a' | 0, number>", ['a']);
  const unknown = standsFor("Exclude<'a' | 'b', RecordKeysNowhere>", undefined);
  return names && kind && unknown;
}
// One unknown part makes the whole list unknown, and so does a type that only
// refers to itself, which must not overflow the stack.
function testUnknownKeys() {
  registerTypedef('RecordKeysLoop', expandType('RecordKeysLoop | string'));
  const part = standsFor("'a' | RecordKeysNowhere", undefined);
  return part && standsFor('RecordKeysLoop', undefined);
}
// `PropertyKey` is every name and number. Symbols never show up as names, so
// they add nothing, and open templates stay next to the texts they contain.
function testOtherKinds() {
  const keys = recordKeys(expandType("PropertyKey | symbol | `a${'b' | string}`"), silent); // eslint-disable-line no-template-curly-in-string
  const [text, number, fixed, open] = keys;
  const kinds = text.atomType === 'string' && number.atomType === 'number';
  return keys.length === 4 && kinds && fixed === 'ab' && open.types.length === 1;
}
export const tests = [
  testOtherKinds,
  testFixedKeys,
  testKinds,
  testExclude,
  testUnknownKeys,
];
