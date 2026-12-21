import {Button, Div, Pre, Span} from '@runtime-type-inspector/runtime';
import {cardToken} from './cardToken.js';
import {dragByGrip} from './dragByGrip.js';
import {foldTokens} from './foldTokens.js';
/**
 * @typedef {object} HoverCardData
 * @property {object} model - The card model from `hoverCard`.
 * @property {object} checker - The checker the model's types came from.
 * @property {number} row - The row of the hovered spot.
 * @property {number} column - The column of the hovered spot.
 */
/**
 * @typedef {object} HoverCardActions
 * @property {Function} onPin - Turns the hovered card into a pinned window.
 * @property {Function} [onDig] - Digs a clicked type name with a checker.
 * @property {Function} [onDigAt] - Digs the hovered spot by row and column.
 * @property {Function} [onResize] - Called after a fold or level changed the card size.
 */
/**
 * Fills a card element for a hovered spot: a title bar, the Final Type
 * folded into the budget of its level, the Clicked Type when it reads
 * differently, the documentation and the problems under the mouse. The card
 * element itself is the only place its view state lives: `data-level`
 * holds the escalation level, `data-opened` the JSON list of opened folds
 * and the `hover-pinned` class marks a window. Opening a fold or changing
 * the level reads them back, writes the new value and re-folds the Final
 * Type and the title buttons in place. Names dig only when the editor has
 * a Type Explorer to dig into, so a plain editor shows them as text. Every
 * escalation level doubles the lines and widens the lines of the budget,
 * so a huge type opens up step by step.
 * @param {HTMLElement} box - The card element.
 * @param {HoverCardData} card - What the card shows.
 * @param {HoverCardActions} actions - What the buttons and names do.
 * @returns {void} Nothing.
 * @example
 * renderHoverCard(tooltip, {model, checker, row: 1, column: 6}, {onPin: pin});
 * // tooltip holds a title bar with a Pin button plus the card sections
 */
export function renderHoverCard(box, card, actions) {
  const {onPin, onDig, onDigAt, onResize} = actions;
  const {model, checker} = card;
  const pinned = box.classList.contains('hover-pinned');
  const level = () => Number(box.dataset.level ?? '0');
  const opened = () => JSON.parse(box.dataset.opened ?? '[]');
  const button = (text, title, onclick) => {
    return Button({className: 'hover-button', title, onclick}, text);
  };
  const headline = (text) => Div({className: 'hover-headline'}, text);
  let heading = Span({className: 'hover-heading'}, 'problem');
  if (model.heading !== undefined) {
    const name = model.heading.kind + ' ' + model.heading.name;
    heading = Span({className: 'hover-heading'}, name);
    if (onDigAt !== undefined) {
      const digHere = () => onDigAt(card.row, card.column);
      heading = Span({className: 'hover-heading dig-token', onclick: digHere}, name);
    }
  }
  const grip = Span({className: 'hover-grip'});
  const title = Div({className: 'hover-title'});
  const final = Pre({className: 'hover-final'});
  const less = button('-', 'Show less', () => escalate(-1));
  const more = button('+', 'Show more of every fold', () => escalate(1));
  const close = button('x', 'Close', () => box.remove());
  const pin = button('Pin', 'Keep this card open as a window', () => onPin(card));
  // Re-folds the Final Type from the level and folds the card element
  // holds, and offers exactly the buttons that still change something.
  function refold() {
    const budget = {lines: 8 * 2 ** level(), width: 56 + 40 * level()};
    const shown = foldTokens(model.finalTokens, budget, new Set(opened()));
    const nodes = shown.map((token) => cardToken(token, checker, openFold, onDig));
    final.replaceChildren(...nodes.flat(Infinity));
    const folded = shown.some((token) => token.fold !== undefined);
    const buttons = [heading, grip];
    if (level() > 0) {
      buttons.push(less);
    }
    if (folded) {
      buttons.push(more);
    }
    buttons.push(pinned ? close : pin);
    title.replaceChildren(...buttons);
    if (onResize !== undefined) {
      onResize();
    }
  }
  function escalate(step) {
    box.dataset.level = String(level() + step);
    refold();
  }
  function openFold(key) {
    box.dataset.opened = JSON.stringify([...opened(), key]);
    refold();
  }
  const sections = [title];
  if (model.finalTokens.length > 0) {
    sections.push(headline('Final Type'), final);
  }
  if (model.clicked !== undefined) {
    let {clicked} = model;
    if (onDigAt !== undefined) {
      const digHere = () => onDigAt(card.row, card.column);
      clicked = Span({className: 'dig-token dig-token-type', onclick: digHere}, model.clicked);
    }
    sections.push(headline('Clicked Type'), Pre({className: 'hover-clicked'}, clicked));
  }
  if (model.docs !== '' || model.tags.length > 0) {
    const tags = model.tags.map((tag) => {
      return Div({className: 'hover-tag'}, '@' + tag.name + ' ' + tag.text);
    });
    sections.push(headline('Docs'), Div({className: 'hover-docs'}, model.docs, tags));
  }
  if (model.problems.length > 0) {
    const problems = model.problems.map((problem) => {
      return Div({className: 'hover-problem'}, 'TS' + problem.code + ': ' + problem.message);
    });
    sections.push(headline('Problem'), ...problems);
  }
  box.replaceChildren(...sections);
  if (pinned) {
    dragByGrip(box, grip);
  }
  refold();
}
