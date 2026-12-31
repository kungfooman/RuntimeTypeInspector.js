import {expandType} from '../src-transpiler/expandType.js';
import {isFresh, isToleratedSpreadKey, markFresh, markFreshSpread, unmarkFresh} from './freshObjects.js';
import {inspectOverloads        } from './inspectOverloads.js';
import {inspectType             } from './inspectType.js';
import {inspectTypeWithTemplates} from './inspectTypeWithTemplates.js';
import {validateType            } from './validateType.js';
// We want: spread-marked values to stay fresh, because the outer literal is
// still a fresh literal and only its spread keys are forgiven.
function testSpreadMarkKeepsFresh() {
  const value = markFreshSpread({
    a: 1,
    b: 2,
  }, ['a']);
  return isFresh(value) === true;
}
// We want: spread keys to tolerate validation, because tsc never
// excess-checks keys arriving through `...spread`.
function testSpreadKeyTolerated() {
  const value = markFreshSpread({
    a: 1,
    b: 2,
  }, ['a']);
  return isToleratedSpreadKey(value, 'b') === true && isToleratedSpreadKey(value, 'a') === false;
}
// We want: plain fresh marks to tolerate nothing, because every key on a
// spread-free literal was written literally and counts like tsc says.
function testPlainMarkToleratesNothing() {
  const value = markFresh({
    a: 1,
    b: 2,
  });
  return isToleratedSpreadKey(value, 'b') === false && isToleratedSpreadKey(value, 'zzz') === false;
}
// We want: stale values to tolerate nothing, because tolerance is a fresh
// literal refinement and stale values already pass structurally.
function testStaleToleratesNothing() {
  const value = {
    a: 1,
  };
  return isToleratedSpreadKey(value, 'a') === false && isToleratedSpreadKey(null, 'a') === false;
}
// We want: primitives to pass through the spread marker untouched, because
// only objects can carry excess keys and the wrapper must never change values.
function testSpreadMarkPassesPrimitivesThrough() {
  return markFreshSpread(1, ['a']) === 1 && markFreshSpread('s') === 's' && markFreshSpread(null) === null && markFreshSpread(undefined) === undefined;
}
// We want: garbage key lists to degrade to tolerating everything, because
// the written set derives from the transpiled shape and a missing array
// means no key was provably written.
function testSpreadMarkWithoutKeysToleratesAll() {
  const value = markFreshSpread({
    a: 1,
  });
  return isFresh(value) === true && isToleratedSpreadKey(value, 'a') === true && isToleratedSpreadKey(value, 'zzz') === true;
}
// We want: revoked proxies to read stale and tolerated-nothing, because
// every probe traps and fail-closed keeps validation narrowing, never widening.
function testRevokedProxyReadsStale() {
  const target = markFreshSpread({
    a: 1,
  }, ['a']);
  const {proxy, revoke} = Proxy.revocable(target, {});
  revoke();
  return isFresh(proxy) === false && isToleratedSpreadKey(proxy, 'b') === false;
}
// We want: double marking to keep the latest written set, because each
// literal marks at its own call site and re-marking replaces the record.
function testSpreadMarkOverwritesWrittenSet() {
  const value = {
    a: 1,
    b: 2,
  };
  markFreshSpread(value, ['a', 'b']);
  markFreshSpread(value, ['a']);
  return isToleratedSpreadKey(value, 'a') === false && isToleratedSpreadKey(value, 'b') === true;
}
// We want: a literal to be fresh only for the call that it is written in,
// because tsc lets the called function pass its argument on.
function testPassedCheckEndsFreshness() {
  const inner = markFresh({
    b: 1,
  });
  const outer = markFresh({
    inner,
  });
  const passes = inspectType(outer, expandType('{inner: {b: number}}'), 'passOn', 'a');
  const generic = markFresh({
    b: 1,
  });
  const templates = {
    T: 'any',
  };
  inspectTypeWithTemplates(generic, 'T', 'passGeneric', 'a', templates);
  const overloaded = markFresh({
    b: 1,
  });
  const tuple = expandType('[a: {b: number}]');
  inspectOverloads([overloaded], [{tuple}], 'passOverload', 'arguments');
  return passes && ![inner, outer, generic, overloaded].some(isFresh);
}
// We want: nothing to happen to values that are no literals.
function testUnmarkOthers() {
  const b = 1;
  const inner = markFresh({b});
  const stale = {inner};
  [stale, null, 1, undefined].forEach(unmarkFresh);
  return isFresh(inner);
}
// We want: a list with an additional property to pass as an object with that
// property, because tsc has no excess check for array literals.
function testArrayIsNeverFresh() {
  const list = markFresh([1, 2]);
  list.pos = 1;
  const expect = expandType('{pos: number}');
  const silent = () => undefined;
  return !isFresh(list) && validateType(list, expect, 'loc', 'a', true, silent, 0);
}
export const tests = [
  testPassedCheckEndsFreshness,
  testUnmarkOthers,
  testArrayIsNeverFresh,
  testSpreadMarkKeepsFresh,
  testSpreadKeyTolerated,
  testPlainMarkToleratesNothing,
  testStaleToleratesNothing,
  testSpreadMarkPassesPrimitivesThrough,
  testSpreadMarkWithoutKeysToleratesAll,
  testRevokedProxyReadsStale,
  testSpreadMarkOverwritesWrittenSet,
];
