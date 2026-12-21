import {docCommentTrigger} from './docCommentTrigger.js';
// We want: a lone opener to span from its slashes to the code below,
// because the generated comment replaces exactly that stretch.
function testLoneOpenerSpansToCode() {
  const text = `/**
function add(a) {}`;
  const span = docCommentTrigger(text, 3);
  return span.start === 0 && span.end === 4;
}
// We want: the indentation in front of the opener to stay, because a
// method comment keeps the column of the method.
function testIndentedOpenerKeepsIndent() {
  const text = `class A {
  /**
  run() {}
}`;
  const offset = text.indexOf('/**') + 3;
  const span = docCommentTrigger(text, offset);
  return (
    span.start === text.indexOf('/**') &&
    span.end === text.indexOf('run')
  );
}
// We want: a closer the editor added by itself to go with the opener,
// because leaving it would end the generated comment twice.
function testAutoClosedOpenerCountsToo() {
  const text = `/** */
function add(a) {}`;
  const span = docCommentTrigger(text, 3);
  return span.start === 0 && span.end === text.indexOf('function');
}
// We want: no span when code shares the line, because the reader is then
// writing an inline comment and Enter must stay a plain line break.
function testCodeOnTheLineGivesNothing() {
  const text = `const a = 1; /**
function f() {}`;
  const before = docCommentTrigger(text, text.indexOf('/**') + 3);
  const after = docCommentTrigger('/** text\nfunction f() {}', 3);
  return before === undefined && after === undefined;
}
// We want: no span at the end of the file, because there is nothing to
// document below the opener.
function testNothingBelowGivesNothing() {
  return docCommentTrigger('/**\n\n', 3) === undefined;
}
const tests = [
  testLoneOpenerSpansToCode,
  testIndentedOpenerKeepsIndent,
  testAutoClosedOpenerCountsToo,
  testCodeOnTheLineGivesNothing,
  testNothingBelowGivesNothing,
];
export {tests};
