import {createTypeFromIndexedAccess} from './createTypeFromIndexedAccess.js';
import {deepEqualType              } from './deepEqualType.js';
import {expandType                 } from '../src-transpiler/expandType.js';
const silent = () => undefined;
// We want: a single selected prop to come back directly with its flags,
// because wrapping it would hide source optionality behind a required node.
function testSinglePropDirect() {
  const parsed = expandType('{a?: K}["a"]');
  const created = createTypeFromIndexedAccess(parsed, silent);
  const expected = {
    type: 'atom',
    atomType: 'K',
    optional: true,
  };
  return deepEqualType(created, expected);
}
// We want: several selected props to form a union, because `T[K1 | K2]`
// is the union of the selected members.
function testMultiPropUnion() {
  const parsed = expandType('{a: K, b: number}["a" | "b"]');
  const created = createTypeFromIndexedAccess(parsed, silent);
  const expected = {
    type: 'union',
    members: ['K', 'number'],
    optional: false,
  };
  return deepEqualType(created, expected);
}
// We want: a missing prop to yield undefined, because an unresolvable
// selection fails closed instead of validating against nothing.
function testMissingPropYieldsUndefined() {
  const parsed = expandType('{a: K}["nope"]');
  return createTypeFromIndexedAccess(parsed, silent) === undefined;
}
// We want: an unresolvable object side to yield undefined, for the same
// fail-closed reason.
function testUnresolvableObjectYieldsUndefined() {
  const parsed = expandType('Missing["a"]');
  return createTypeFromIndexedAccess(parsed, silent) === undefined;
}
// We want: a literal index into a string-keyed record to resolve to the
// value type, because tsc reads `Record<string, number>["a"]` as `number`.
function testRecordLiteralIndexResolves() {
  const parsed = expandType('Record<string, number>["a"]');
  const created = createTypeFromIndexedAccess(parsed, silent);
  return created === 'number';
}
// We want: a whole kind of keys to read the type behind the index signature,
// and to find nothing in a type without one.
function testWholeKindAsIndex() {
  const parsed = expandType('Record<string, number>[string]');
  const closed = expandType('{a: number}[string]');
  return createTypeFromIndexedAccess(parsed, silent) === 'number' &&
    createTypeFromIndexedAccess(closed, silent) === undefined;
}
// We want: a number to select the property of that name, directly or as the
// outcome of a condition, because tsc reads `Table[0]` like `Table['a']`.
function testNumericIndex() {
  const shape = '{0: string, a: number}';
  const read = (source) => createTypeFromIndexedAccess(expandType(source), silent);
  const direct = read(`${shape}[0]`);
  const decided = read(`${shape}["x" extends string ? 0 : "a"]`);
  const picked = read(`Pick<${shape}, 0>[0]`);
  const omitted = read(`Omit<${shape}, 0>[0]`);
  const record = read('Record<string, number>[0]');
  return (
    direct === 'string' &&
    decided === 'string' &&
    picked === 'string' &&
    omitted === undefined &&
    record === 'number'
  );
}
// We want: `Required` to be read through like `Partial`, but with the
// property no longer optional, because its absence is what it forbids.
function testRequiredProperty() {
  const read = (source) => createTypeFromIndexedAccess(expandType(source), silent);
  const direct = read("Required<{a?: number}>['a']");
  const picked = read("Pick<Required<{a?: number}>, 'a'>['a']");
  return [direct, picked].every((type) => type?.atomType === 'number' && !type.optional);
}
const tests = [
  testRequiredProperty,
  testNumericIndex,
  testSinglePropDirect,
  testMultiPropUnion,
  testMissingPropYieldsUndefined,
  testUnresolvableObjectYieldsUndefined,
  testRecordLiteralIndexResolves,
  testWholeKindAsIndex,
];
export {tests};
