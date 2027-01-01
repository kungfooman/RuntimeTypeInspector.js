import {expandType} from '../src-transpiler/expandType.js';
import './resolveTemplateLiteralCandidates.js';
import './validateType.js';
import {templatePatterns} from './templatePatterns.js';
import {coversKey       } from './coversKey.js';
const anyNumber = {
  atomType: 'number',
};
// Single keys count by kind and spelling, so `0` and `'0'` stay apart.
function testSingleKeys() {
  const keys = [0, 'a'];
  return coversKey(keys, 0) && coversKey(keys, 'a') && !coversKey(keys, '0');
}
// A whole kind takes every key of that kind and none of the other.
function testWholeKind() {
  const keys = [anyNumber];
  return coversKey(keys, 7) && !coversKey(keys, 'a');
}
// Any number is more than the number 0, so only the kind itself covers it.
function testKindIsNotCoveredByNames() {
  const same = {
    ...anyNumber,
  };
  return coversKey([anyNumber], same) && !coversKey([0, 'number'], anyNumber);
}
// A template takes the texts it matches, no numbers, and only an equal one.
function testTemplates() {
  const [pattern] = templatePatterns(expandType('`a${number}`')); // eslint-disable-line no-template-curly-in-string
  const [same] = templatePatterns(expandType('`a${number}`')); // eslint-disable-line no-template-curly-in-string
  const [other] = templatePatterns(expandType('`b${number}`')); // eslint-disable-line no-template-curly-in-string
  const [digits] = templatePatterns(expandType('`${number}`')); // eslint-disable-line no-template-curly-in-string
  const texts = coversKey([pattern], 'a1') && !coversKey([pattern], 'ab') && !coversKey([digits], 1);
  const templates = coversKey([pattern], same) && !coversKey([pattern], other);
  const anyText = {
    atomType: 'string',
  };
  return texts && templates && coversKey([anyText], pattern) && !coversKey([pattern], anyText);
}
export const tests = [
  testTemplates,
  testSingleKeys,
  testWholeKind,
  testKindIsNotCoveredByNames,
];
