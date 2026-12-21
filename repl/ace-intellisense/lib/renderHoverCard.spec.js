import {dump, installFakeBrowser} from '../../../src-unittest/index.js';
import {allByClass} from '../editorDig.spec.js';
import {specService} from '../spec-program.js';
import {hoverCard} from './hoverCard.js';
import {renderHoverCard} from './renderHoverCard.js';
const isTitleSource = `type IsTitle<Key> = Key extends string ? true : false;
const isTitle: IsTitle<string> = true;`;
/**
 * Builds the card state of the isTitle hover through the real model, at the
 * spot the mouse would rest on.
 * @param {boolean} pinned - Whether the card is a pinned window.
 * @returns {object} The card state.
 */
function isTitleCard(pinned) {
  const {ts, services, checker, sourceFile} = specService(isTitleSource, 'code.ts');
  const offset = isTitleSource.indexOf('isTitle:');
  const info = services.getQuickInfoAtPosition('code.ts', offset);
  const model = hoverCard(ts, sourceFile, checker, info, offset, []);
  return {model, checker, row: 1, column: 6, level: 0, opened: new Set(), pinned};
}
// We want: a card without dig handlers to show the same sections with no
// dig link anywhere, because an editor without a Type Explorer has nothing
// a link could open.
function testNoHandlersRendersPlainCard() {
  const restore = installFakeBrowser();
  try {
    const box = document.createElement('div');
    renderHoverCard(box, isTitleCard(false), {onChange() {}, onPin() {}});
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
      onChange() {},
      onPin() {},
      onDig() {},
      onDigAt: (row, column) => spots.push([row, column]),
    };
    renderHoverCard(box, isTitleCard(false), actions);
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
    const card = isTitleCard(false);
    const pinnedCards = [];
    renderHoverCard(hovered, card, {onChange() {}, onPin: (pinnedCard) => pinnedCards.push(pinnedCard)});
    const pin = allByClass(hovered, 'hover-button').find((button) => button.textContent === 'Pin');
    pin.onclick();
    const window = document.createElement('div');
    document.body.append(window);
    renderHoverCard(window, isTitleCard(true), {onChange() {}, onPin() {}});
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
const tests = [
  testNoHandlersRendersPlainCard,
  testHeadingDigsHoveredSpot,
  testPinAndClose,
];
export {tests};
