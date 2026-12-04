import {checkConstraints} from './checkConstraints.js';
import {registerTypedef, typedefs, typedefConstraints, bumpTypedefVersion} from './registerTypedef.js';
const silent = () => undefined;
/**
 * @param {string} name - The registered name to drop.
 */
function dropTypedef(name) {
  delete typedefs[name];
  delete typedefConstraints[name];
  bumpTypedefVersion();
}
// Names without recorded constraints always proceed: nothing to check.
function testUnknownNameProceeds() {
  return checkConstraints('Missing', ['T'], ['number'], silent) === true;
}
// A provable violation fails the instantiation: `1` never extends string.
function testProvableViolationFails() {
  registerTypedef('StrBox', {
    type: 'object',
    properties: {
      v: 'T',
    },
  }, ['T'], ['string']);
  try {
    return checkConstraints('StrBox', ['T'], [1], silent) === false;
  } finally {
    dropTypedef('StrBox');
  }
}
// A satisfied constraint proceeds: the literal extends its base.
function testSatisfiedConstraintProceeds() {
  registerTypedef('StrBox', {
    type: 'object',
    properties: {
      v: 'T',
    },
  }, ['T'], ['string']);
  try {
    const literal = checkConstraints('StrBox', ['T'], ['"a"'], silent);
    const primitive = checkConstraints('StrBox', ['T'], ['string'], silent);
    return literal === true && primitive === true;
  } finally {
    dropTypedef('StrBox');
  }
}
// An undecidable check lets the instantiation through: a literal against
// an unregistered name cannot be decided structurally, so the reference
// validates like it did before constraints existed (fail open).
function testUndecidableProceeds() {
  registerTypedef('NodeBox', {
    type: 'object',
    properties: {
      v: 'T',
    },
  }, ['T'], ['Node']);
  try {
    return checkConstraints('NodeBox', ['T'], ['"lit"'], silent) === true;
  } finally {
    dropTypedef('NodeBox');
  }
}
// Unconstrained parameters never block: only the constrained sibling is
// checked, and the sibling reference substitutes before deciding.
function testSiblingConstraintSubstitutes() {
  registerTypedef('PairBox', {
    type: 'object',
    properties: {
      v: 'T',
    },
  }, ['T', 'U'], [undefined, 'T']);
  try {
    const matching = checkConstraints('PairBox', ['T', 'U'], ['number', 'number'], silent);
    const clashing = checkConstraints('PairBox', ['T', 'U'], ['number', 'string'], silent);
    return matching === true && clashing === false;
  } finally {
    dropTypedef('PairBox');
  }
}
export const tests = [
  testUnknownNameProceeds,
  testProvableViolationFails,
  testSatisfiedConstraintProceeds,
  testUndecidableProceeds,
  testSiblingConstraintSubstitutes,
];
