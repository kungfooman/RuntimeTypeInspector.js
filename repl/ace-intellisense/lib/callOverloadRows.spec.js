import {callOverloadRows} from './callOverloadRows.js';
import {callShapeTree} from './callShapeTree.js';
import {callExpressionAtCallee} from './callExpressionAtCallee.js';
import {specService} from '../spec-program.js';
const overloads = `function draw(kind: "point", x: number, y: number): [number, number];
function draw(kind: "line", a: number, b: number, c: number): [number, number, number];
function draw(kind: string, ...rest: number[]): number[] { return rest; }
`;
// We want: an overloaded call to offer one row per candidate, because the
// resolved signature picks silently and the dig must show every contender.
function testOverloadedCallOffersOneRowPerCandidate() {
  const src = overloads + `const D1 = draw("point", 1, 2);`;
  const {ts, checker, sourceFile} = specService(src);
  const call = callExpressionAtCallee(ts, sourceFile, src.indexOf('draw("point", 1, 2)'));
  /** @type {Array<import('typescript').Signature>} */
  const tried = [];
  const signature = call === undefined ? undefined : checker.getResolvedSignature(call, tried);
  const rows = call === undefined ? [] : callOverloadRows(ts, checker, call, tried);
  const carried = rows.length === 2 && rows[0].rows !== undefined ? rows[0].rows : [];
  const carriedSecond = rows.length === 2 && rows[1].rows !== undefined ? rows[1].rows : [];
  const direct = call === undefined || signature === undefined ? [] : callShapeTree(ts, checker, call, signature);
  const same = (left, right) => left.map(row => row.label).join('|') === right.map(row => row.label).join('|');
  return signature !== undefined && rows.length === 2 && rows.every(row => row.kind === 'overload') && rows[0].label.includes('(kind: "point"') && rows[1].label.includes('(kind: "line"') && rows[0].header === rows[0].label && same(carried, direct) && same(carried, carriedSecond) === false;
}
// We want: a plain call to offer its single candidate, because the helper
// lists what the checker tried and the editor alone decides when to ask.
function testPlainCallOffersSingleCandidate() {
  const src = `function line(a, b) { return [a, b]; }\nconst L = line(1, 2);`;
  const {ts, checker, sourceFile} = specService(src);
  const call = callExpressionAtCallee(ts, sourceFile, src.indexOf('line(1, 2)'));
  /** @type {Array<import('typescript').Signature>} */
  const tried = [];
  const signature = call === undefined ? undefined : checker.getResolvedSignature(call, tried);
  const rows = call === undefined ? [] : callOverloadRows(ts, checker, call, tried);
  return signature !== undefined && tried.length === 1 && rows.length === 1 && rows[0].kind === 'overload' && rows[0].rows !== undefined && rows[0].rows.length === 3;
}
// We want: each overload row to carry its declaration boxes, because the
// call header renders boxes instead of dead text and every part must click.
function testOverloadRowsCarryDeclarationBoxes() {
  const src = overloads + `const D1 = draw("point", 1, 2);`;
  const {ts, checker, sourceFile} = specService(src);
  const call = callExpressionAtCallee(ts, sourceFile, src.indexOf('draw("point", 1, 2)'));
  /** @type {Array<import('typescript').Signature>} */
  const tried = [];
  if (call !== undefined) {
    checker.getResolvedSignature(call, tried);
  }
  const rows = call === undefined ? [] : callOverloadRows(ts, checker, call, tried);
  const first = rows.length === 2 ? rows[0].boxes : undefined;
  const flat = first === undefined ? '' : first.map((token) => token.text).join('');
  return first !== undefined && first.length > 0 && flat.includes('(kind: "point"');
}
const tests = [
  testOverloadedCallOffersOneRowPerCandidate,
  testPlainCallOffersSingleCandidate,
  testOverloadRowsCarryDeclarationBoxes,
];
export {tests};
