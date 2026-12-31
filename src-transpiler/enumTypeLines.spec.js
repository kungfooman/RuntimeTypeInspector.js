import {enumTypeLines} from './enumTypeLines.js';
// A string enum only accepts its own values.
function testStrings() {
  const entries = [{
    name: 'A',
    value: 'a',
  }];
  return enumTypeLines('E', entries, false).join() === '@typedef {"a"} E,@typedef {"a"} E.A';
}
// A number enum accepts any number, because flags get combined.
function testNumbers() {
  const entries = [{
    name: 'A',
    value: -1,
  }];
  return enumTypeLines('E', entries, false).join() === '@typedef {number} E,@typedef {-1} E.A';
}
// A merged declaration must not define the enum again.
function testAddition() {
  const entries = [{
    name: 'a-b',
    value: 1,
  }, {
    name: 'B',
    value: '*/',
  }];
  return enumTypeLines('E', entries, true).join() === '@typedef {"*\\/"} E.B';
}
export const tests = [
  testStrings,
  testNumbers,
  testAddition,
];
