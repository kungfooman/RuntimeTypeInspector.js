import {argumentIndexAtOffset} from './argumentIndexAtOffset.js';
import {enclosingCallExpression} from './enclosingCallExpression.js';
import {specService} from '../spec-program.js';
function callForMarker(src, marker) {
  const {ts, sourceFile} = specService(src);
  const call = enclosingCallExpression(ts, sourceFile, src.indexOf(marker));
  return {ts, call};
}
// We want: each argument to report its own index, because the call dig
// highlights the check row of the argument under the cursor.
function testArgumentsReportTheirIndex() {
  const src = `function line(a, b, c) { return [a, b, c]; }\nconst L = line(10, 20, 30);`;
  const {call} = callForMarker(src, 'line(10, 20, 30)');
  return call !== undefined && argumentIndexAtOffset(call, src.indexOf('10, 20')) === 0 && argumentIndexAtOffset(call, src.indexOf('20, 30')) === 1 && argumentIndexAtOffset(call, src.indexOf('30)')) === 2;
}
// We want: the callee to report nothing, because a click on the name opens
// the call without highlighting any single argument.
function testCalleeReportsNothing() {
  const src = `function line(a) { return a; }\nconst L = line(1);`;
  const {call} = callForMarker(src, 'line(1)');
  return call !== undefined && argumentIndexAtOffset(call, src.indexOf('line(1)')) === undefined;
}
// We want: the gap between arguments to report nothing, because a click on
// a comma belongs to no argument and must not highlight one by accident.
function testGapBetweenArgumentsReportsNothing() {
  const src = `function line(a, b) { return [a, b]; }\nconst L = line(1, 2);`;
  const {call} = callForMarker(src, 'line(1, 2)');
  return call !== undefined && argumentIndexAtOffset(call, src.indexOf(', 2')) === undefined;
}
const tests = [
  testArgumentsReportTheirIndex,
  testCalleeReportsNothing,
  testGapBetweenArgumentsReportsNothing,
];
export {tests};
