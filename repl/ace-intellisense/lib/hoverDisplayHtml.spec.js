import {hoverDisplayHtml} from './hoverDisplayHtml.js';
// We want: the documented example to hold, because the JSDoc promises it.
function testDocumentedExample() {
  const actual = hoverDisplayHtml('type keysHi = keyof hi', '"hai" | "hi"', 'keyof hi');
  return actual === 'type keysHi = "hai" | "hi"<br><br>Expanded A: "hai" | "hi"<br><br>Expanded B: keyof hi';
}
// We want: an empty expansion to leave the stock string alone, because
// positions without a resolvable type must show plain quick info.
function testEmptyExpansionPassesThrough() {
  return hoverDisplayHtml('const a = 1', '', '') === 'const a = 1';
}
// We want: an expansion equal to the right hand side to keep the header,
// because rewriting would be a no-op and the section still adds the shape.
function testIdenticalExpansionKeepsHeader() {
  const actual = hoverDisplayHtml('type x = 1', '1', '1');
  return actual === 'type x = 1<br><br>Expanded A: 1';
}
// We want: a distinct aliased expansion to append its own section, because
// the reader needs both the name preserving and the stripped shape.
function testAliasedExpansionAppendsSectionB() {
  const actual = hoverDisplayHtml('type z = y | 4', '1 | 2 | 3 | 4', 'y | 4');
  return actual === 'type z = 1 | 2 | 3 | 4<br><br>Expanded A: 1 | 2 | 3 | 4<br><br>Expanded B: y | 4';
}
// We want: newlines to become breaks, because multiline object types must
// wrap inside the tooltip instead of collapsing.
function testNewlinesBecomeBreaks() {
  return hoverDisplayHtml('a\nb', '', '') === 'a<br>b';
}
const tests = [
  testDocumentedExample,
  testEmptyExpansionPassesThrough,
  testIdenticalExpansionKeepsHeader,
  testAliasedExpansionAppendsSectionB,
  testNewlinesBecomeBreaks,
];
export {tests};
