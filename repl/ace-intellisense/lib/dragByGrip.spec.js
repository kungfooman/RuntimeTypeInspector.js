import {installFakeBrowser} from '../../../src-unittest/index.js';
import {dragByGrip} from './dragByGrip.js';
/**
 * Presses the mouse on a grip at one page point, like a real mousedown.
 * @param {object} grip - The drag handle.
 * @param {number} pageX - The page x of the press.
 * @param {number} pageY - The page y of the press.
 * @returns {void} Nothing.
 */
function press(grip, pageX, pageY) {
  grip.onmousedown({preventDefault() {}, pageX, pageY});
}
// We want: a drag to move the box by exactly the mouse travel, because the
// grip keeps the offset between the press point and the box corner.
function testDragMovesBoxByMouseTravel() {
  const restore = installFakeBrowser();
  try {
    const box = document.createElement('div');
    const grip = document.createElement('span');
    box.style.left = '10px';
    box.style.top = '20px';
    dragByGrip(box, grip);
    press(grip, 100, 100);
    document.fire('mousemove', {pageX: 130, pageY: 90});
    return box.style.left === '40px' && box.style.top === '10px';
  } finally {
    restore();
  }
}
// We want: releasing the mouse to end the drag, because a card that keeps
// following the mouse after mouseup could never be put down.
function testMouseUpEndsDrag() {
  const restore = installFakeBrowser();
  try {
    const box = document.createElement('div');
    const grip = document.createElement('span');
    box.style.left = '0px';
    box.style.top = '0px';
    dragByGrip(box, grip);
    press(grip, 0, 0);
    document.fire('mouseup');
    document.fire('mousemove', {pageX: 50, pageY: 50});
    return box.style.left === '0px' && box.style.top === '0px';
  } finally {
    restore();
  }
}
const tests = [
  testDragMovesBoxByMouseTravel,
  testMouseUpEndsDrag,
];
export {tests};
