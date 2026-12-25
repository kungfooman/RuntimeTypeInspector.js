import {expandType      } from '../src-transpiler/expandType.js';
import {deepEqualType   } from './deepEqualType.js';
import {registerTypedef } from './registerTypedef.js';
import {templatePatterns} from './templatePatterns.js';
import './resolveTemplateLiteralCandidates.js';
/**
 * @param {string} source - The template literal type.
 * @returns {string[]|undefined} Its patterns with `*` for every open part.
 */
function patternsOf(source) {
  return templatePatterns(expandType(source))?.map(({quasis}) => quasis.join('*'));
}
// Known parts are written out in every combination, whether they are texts,
// numbers, words like `true` or hidden behind a name.
function testKnownParts() {
  registerTypedef('TemplatePatternsAxis', expandType("'x' | 'y'"));
  const named = patternsOf("`${TemplatePatternsAxis}-${1 | 2}`"); // eslint-disable-line no-template-curly-in-string
  const words = patternsOf('`${boolean}${null}${undefined}`'); // eslint-disable-line no-template-curly-in-string
  return deepEqualType(named, ['x-1', 'x-2', 'y-1', 'y-2']) &&
    deepEqualType(words, ['falsenullundefined', 'truenullundefined']);
}
// Open parts stay, and the known text around and inside them joins up.
function testOpenParts() {
  registerTypedef('TemplatePatternsText', expandType('string'));
  const any = patternsOf('`${any}`'); // eslint-disable-line no-template-curly-in-string
  const mixed = patternsOf("`a${'x' | number}b`"); // eslint-disable-line no-template-curly-in-string
  const nested = patternsOf('`a${`b${string}c`}d`'); // eslint-disable-line no-template-curly-in-string
  const named = patternsOf('`a${TemplatePatternsText}`'); // eslint-disable-line no-template-curly-in-string
  return deepEqualType(any, ['*']) &&
    deepEqualType(mixed, ['axb', 'a*b']) &&
    deepEqualType(nested, ['ab*cd']) &&
    deepEqualType(named, ['a*']);
}
// An unknown part makes the whole type unknown, and a type that contains
// itself ends instead of overflowing the stack.
function testUnknownParts() {
  registerTypedef('TemplatePatternsLoop', expandType('`a${TemplatePatternsLoop | string}`')); // eslint-disable-line no-template-curly-in-string
  const unknown = patternsOf('`a${TemplatePatternsNowhere}`'); // eslint-disable-line no-template-curly-in-string
  const inUnion = patternsOf('`a${TemplatePatternsNowhere | string}`'); // eslint-disable-line no-template-curly-in-string
  return unknown === undefined && inUnion === undefined && patternsOf('TemplatePatternsLoop') === undefined;
}
export const tests = [
  testKnownParts,
  testOpenParts,
  testUnknownParts,
];
