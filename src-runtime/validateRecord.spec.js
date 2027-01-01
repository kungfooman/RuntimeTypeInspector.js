import {markFresh      } from './freshObjects.js';
import {validateType   } from './validateType.js';
import {registerTypedef} from './registerTypedef.js';
import {expandType     } from '../src-transpiler/expandType.js';
const warn = () => undefined;
function testStringRecordPasses() {
  // Exact string-keyed records pass.
  const expect = expandType('Record<string, number>');
  const value = {
    a: 1,
  };
  return validateType(value, expect, 'loc', 'name', true, warn, 0) === true;
}
function testStringRecordRejectsValues() {
  // Wrong member values fail.
  const expect = expandType('Record<string, number>');
  const value = {
    a: 'x',
  };
  return validateType(value, expect, 'loc', 'name', true, warn, 0) === false;
}
function testNullFailsWithoutThrowing() {
  // Nullish values fail closed instead of throwing on `Object.keys`.
  return validateType(null, expandType('Record<string, number>'), 'loc', 'name', true, warn, 0) === false &&
    validateType(undefined, expandType('Record<string, number>'), 'loc', 'name', true, warn, 0) === false;
}
function testNumberRecordAcceptsNumericKeys() {
  // `Record<number, string>` accepts canonical numeric keys: at runtime
  // every object key is a string, so `'0'` passes like tsc accepts `0`.
  const expect = expandType('Record<number, string>');
  const value = {
    0: 'a',
    2: 'b',
  };
  return validateType(value, expect, 'loc', 'name', true, warn, 0) === true;
}
function testNumberRecordAndNamedKeys() {
  // A name in a literal is an excess property next to a numeric signature,
  // while a variable may hold more than its type mentions.
  const expect = expandType('Record<number, string>');
  const value = {
    a: 'x',
  };
  const fromVariable = validateType(value, expect, 'loc', 'name', true, warn, 0);
  return fromVariable && !validateType(markFresh(value), expect, 'loc', 'name', true, warn, 0);
}
function testNumberRecordRejectsValues() {
  // Values still validate under numeric keys.
  const expect = expandType('Record<number, string>');
  const value = {
    0: 1,
  };
  return validateType(value, expect, 'loc', 'name', true, warn, 0) === false;
}
function testUnionKeysValidate() {
  // Union keys check each runtime key: members pass, others fail.
  const expect = expandType('Record<"admin" | "user", boolean>');
  const member = {
    admin: true,
    user: false,
  };
  const stranger = {
    admin: true,
    root: false,
  };
  return validateType(member, expect, 'loc', 'name', true, warn, 0) === true &&
    validateType(stranger, expect, 'loc', 'name', true, warn, 0) === false;
}
function testTypedefKeysValidate() {
  // Typedef keys resolve through the registry (the `Role` pattern).
  registerTypedef('Role', expandType('"admin" | "user" | "guest"'));
  const expect = expandType('Record<Role, boolean>');
  const member = {
    admin: true,
    user: true,
    guest: false,
  };
  const stranger = {
    admin: true,
    root: false,
  };
  return validateType(member, expect, 'loc', 'name', true, warn, 0) === true &&
    validateType(stranger, expect, 'loc', 'name', true, warn, 0) === false;
}
function testLiteralKeyValidates() {
  // String literal keys match exactly.
  const expect = expandType('Record<"a", number>');
  const hit = {
    a: 1,
  };
  const miss = {
    b: 1,
  };
  return validateType(hit, expect, 'loc', 'name', true, warn, 0) === true &&
    validateType(miss, expect, 'loc', 'name', true, warn, 0) === false;
}
function testNumericLiteralKeys() {
  // A value stores every key as text, so a key type of numeric literals must
  // match by number. A name outside the listed ones is an excess property,
  // wrong in a literal at the call and fine on any other value.
  const type = expandType("Record<0 | 1 | '2', string>");
  const check = (value) => validateType(value, type, 'loc', 'name', true, warn, 0);
  const listed = {
    0: 'a',
    1: 'b',
    2: 'c',
  };
  const unlisted = {
    ...listed,
    3: 'd',
  };
  const wrongValue = {
    ...listed,
    1: 5,
  };
  const isExcess = check(unlisted) && !check(markFresh({
    ...unlisted,
  }));
  return check(listed) && isExcess && !check(wrongValue);
}
// Converting a name blindly would read `'01'` and the empty name as numbers,
// but no number is spelled that way as a property.
function testNamesAreNoNumbers() {
  const type = expandType("Record<number | 'a', string>");
  const check = (value) => validateType(value, type, 'loc', 'name', true, () => undefined, 0);
  const valid = check({
    0: 'x',
    a: 'x',
  });
  const names = ['b', '01', ''];
  const invalid = names.some((name) => check({
    [name]: 'x',
  }));
  return valid && !invalid;
}
// A record behind a property or in an intersection has the same properties as
// one written in place, so utilities around it find them.
function testRecordBehindOtherTypes() {
  registerTypedef('RecordBehind', expandType("Record<'a' | 'b', number>"));
  const check = (source, value) => (
    validateType(value, expandType(source), 'loc', 'name', true, () => undefined, 0)
  );
  const right = {
    a: 1,
  };
  const wrong = {
    a: 'x',
  };
  const sources = [
    "Partial<Pick<RecordBehind & {c: number}, 'a'>>",
    "Partial<Omit<{held: RecordBehind}['held'], 'b'>>",
  ];
  return sources.every((source) => check(source, right) && !check(source, wrong)) &&
    check("{held: RecordBehind}['held']['a']", 1);
}
// Key types that are no list of names still judge every name, and `any` and
// `unknown` accept all of them.
function testOtherKeyTypes() {
  const check = (key, value) => (
    validateType(value, expandType(`Record<${key}, number>`), 'loc', 'name', true, warn, 0)
  );
  const lower = {
    a: 1,
  };
  const upper = {
    A: 1,
  };
  const isStrict = check('Uppercase<string>', upper) && !check('Uppercase<string>', lower);
  return isStrict && check('any', lower) && check('unknown', lower);
}
const tests = [
  testOtherKeyTypes,
  testRecordBehindOtherTypes,
  testNamesAreNoNumbers,
  testNumericLiteralKeys,
  testStringRecordPasses,
  testStringRecordRejectsValues,
  testNullFailsWithoutThrowing,
  testNumberRecordAcceptsNumericKeys,
  testNumberRecordAndNamedKeys,
  testNumberRecordRejectsValues,
  testUnionKeysValidate,
  testTypedefKeysValidate,
  testLiteralKeyValidates,
];
export {tests};
