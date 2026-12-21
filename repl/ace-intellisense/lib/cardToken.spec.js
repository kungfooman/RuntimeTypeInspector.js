import {dump, installFakeBrowser} from '../../../src-unittest/index.js';
import {appendCardToken} from './appendCardToken.js';
/**
 * Builds a fresh card state with no folds opened yet.
 * @returns {{checker: string, opened: Set<string>}} The card state.
 */
function freshCard() {
  return {checker: 'the checker', opened: new Set()};
}
// We want: a type name to become a dig link that hands the token and the
// card's checker to the dig handler, because the card's types come from
// that checker and digging them with another one would lose them.
function testLinkDigsWithCardChecker() {
  const restore = installFakeBrowser();
  try {
    const parent = document.createElement('pre');
    const card = freshCard();
    const token = {text: 'Todo', link: 'type', type: {}};
    const dug = [];
    appendCardToken(parent, token, card, () => {}, (...args) => dug.push(args));
    const [link] = parent.children;
    link.onclick();
    return (
      link.className === 'dig-token dig-token-type' &&
      dug.length === 1 &&
      dug[0][0] === token &&
      dug[0][1] === 'the checker'
    );
  } finally {
    restore();
  }
}
// We want: the same name to stay plain text without a dig handler, because
// an editor with no Type Explorer must not show links that do nothing.
function testNoDigHandlerKeepsText() {
  const restore = installFakeBrowser();
  try {
    const parent = document.createElement('pre');
    const token = {text: 'Todo', link: 'type', type: {}};
    appendCardToken(parent, token, freshCard(), () => {});
    const [child] = parent.children;
    return child.className === undefined && dump(parent) === 'Todo';
  } finally {
    restore();
  }
}
// We want: clicking a fold to record it as opened and render again, because
// the fold opens in place by the next render reading the opened set.
function testFoldOpensAndRerenders() {
  const restore = installFakeBrowser();
  try {
    const parent = document.createElement('pre');
    const card = freshCard();
    let renders = 0;
    appendCardToken(parent, {text: '...', fold: 'f1'}, card, () => renders++);
    const [fold] = parent.children;
    fold.onclick();
    return fold.className === 'hover-fold' && card.opened.has('f1') && renders === 1;
  } finally {
    restore();
  }
}
// We want: a token with parts to append every part in order, because a
// compound token is only a grouping and has no text of its own.
function testPartsAppendInOrder() {
  const restore = installFakeBrowser();
  try {
    const parent = document.createElement('pre');
    const token = {parts: [{text: 'Array'}, {text: '<'}, {text: 'string'}, {text: '>'}]};
    appendCardToken(parent, token, freshCard(), () => {});
    return parent.children.length === 4 && dump(parent) === 'Array<string>';
  } finally {
    restore();
  }
}
const tests = [
  testLinkDigsWithCardChecker,
  testNoDigHandlerKeepsText,
  testFoldOpensAndRerenders,
  testPartsAppendInOrder,
];
export {tests};
