import {prettyTypeString} from './prettyTypeString.js';
import {hoverTypeAtPosition} from './hoverTypeAtPosition.js';
import {specProgram, specService} from '../spec-program.js';
function renderedFor(src, marker) {
  const {ts, checker, sourceFile} = specService(src);
  const hovered = hoverTypeAtPosition(ts, sourceFile, checker, src.indexOf(marker), [{kind: 'text', text: ''}]);
  return {ts, checker, rendered: hovered === undefined ? '' : prettyTypeString(ts, checker, hovered, 0)};
}
// We want: an object to break across lines, because the header must show the
// shape instead of one dense line.
function testObjectBreaksAcrossLines() {
  const src = `interface Todo { title: string; completed: boolean; }\nconst todo: Todo = { title: "a", completed: false };`;
  const {rendered} = renderedFor(src, 'todo: Todo');
  return rendered === '{\n  title: string;\n  completed: boolean;\n}';
}
// We want: a nested object to indent one more level, because depth is what
// keeps the nesting readable.
function testNestedObjectIndentsDeeper() {
  const src = `interface Inner { x: number; }\ninterface Outer { inner: Inner; tag: string; }\nconst o: Outer = { inner: { x: 1 }, tag: "a" };`;
  const {rendered} = renderedFor(src, 'o: Outer');
  return rendered === '{\n  inner: {\n    x: number;\n  };\n  tag: string;\n}';
}
// We want: a primitive to stay inline, because apparent members like the
// String methods exist but the header must keep the name. The real lib
// program is needed here, because the flood only appears with lib members.
function testPrimitiveStaysInline() {
  const src = `const greeting: string = "hi";`;
  const {ts, checker, sourceFile} = specProgram(src);
  const hovered = hoverTypeAtPosition(ts, sourceFile, checker, src.indexOf('greeting'), [{kind: 'text', text: ''}]);
  const rendered = hovered === undefined ? '' : prettyTypeString(ts, checker, hovered, 0);
  return rendered === 'string';
}
// We want: a union to stay inline, because breaking every member would
// explode the header vertically for no new information.
function testUnionStaysInline() {
  const src = `type x = 1 | 2;\nconst v: x = 1;`;
  const {rendered} = renderedFor(src, 'v: x');
  return rendered === '1 | 2';
}
// We want: an array to stay inline, because the element row already digs
// deeper and the header only names the shape. The real lib program is
// needed here, because Array itself lives there.
function testArrayStaysInline() {
  const src = `const list: number[] = [1, 2];`;
  const {ts, checker, sourceFile} = specProgram(src);
  const hovered = hoverTypeAtPosition(ts, sourceFile, checker, src.indexOf('list'), [{kind: 'text', text: ''}]);
  const rendered = hovered === undefined ? '' : prettyTypeString(ts, checker, hovered, 0);
  return rendered === 'number[]';
}
// We want: a function to stay inline, because its signature is one line and
// its properties would only echo Function methods.
function testFunctionStaysInline() {
  const src = `function line(a, b) { return [a, b]; }\nconst f = line;`;
  const {rendered} = renderedFor(src, 'f = line');
  return rendered.includes('(a: any, b: any)') && rendered.includes('=>') && rendered.includes('\n') === false;
}
// We want: an empty shape to stay inline, because braces with nothing between
// them carry no shape to expand.
function testEmptyShapeStaysInline() {
  const src = `interface Empty {}\nconst e: Empty = {};`;
  const {rendered} = renderedFor(src, 'e: Empty');
  return rendered === 'Empty';
}
const tests = [
  testObjectBreaksAcrossLines,
  testNestedObjectIndentsDeeper,
  testPrimitiveStaysInline,
  testUnionStaysInline,
  testArrayStaysInline,
  testFunctionStaysInline,
  testEmptyShapeStaysInline,
];
export {tests};
