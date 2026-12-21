/**
 * Lets a pinned card move by its grip, the free space of its title bar,
 * so the heading and the buttons stay clickable.
 * @param {HTMLElement} box - The pinned card.
 * @param {HTMLElement} grip - The drag handle.
 * @returns {void} Nothing.
 * @example
 * dragByGrip(box, grip);
 * // pressing on grip, then moving the mouse by 10px, moves box by 10px
 */
export function dragByGrip(box, grip) {
  grip.onmousedown = (event) => {
    event.preventDefault();
    const startX = event.pageX - parseFloat(box.style.left);
    const startY = event.pageY - parseFloat(box.style.top);
    const move = (moved) => {
      box.style.left = moved.pageX - startX + 'px';
      box.style.top = moved.pageY - startY + 'px';
    };
    const drop = () => {
      document.removeEventListener('mousemove', move);
      document.removeEventListener('mouseup', drop);
    };
    document.addEventListener('mousemove', move);
    document.addEventListener('mouseup', drop);
  };
}
