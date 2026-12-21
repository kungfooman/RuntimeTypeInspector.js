import {dump, installFakeBrowser} from '../../../src-unittest/index.js';
import {allByClass} from '../editorDig.spec.js';
import {specService} from '../spec-program.js';
import {hoverCard} from './hoverCard.js';
import {renderHoverCard} from './renderHoverCard.js';
const isTitleSource = `type IsTitle<Key> = Key extends string ? true : false;
const isTitle: IsTitle<string> = true;`;
/**
 * Builds the card data of the isTitle hover through the real model, at the
 * spot the mouse would rest on.
 * @returns {object} The card data.
 */
function isTitleCard() {
  const {ts, services, checker, sourceFile} = specService(isTitleSource, 'code.ts');
  const offset = isTitleSource.indexOf('isTitle:');
  const info = services.getQuickInfoAtPosition('code.ts', offset);
  const model = hoverCard(ts, sourceFile, checker, info, offset, []);
  return {model, checker, row: 1, column: 6};
}
const nestedSource = `type Deep = {
  alpha: {one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8},
  beta: {one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8},
  gamma: {one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8},
  delta: {one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8},
  epsilon: {one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8},
  zeta: {one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8},
  eta: {one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8},
  theta: {one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8},
  iota: {one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8},
};
declare const deep: Deep;`;
/**
 * Builds the card data of a hover whose final type is too big for the
 * first level, so it starts folded.
 * @returns {object} The card data.
 */
function deepCard() {
  const {ts, services, checker, sourceFile} = specService(nestedSource, 'code.ts');
  const offset = nestedSource.indexOf('deep:');
  const info = services.getQuickInfoAtPosition('code.ts', offset);
  const model = hoverCard(ts, sourceFile, checker, info, offset, []);
  return {model, checker, row: 11, column: 14};
}
// We want: a card without dig handlers to show the same sections with no
// dig link anywhere, because an editor without a Type Explorer has nothing
// a link could open.
function testNoHandlersRendersPlainCard() {
  const restore = installFakeBrowser();
  try {
    const box = document.createElement('div');
    renderHoverCard(box, isTitleCard(), {onPin() {}});
    const [heading] = allByClass(box, 'hover-heading');
    const [clicked] = allByClass(box, 'hover-clicked');
    return (
      dump(heading) === 'const isTitle' &&
      dump(clicked) === 'IsTitle<string>' &&
      allByClass(box, 'dig-token').length === 0
    );
  } finally {
    restore();
  }
}
// We want: the heading to dig the hovered spot when the editor can dig,
// because the heading names what the mouse rested on.
function testHeadingDigsHoveredSpot() {
  const restore = installFakeBrowser();
  try {
    const box = document.createElement('div');
    const spots = [];
    const actions = {
      onPin() {},
      onDig() {},
      onDigAt: (row, column) => spots.push([row, column]),
    };
    renderHoverCard(box, isTitleCard(), actions);
    const [heading] = allByClass(box, 'hover-heading');
    heading.onclick();
    return (
      heading.className === 'hover-heading dig-token' &&
      spots.length === 1 &&
      spots[0][0] === 1 &&
      spots[0][1] === 6
    );
  } finally {
    restore();
  }
}
// We want: a hovered card to offer Pin and a pinned card to offer Close,
// because only the hovered card can become a window and only a window
// stays until it is closed.
function testPinAndClose() {
  const restore = installFakeBrowser();
  try {
    const hovered = document.createElement('div');
    const card = isTitleCard();
    const pinnedCards = [];
    renderHoverCard(hovered, card, {onPin: (pinnedCard) => pinnedCards.push(pinnedCard)});
    const pin = allByClass(hovered, 'hover-button').find((button) => button.textContent === 'Pin');
    pin.onclick();
    const window = document.createElement('div');
    window.className = 'hover-card hover-pinned';
    document.body.append(window);
    renderHoverCard(window, isTitleCard(), {onPin() {}});
    const close = allByClass(window, 'hover-button').find((button) => button.textContent === 'x');
    close.onclick();
    return (
      pinnedCards.length === 1 &&
      pinnedCards[0] === card &&
      document.body.children.includes(window) === false
    );
  } finally {
    restore();
  }
}
// We want: the plus button to write the next level into the card's
// data-level and re-fold in place, because the card element is the only
// place the level lives and a later click must read it back from there.
function testLevelLivesOnTheCard() {
  const restore = installFakeBrowser();
  try {
    const box = document.createElement('div');
    renderHoverCard(box, deepCard(), {onPin() {}});
    const [final] = allByClass(box, 'hover-final');
    const foldsBefore = allByClass(final, 'hover-fold').length;
    const more = allByClass(box, 'hover-button').find((button) => button.textContent === '+');
    more.onclick();
    const [refolded] = allByClass(box, 'hover-final');
    const less = allByClass(box, 'hover-button').find((button) => button.textContent === '-');
    return (
      foldsBefore > 0 &&
      box.dataset.level === '1' &&
      refolded === final &&
      allByClass(final, 'hover-fold').length < foldsBefore &&
      less !== undefined
    );
  } finally {
    restore();
  }
}
// We want: a card to start from the level and folds its element already
// holds, because a pinned window copies them from the hovered card and
// must show the same text the reader had escalated to.
function testCardReadsItsDataAttributes() {
  const restore = installFakeBrowser();
  try {
    const fresh = document.createElement('div');
    renderHoverCard(fresh, deepCard(), {onPin() {}});
    const escalated = document.createElement('div');
    escalated.dataset.level = '1';
    renderHoverCard(escalated, deepCard(), {onPin() {}});
    const [freshFinal] = allByClass(fresh, 'hover-final');
    const [escalatedFinal] = allByClass(escalated, 'hover-final');
    return dump(escalatedFinal).length > dump(freshFinal).length;
  } finally {
    restore();
  }
}
// We want: opening a fold to append its key to data-opened and fold the
// type again inside the same pre, because the opened folds live on the card
// and a fold opens in place instead of rebuilding the card.
function testFoldOpensInPlace() {
  const restore = installFakeBrowser();
  try {
    const box = document.createElement('div');
    renderHoverCard(box, deepCard(), {onPin() {}});
    const [final] = allByClass(box, 'hover-final');
    const before = dump(final);
    const [fold] = allByClass(final, 'hover-fold');
    fold.onclick();
    const opened = JSON.parse(box.dataset.opened);
    const [after] = allByClass(box, 'hover-final');
    return (
      opened.length === 1 &&
      after === final &&
      dump(final).length > before.length
    );
  } finally {
    restore();
  }
}
const tests = [
  testNoHandlersRendersPlainCard,
  testHeadingDigsHoveredSpot,
  testPinAndClose,
  testLevelLivesOnTheCard,
  testCardReadsItsDataAttributes,
  testFoldOpensInPlace,
];
export {tests};
