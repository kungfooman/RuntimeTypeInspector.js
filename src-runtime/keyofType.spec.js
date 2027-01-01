import {expandType   } from '../src-transpiler/expandType.js';
import {deepEqualType} from './deepEqualType.js';
import {evaluateCondition, extendsCheck} from './evaluateCondition.js';
import {keyofType      } from './keyofType.js';
import {registerTypedef} from './registerTypedef.js';
const silent = () => undefined;
// Names become literals, numbers stay numbers and a whole kind becomes the
// type of that kind, which together form a normal union.
function testMembers() {
  const actual = keyofType(expandType('{0: string, a: string, [index: number]: string}'), silent);
  const expected = {
    type: 'union',
    members: [0, '"a"', 'number'],
  };
  return deepEqualType(actual, expected);
}
// A property can share its name with a type and is still only a name.
function testNameOfAType() {
  registerTypedef('KeyofTypeName', expandType('number'));
  const type = expandType('{KeyofTypeName: string}');
  const check = "'KeyofTypeName' extends keyof {KeyofTypeName: string} ? 1 : 2";
  const {checkType, extendsType} = expandType(check);
  const isKey = evaluateCondition(checkType, extendsType, silent);
  return keyofType(type, silent).members[0] === '"KeyofTypeName"' && isKey === true;
}
// Unknown keys give no type, an empty union would claim there are none.
function testUnknownKeys() {
  return keyofType('KeyofTypeNowhere', silent) === undefined;
}
// A condition over `keyof` is decided by the keys, and stays open when they
// are unknown, since either branch could be the wrong one.
function testConditionOverKeys() {
  const decide = (source) => {
    const {checkType, extendsType} = expandType(`${source} ? 1 : 2`);
    return evaluateCondition(checkType, extendsType, silent);
  };
  const yes = decide("'zz' extends keyof Record<string, 1>");
  const no = decide("'zz' extends keyof string[]");
  const open = decide("'zz' extends keyof KeyofTypeNowhere");
  return yes === true && no === false && open === undefined;
}
// A template constraint arrives as it was written, `@template {keyof T} Key`,
// and is decided by the same keys.
function testTemplateConstraint() {
  const fits = extendsCheck('string', expandType('keyof Record<string, 1>'));
  const fails = extendsCheck('string', expandType('keyof {a: 1}'));
  const open = extendsCheck('string', expandType('keyof KeyofTypeNowhere'));
  return fits === true && fails === false && open === undefined;
}
export const tests = [
  testTemplateConstraint,
  testConditionOverKeys,
  testMembers,
  testNameOfAType,
  testUnknownKeys,
];
