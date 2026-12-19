/**
 * Tells whether a text span covers an offset, end exclusive. TypeScript quick
 * info also answers at the offset just past a name, so the space or bracket
 * right after a name would otherwise open the card of that name.
 * @param {{start: number, length: number}} span - The text span to test.
 * @param {number} offset - The character offset under the mouse.
 * @returns {boolean} True when the offset lies inside the span.
 * @example
 * spanCovers({start: 6, length: 3}, 8); // returns true
 * @example
 * spanCovers({start: 6, length: 3}, 9); // returns false, just past the name
 */
export function spanCovers(span, offset) {
  const {start, length} = span;
  return (
    offset >= start &&
    offset < start + length
  );
}
