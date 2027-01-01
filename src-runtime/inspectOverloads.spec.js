import {inspectOverloads} from './inspectOverloads.js';
import {expandType      } from '../src-transpiler/expandType.js';
// A matching later overload accepts the entire argument list after a failed trial.
function testLaterSignatureMatches() {
  const numbers = expandType('[number, number]');
  const strings = expandType('[string]');
  const signatures = [{
    tuple: numbers,
  }, {
    tuple: strings,
  }];
  return inspectOverloads(['ok'], signatures, 'overloadSpec', 'arguments');
}
// A call mixing positions from different signatures fails as a whole.
function testMixedSignaturesFail() {
  const numbers = expandType('[number, number]');
  const strings = expandType('[string]');
  const signatures = [{
    tuple: numbers,
  }, {
    tuple: strings,
  }];
  return !inspectOverloads(['bad', 1], signatures, 'overloadMixedSpec', 'arguments');
}
// An arrow wrapper lists its parameters whether or not the call filled them.
// An overload without the omitted one fits, and one that wants `undefined`
// must see it. A function lists only what was passed, so there it counts.
function testOmittedArguments() {
  // Signatures are cached per function, so every tuple gets its own.
  const check = (args, tuple, padded) => inspectOverloads(args, [{
    tuple: expandType(tuple),
  }], `overloadOmittedSpec${tuple}`, 'arguments', padded);
  const omitted = check([1, undefined], '[number]', 2);
  const wanted = check([undefined], '[number | undefined]', 1);
  const passed = check([1, undefined], '[number]');
  const beyond = check([1, 2, undefined], '[number, number]', 2);
  const wrong = check(['1', undefined], '[number]', 2);
  return omitted && wanted && !passed && !beyond && !wrong;
}
export const tests = [
  testLaterSignatureMatches,
  testMixedSignaturesFail,
  testOmittedArguments,
];
