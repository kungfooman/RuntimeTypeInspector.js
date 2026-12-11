/**
 * Clamps a tooltip position into the viewport, flipping to the other side of
 * the cursor when the tooltip would overflow, because both the type hover and
 * the diagnostic hover share this placement and must never leave the screen.
 * @param {number} mouseX - The cursor page x.
 * @param {number} mouseY - The cursor page y.
 * @param {number} tipWidth - The measured tooltip width.
 * @param {number} tipHeight - The measured tooltip height.
 * @param {number} viewWidth - The viewport width.
 * @param {number} viewHeight - The viewport height.
 * @param {number} margin - The gap between cursor and tooltip.
 * @returns {{left: number, top: number}} The clamped tooltip position.
 * @example
 * clampTooltipPosition(10, 20, 100, 50, 800, 600, 5);
 * // returns {left: 15, top: 25}
 */
export function clampTooltipPosition(mouseX, mouseY, tipWidth, tipHeight, viewWidth, viewHeight, margin) {
  let left = mouseX + margin;
  let top = mouseY + margin;
  if (left + tipWidth > viewWidth) {
    left = mouseX - tipWidth - margin;
  }
  if (top + tipHeight > viewHeight) {
    top = mouseY - tipHeight - margin;
  }
  if (left < 0) {
    left = 0;
  }
  if (top < 0) {
    top = 0;
  }
  return {left, top};
}
