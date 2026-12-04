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
 * @example
 * heritageBases('interface ListOf<TItem extends Item> extends List {\n}').join(',');
 * // 'List'
 */
function heritageBases(slice) {
  if (!/^\s*(?:export\s+)?(?:declare\s+)?interface\s/u.test(slice)) {
    return [];
  }
  const open = slice.indexOf('{');
  const head = open === -1 ? slice : slice.slice(0, open);
  // The heritage `extends` sits at type-argument depth zero: a constraint
  // `extends` inside the parameter list (`<T extends Element>`) nests and
  // must not match, or the constraint target would harvest as a parent
  // while the real parent stays home.
  const isHeritageAt = (index) => {
    if (!head.startsWith('extends', index)) {
      return false;
    }
    const before = index === 0 ? ' ' : head[index - 1];
    if (/[\w$]/u.test(before)) {
      return false;
    }
    const after = head[index + 'extends'.length];
    return after !== undefined && /\s/u.test(after);
  };
  let angleDepth = 0;
  let at = -1;
  for (let index = 0; index < head.length; index++) {
    const char = head[index];
    if (char === '<') {
      angleDepth++;
    } else if (char === '>') {
      angleDepth--;
    } else if (angleDepth === 0 && char === 'e' && isHeritageAt(index)) {
      at = index;
      break;
    }
  }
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
