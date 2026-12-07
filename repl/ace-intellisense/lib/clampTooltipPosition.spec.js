import {clampTooltipPosition} from './clampTooltipPosition.js';
// We want: the documented example to hold, because the JSDoc promises it.
function testDocumentedExample() {
  const position = clampTooltipPosition(10, 20, 100, 50, 800, 600, 5);
  return position.left === 15 && position.top === 25;
}
// We want: a tooltip near the right edge to flip left, because it must never
// leave the viewport when the cursor sits at the margin.
function testRightEdgeFlipsLeft() {
  const position = clampTooltipPosition(750, 20, 100, 50, 800, 600, 5);
  return position.left === 645 && position.top === 25;
}
// We want: a tooltip near the bottom to flip up, because the diagnostic hover
// shares this placement on the last editor lines.
function testBottomEdgeFlipsUp() {
  const position = clampTooltipPosition(10, 580, 100, 50, 800, 600, 5);
  return position.left === 15 && position.top === 525;
}
// We want: a tiny viewport to clamp at zero, because flipping can still
// overshoot when the tooltip is wider than the window.
function testTinyViewportClampsAtZero() {
  const position = clampTooltipPosition(10, 10, 500, 500, 100, 100, 5);
  return position.left === 0 && position.top === 0;
}
const tests = [
  testDocumentedExample,
  testRightEdgeFlipsLeft,
  testBottomEdgeFlipsUp,
  testTinyViewportClampsAtZero,
];
export {tests};
