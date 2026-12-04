import {annotateReadonly} from './annotateReadonly.js';
import {deepEqualType   } from '../src-runtime/deepEqualType.js';
// A true flag wraps bare types in an atom carrying readonly, so the
// runtime still validates the inner shape.
function testBareStringWraps() {
  const actual = annotateReadonly('number', true);
  const want = {
    type: 'atom',
    atomType: 'number',
    readonly: true,
  };
  if (!deepEqualType(actual, want)) {
    console.warn('bare string wrap mismatch', {actual, want});
    return false;
  }
  return true;
}
// Literals wrap the same way strings do, keeping the literal inside.
function testLiteralWraps() {
  const actual = annotateReadonly(5, true);
  const want = {
    type: 'atom',
    atomType: 5,
    readonly: true,
  };
  if (!deepEqualType(actual, want)) {
    console.warn('literal wrap mismatch', {actual, want});
    return false;
  }
  return true;
}
// Object nodes take the flag in place, so later mutation still sees it.
function testObjectSetsFlag() {
  const actual = annotateReadonly({
    type: 'object',
    properties: {},
  }, true);
  if (actual.readonly !== true) {
    console.warn('object flag missing', {actual});
    return false;
  }
  return true;
}
// A false flag returns the input untouched, never wrapped.
function testFalsePassesThrough() {
  const cases = ['number', 5, {
    type: 'object',
    properties: {},
  }];
  for (const type of cases) {
    const actual = annotateReadonly(type, false);
    if (!deepEqualType(actual, type)) {
      console.warn('false flag changed the type', {actual, type});
      return false;
    }
  }
  return true;
}
export const tests = [
  testBareStringWraps,
  testLiteralWraps,
  testObjectSetsFlag,
  testFalsePassesThrough,
];
