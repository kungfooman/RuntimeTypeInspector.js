import {problemsAtOffset} from './problemsAtOffset.js';
import {specService} from '../spec-program.js';
const wrongSource = 'const wrong: number = "one";';
/**
 * Runs problemsAtOffset on the semantic diagnostics of a source.
 * @param {string} src - The demo source.
 * @param {number} offset - The offset under the mouse.
 * @returns {Array<object>} The covering problems.
 */
function problemsIn(src, offset) {
  const {ts, services} = specService(src, 'code.ts');
  const diagnostics = services.getSemanticDiagnostics('code.ts');
  return problemsAtOffset(ts, diagnostics, offset);
}
// We want: the mouse on the squiggled name to find the checker's problem
// with its code and span, because the card explains that squiggle.
function testOffsetInsideSpanFindsProblem() {
  const offset = wrongSource.indexOf('wrong') + 2;
  const problems = problemsIn(wrongSource, offset);
  const [problem] = problems;
  return (
    problems.length === 1 &&
    problem.code === 2322 &&
    problem.start === wrongSource.indexOf('wrong') &&
    problem.length === 'wrong'.length
  );
}
// We want: the offset just past the span to find nothing, because the span
// end is exclusive like every TypeScript text span.
function testOffsetPastSpanFindsNothing() {
  const offset = wrongSource.indexOf('wrong') + 'wrong'.length;
  return problemsIn(wrongSource, offset).length === 0;
}
// We want: a diagnostic of length zero to cover the offset it starts at,
// because otherwise an error at a missing token could never be explained.
function testEmptySpanCoversItsStart() {
  const diagnostic = {start: 4, length: 0, code: 1005, messageText: "';' expected."};
  const ts = {flattenDiagnosticMessageText: (text) => text};
  const atStart = problemsAtOffset(ts, [diagnostic], 4);
  const after = problemsAtOffset(ts, [diagnostic], 5);
  return atStart.length === 1 && after.length === 0;
}
export const tests = [
  testOffsetInsideSpanFindsProblem,
  testOffsetPastSpanFindsNothing,
  testEmptySpanCoversItsStart,
];
