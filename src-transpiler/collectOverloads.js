/**
 * Hands overload signatures to the implementation that follows them, as its
 * `overloads`. The signatures themselves have no JavaScript counterpart, so
 * their comments move along as well.
 * @param {Record<string, any>[]} body - Statements of a block or members of a class.
 * @example
 * const {body} = parse('function f(a: 1): 1; function f(a) {}').program;
 * collectOverloads(body);
 * body[1].overloads.length; // 1
 */
function collectOverloads(body) {
  /** @type {Record<string, any>[]} */
  let pending = [];
  /** @type {Record<string, any>[]} */
  let comments = [];
  for (const statement of body) {
    const node = statement.declaration ?? statement;
    if (node.type === 'TSDeclareFunction' || node.type === 'TSDeclareMethod') {
      if (!node.declare && !node.abstract) {
        pending.push(node);
        comments.push(...statement.leadingComments ?? []);
      }
      continue;
    }
    if (pending.length && (node.body?.type === 'BlockStatement')) {
      node.overloads = pending;
      const own = statement.leadingComments ?? [];
      const moved = comments.filter((comment) => !own.includes(comment));
      statement.leadingComments = [...moved, ...own];
    }
    pending = [];
    comments = [];
  }
}
export {collectOverloads};
