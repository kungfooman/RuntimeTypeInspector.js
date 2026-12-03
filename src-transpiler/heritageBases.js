/**
 * Base names from an interface slice's `extends` clause: top-level
 * comma split (generic arguments nest, so a flat split would cut
 * `Foo<A, B>` apart), then the leading identifier of each part.
 * `interface EventMap extends A, B<C>` yields `['A', 'B']`. Non-interface
 * slices yield nothing: a conditional `A extends B ? C : D` in a type
 * alias is not heritage.
 * @param {string} slice - The declaration slice.
 * @returns {string[]} The heritage base names.
 * @example
 * heritageBases('interface EventMap extends A, B<C> {\n}').join(',');
 * // 'A,B'
 */
function heritageBases(slice) {
  if (!/^\s*(?:export\s+)?(?:declare\s+)?interface\s/u.test(slice)) {
    return [];
  }
  const open = slice.indexOf('{');
  const head = open === -1 ? slice : slice.slice(0, open);
  const at = head.search(/extends\s/);
  if (at === -1) {
    return [];
  }
  const clause = head.slice(at + 'extends'.length);
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < clause.length; index++) {
    const char = clause[index];
    if (char === '<' || char === '(' || char === '[' || char === '{') {
      depth++;
    } else if (char === '>' || char === ')' || char === ']' || char === '}') {
      depth--;
    } else if (char === ',' && depth === 0) {
      parts.push(clause.slice(start, index));
      start = index + 1;
    }
  }
  parts.push(clause.slice(start));
  const bases = [];
  for (const part of parts) {
    const base = /^(\w+)/u.exec(part.trim());
    if (base !== null) {
      bases.push(base[1]);
    }
  }
  return bases;
}
export {heritageBases};
