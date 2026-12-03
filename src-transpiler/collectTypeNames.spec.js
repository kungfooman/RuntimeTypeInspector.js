import {collectTypeNames} from './collectTypeNames.js';
// A bare name resolves through heritage, so `extends Base` follows the
// parent link instead of stopping at the child.
function testBareHeritageName() {
  const actual = collectTypeNames({
    type: 'reference',
    name: 'Partial',
    args: ['Base'],
  });
  return actual.includes('Partial') && actual.includes('Base');
}
// Quoted literals never collide with typedef names, so a union of event
// names stays out of the closure while the real reference joins it.
function testQuotedLiteralsStayOut() {
  const actual = collectTypeNames({
    type: 'union',
    members: [
      '"click"',
      'EvName',
    ],
  });
  return actual.includes('EvName') && actual.includes('"click"') === false;
}
// Property keys are object keys rather than values, so member names stay
// out and only the member type joins the closure.
function testPropertyKeysStayOut() {
  const actual = collectTypeNames({
    type: 'object',
    properties: {
      maxZoom: 'GadgetOptions',
    },
  });
  return actual.includes('GadgetOptions') && actual.includes('maxZoom') === false;
}
export const tests = [
  testBareHeritageName,
  testQuotedLiteralsStayOut,
  testPropertyKeysStayOut,
];
