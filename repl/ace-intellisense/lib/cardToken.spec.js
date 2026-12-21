import {dump, installFakeBrowser} from '../../../src-unittest/index.js';
import {cardToken} from './cardToken.js';
// We want: a type name to become a dig link that hands the token and the
// card's checker to the dig handler, because the card's types come from
// that checker and digging them with another one would lose them.
function testLinkDigsWithCardChecker() {
  const restore = installFakeBrowser();
  try {
    const token = {text: 'Todo', link: 'type', type: {}};
    const dug = [];
    const link = cardToken(token, 'the checker', () => {}, (...args) => dug.push(args));
    link.onclick();
    return (
      link.className === 'dig-token dig-token-type' &&
      dump(link) === 'Todo' &&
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
    const token = {text: 'Todo', link: 'type', type: {}};
    const built = cardToken(token, 'the checker', () => {});
    return built === 'Todo';
  } finally {
    restore();
  }
}
// We want: clicking a fold to report its key and nothing else, because the
// card owns which folds are open and re-folds its type from that.
function testFoldReportsItsKey() {
  const restore = installFakeBrowser();
  try {
    const keys = [];
    const fold = cardToken({text: '...2 more members', fold: 7}, 'the checker', (key) => keys.push(key));
    fold.onclick();
    return (
      fold.className === 'hover-fold' &&
      dump(fold) === '...2 more members' &&
      keys.length === 1 &&
      keys[0] === 7
    );
  } finally {
    restore();
  }
}
// We want: a token with parts to yield every part in order, because a
// compound token is only a grouping and has no text of its own.
function testPartsYieldInOrder() {
  const restore = installFakeBrowser();
  try {
    const token = {parts: [{text: 'Array'}, {text: '<'}, {text: 'string'}, {text: '>'}]};
    const parts = cardToken(token, 'the checker', () => {});
    return parts.length === 4 && parts.join('') === 'Array<string>';
  } finally {
    restore();
  }
}
const tests = [
  testLinkDigsWithCardChecker,
  testNoDigHandlerKeepsText,
  testFoldReportsItsKey,
  testPartsYieldInOrder,
];
export {tests};
