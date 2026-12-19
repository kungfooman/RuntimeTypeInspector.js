import {annotatedReference} from './annotatedReference.js';
import {specProgram} from '../spec-program.js';
/**
 * Runs annotatedReference for the expression statement at one index, with
 * the type the checker shows there.
 * @param {string} src - The demo source.
 * @param {string} fileName - The file name, which picks TS or JSDoc.
 * @param {number} index - The statement index of the use expression.
 * @returns {string|undefined} The found annotation text, if any.
 */
function referenceAtUse(src, fileName, index) {
  const {ts, checker, sourceFile} = specProgram(src, fileName);
  const use = sourceFile.statements[index].expression;
  const symbol = checker.getSymbolAtLocation(use);
  const shown = checker.getTypeAtLocation(use);
  const found = annotatedReference(ts, checker, symbol, shown);
  return found === undefined ? undefined : found.getText();
}
// We want: a TS alias annotation and a JSDoc @type to hand back the written
// reference, because digging the variable must open what the user wrote.
function testAnnotationOfBothLanguages() {
  const ts = `interface Todo {
    title: string;
  }
  type PartialTodo = Partial<Todo>;
  const partial: PartialTodo = {};
  partial;`;
  const js = `class Todo {
    /** @type {string} */
    title = "";
  }
  /** @typedef {Partial<Todo>} PartialTodo */
  /** @type {PartialTodo} */
  const partial = {};
  partial;`;
  return referenceAtUse(ts, 'example.ts', 3) === 'PartialTodo' && referenceAtUse(js, 'example.js', 2) === 'PartialTodo';
}
// We want: a reference with arguments to come back whole, because the
// reference path fills the generic inputs from the written arguments.
function testGenericInstanceComesBackWhole() {
  const src = `interface Todo {
    title: string;
  }
  const direct: Partial<Todo> = {};
  direct;`;
  return referenceAtUse(src, 'example.ts', 2) === 'Partial<Todo>';
}
// We want: a narrowed use site to be skipped, because control flow made
// the shown type more precise than the annotation.
function testNarrowedUseIsSkipped() {
  const src = `type Maybe = string | null;
  const caption: Maybe = "a";
  caption;`;
  return referenceAtUse(src, 'example.ts', 2) === undefined;
}
// We want: a rejected annotation to be skipped, because the checker's
// fallback any has nothing to dig and the value-type view handles it.
function testRejectedAnnotationIsSkipped() {
  const src = `/** @typedef {string | Json[]} Json */
  /** @type {Json} */
  const json = ["a"];
  json;`;
  return referenceAtUse(src, 'example.js', 1) === undefined;
}
// We want: an annotation that is no reference (a keyword, a literal object)
// to be skipped, because there is no named type to open.
function testNonReferenceAnnotationIsSkipped() {
  const src = `const count: number = 1;
  count;
  const point: {x: number} = {x: 1};
  point;`;
  return referenceAtUse(src, 'example.ts', 1) === undefined && referenceAtUse(src, 'example.ts', 3) === undefined;
}
export const tests = [
  testAnnotationOfBothLanguages,
  testGenericInstanceComesBackWhole,
  testNarrowedUseIsSkipped,
  testRejectedAnnotationIsSkipped,
  testNonReferenceAnnotationIsSkipped,
];
