import {expandType} from '../src-transpiler/expandType.js';
import './resolveTemplateLiteralCandidates.js';
import './validateType.js';
import {matchIndexSignature} from './matchIndexSignature.js';
function testStringMatchesAll() {
  // String parameters cover every key, like TypeScript's string index.
  const expect = {
    type: 'object',
    indexSignatures: [{
      type: 'indexSignature',
      indexType: 'number',
      indexParameters: [{
        type: 'parameter',
        paramType: 'string',
        name: 'k',
      }],
    }],
  };
  return matchIndexSignature(expect, 'a') !== undefined && matchIndexSignature(expect, '0') !== undefined;
}
function testNumberMatchesNumericOnly() {
  // Number parameters cover canonical numeric keys and skip the rest.
  const expect = {
    type: 'object',
    indexSignatures: [{
      type: 'indexSignature',
      indexType: 'string',
      indexParameters: [{
        type: 'parameter',
        paramType: 'number',
        name: 'n',
      }],
    }],
  };
  if (!matchIndexSignature(expect, '0')) {
    return false;
  }
  if (!matchIndexSignature(expect, '-2')) {
    return false;
  }
  if (!matchIndexSignature(expect, '1.5')) {
    return false;
  }
  if (matchIndexSignature(expect, 'a') !== undefined) {
    return false;
  }
  if (matchIndexSignature(expect, '0x10') !== undefined) {
    return false;
  }
  if (matchIndexSignature(expect, '01') !== undefined) {
    return false;
  }
  return matchIndexSignature(expect, '') === undefined;
}
function testNumericPrefersNumber() {
  // Numeric keys pick the numeric signature when both kinds exist.
  const expect = {
    type: 'object',
    indexSignatures: [
      {
        type: 'indexSignature',
        indexType: 'number',
        indexParameters: [{
          type: 'parameter',
          paramType: 'string',
          name: 'k',
        }],
      },
      {
        type: 'indexSignature',
        indexType: 'string',
        indexParameters: [{
          type: 'parameter',
          paramType: 'number',
          name: 'n',
        }],
      },
    ],
  };
  const numeric = matchIndexSignature(expect, '0');
  if (!numeric || numeric.indexType !== 'string') {
    return false;
  }
  const named = matchIndexSignature(expect, 'a');
  return !!named && named.indexType === 'number';
}
function testUnknownShapes() {
  // Missing signatures, unknown nodes and exotic parameters never match, preserving today's path.
  const bare = {
    type: 'object',
    properties: {},
  };
  if (matchIndexSignature(bare, 'a') !== undefined) {
    return false;
  }
  const exotic = {
    type: 'object',
    indexSignatures: [{
      type: 'indexSignature',
      indexType: 'number',
      indexParameters: [],
    }],
  };
  if (matchIndexSignature(exotic, 'a') !== undefined) {
    return false;
  }
  return matchIndexSignature(null, 'a') === undefined;
}
// A template signature takes the names it matches and wins over a text one,
// and a signature can list several kinds.
function testTemplateSignature() {
  const shape = expandType('{[name: string]: 1, [data: `data-${string}`]: 2}'); // eslint-disable-line no-template-curly-in-string
  const digits = expandType('{[digits: `n${number}` | number]: 3}'); // eslint-disable-line no-template-curly-in-string
  const isData = matchIndexSignature(shape, 'data-x').indexType === 2;
  const isOther = matchIndexSignature(shape, 'x').indexType === 1;
  const isDigits = ['7', 'n7'].every((key) => matchIndexSignature(digits, key)?.indexType === 3);
  const onlyData = expandType('{[data: `data-${string}`]: 2}'); // eslint-disable-line no-template-curly-in-string
  const isStrict = !matchIndexSignature(digits, 'x') && !matchIndexSignature(onlyData, '7');
  return isData && isOther && isDigits && isStrict;
}
const tests = [
  testTemplateSignature,
  testStringMatchesAll,
  testNumberMatchesNumericOnly,
  testNumericPrefersNumber,
  testUnknownShapes,
];
export {tests};
