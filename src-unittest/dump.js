import {FakeNode} from './FakeNode.js';
/**
 * Dumps all text reachable from a fake node: text nodes, text children and
 * stored `innerHTML` markup (where `DisplayAnything` writes). A fake node
 * keeps its `textContent` as a text child, so only foreign objects that
 * carry a plain `textContent` field add it on top.
 * @param {*} node - Fake node, text node or string.
 * @returns {string} Concatenated text.
 */
function dump(node) {
  if (node === undefined || node === null) {
    return '';
  }
  if (typeof node === 'string') {
    return node;
  }
  let out = node.text ?? '';
  if (!(node instanceof FakeNode) && typeof node.textContent === 'string') {
    out += node.textContent;
  }
  if (typeof node.html === 'string') {
    out += node.html;
  }
  for (const child of node.children ?? []) {
    out += dump(child);
  }
  return out;
}
export {dump};
