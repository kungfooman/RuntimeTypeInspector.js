
/**
 * Preallocated out-param scratch (`new Array(n)`, the earcut `sortBuf`
 * shape): holey until the callee fills it. RTI checks the array as it is
 * at entry, so holes fail here, while tsc accepts the same code
 * (`new Array(n)` is `any[]`). Deliberate divergence, same as the
 * sparse-array precedent (tower-hostile): a half-filled buffer escaping
 * to a reader is the NaN-poisoning shape the strictness exists for, and
 * no entry check can tell the two apart. Once dense, the buffer passes
 * silently: a filled array is just an array.
 * tsc --strict verdict: clean (no errors on this file).
 */

/**
 * @param {number} n - Slot count.
 * @param {object[]} dst - Scratch, filled densely by the loop below.
 */
function fill(n, dst) {
  if (!inspectType(n, "number", 'fill', 'n')) {
    youCanAddABreakpointHere();
  }
  if (!inspectType(dst, {
    "type": "array",
    "elementType": {
      "type": "object",
      "properties": {}
    },
    "optional": false
  }, 'fill', 'dst')) {
    youCanAddABreakpointHere();
  }
  for (let i = 0; i < n; i++) {
    dst[i] = {
      tag: i
    };
  }
}
registerClass(fill, 'fill');

/**
 * @param {object[]} dst - Dense buffer to share.
 * @returns {number} Shared length.
 */

function take(dst) {
  if (!inspectType(dst, {
    "type": "array",
    "elementType": {
      "type": "object",
      "properties": {}
    },
    "optional": false
  }, 'take', 'dst')) {
    youCanAddABreakpointHere();
  }
  return dst.length;
}
registerClass(take, 'take');

/**
 * @param {number} n - Slot count.
 * @returns {number} Shared length.
 */

function fillThenShare(n) {
  if (!inspectType(n, "number", 'fillThenShare', 'n')) {
    youCanAddABreakpointHere();
  }
  const buf = new Array(n);
  // Expected: RTI throws here (holes fail); tsc accepts (any[]).

  fill(n, buf);
  return take(buf);
}
registerClass(fillThenShare, 'fillThenShare');

/**
 * @param {number} n - Slot count.
 * @returns {number} Shared length.
 */

function fillHalfThenShare(n) {
  if (!inspectType(n, "number", 'fillHalfThenShare', 'n')) {
    youCanAddABreakpointHere();
  }
  const buf = new Array(n);
  for (let i = 0; i < validateDivision(n, 2, "fillHalfThenShare"); i++) {
    buf[i] = {
      tag: i
    };
  }
  // Expected: RTI throws here (first hole at index n / 2); tsc accepts.

  return take(buf);
}
registerClass(fillHalfThenShare, 'fillHalfThenShare');
fillThenShare(3);
fillHalfThenShare(4);
