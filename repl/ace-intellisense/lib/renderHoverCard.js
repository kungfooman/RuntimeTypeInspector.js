import {appendCardToken} from './appendCardToken.js';
import {dragByGrip} from './dragByGrip.js';
import {foldTokens} from './foldTokens.js';
/**
 * @typedef {object} HoverCardActions
 * @property {Function} onChange - Renders the card again after a state change.
 * @property {Function} onPin - Turns the hovered card into a pinned window.
 * @property {Function} [onDig] - Digs a clicked type name with a checker.
 * @property {Function} [onDigAt] - Digs the hovered spot by row and column.
 */
/**
 * Fills a card element from its state: a title bar, the Final Type folded
 * into the budget of its level, the Clicked Type when it reads differently,
 * the documentation and the problems under the mouse. Every fold opens in
 * place and the buttons escalate, pin or close. Names dig only when the
 * editor has a Type Explorer to dig into, so a plain editor shows them as
 * text. Every escalation level doubles the lines and widens the lines of
 * the budget, so a huge type opens up step by step.
 * @param {HTMLElement} box - The card element.
 * @param {object} card - The card state.
 * @param {HoverCardActions} actions - What the buttons and names do.
 * @returns {void} Nothing.
 * @example
 * renderHoverCard(box, card, {onChange: render, onPin: pin});
 * // box holds a title bar with a Pin button plus the card sections
 */
export function renderHoverCard(box, card, actions) {
  const {onChange, onPin, onDig, onDigAt} = actions;
  const button = (text, title, action) => {
    const element = document.createElement('button');
    element.className = 'hover-button';
    element.textContent = text;
    element.title = title;
    element.onclick = action;
    return element;
  };
  const headline = (text) => {
    const element = document.createElement('div');
    element.className = 'hover-headline';
    element.textContent = text;
    box.append(element);
  };
  box.replaceChildren();
  const {model} = card;
  const title = document.createElement('div');
  title.className = 'hover-title';
  const heading = document.createElement('span');
  if (model.heading === undefined) {
    heading.className = 'hover-heading';
    heading.textContent = 'problem';
  } else {
    heading.className = 'hover-heading';
    heading.textContent = model.heading.kind + ' ' + model.heading.name;
    if (onDigAt !== undefined) {
      heading.className = 'hover-heading dig-token';
      heading.onclick = () => {
        onDigAt(card.row, card.column);
      };
    }
  }
  const grip = document.createElement('span');
  grip.className = 'hover-grip';
  title.append(heading, grip);
  const budget = {lines: 8 * 2 ** card.level, width: 56 + 40 * card.level};
  const shown = foldTokens(model.finalTokens, budget, card.opened);
  const folded = shown.some((token) => token.fold !== undefined);
  if (card.level > 0) {
    title.append(button('-', 'Show less', () => {
      card.level--;
      onChange();
    }));
  }
  if (folded) {
    title.append(button('+', 'Show more of every fold', () => {
      card.level++;
      onChange();
    }));
  }
  if (card.pinned) {
    title.append(button('x', 'Close', () => {
      document.body.removeChild(box);
    }));
    dragByGrip(box, grip);
  } else {
    title.append(button('Pin', 'Keep this card open as a window', () => {
      onPin(card);
    }));
  }
  box.append(title);
  if (shown.length > 0) {
    headline('Final Type');
    const final = document.createElement('pre');
    final.className = 'hover-final';
    shown.forEach((token) => {
      appendCardToken(final, token, card, onChange, onDig);
    });
    box.append(final);
  }
  if (model.clicked !== undefined) {
    headline('Clicked Type');
    const clicked = document.createElement('pre');
    clicked.className = 'hover-clicked';
    if (onDigAt === undefined) {
      clicked.textContent = model.clicked;
    } else {
      const link = document.createElement('span');
      link.className = 'dig-token dig-token-type';
      link.textContent = model.clicked;
      link.onclick = () => {
        onDigAt(card.row, card.column);
      };
      clicked.append(link);
    }
    box.append(clicked);
  }
  if (model.docs !== '' || model.tags.length > 0) {
    headline('Docs');
    const docs = document.createElement('div');
    docs.className = 'hover-docs';
    docs.textContent = model.docs;
    model.tags.forEach((tag) => {
      const line = document.createElement('div');
      line.className = 'hover-tag';
      line.textContent = '@' + tag.name + ' ' + tag.text;
      docs.append(line);
    });
    box.append(docs);
  }
  if (model.problems.length > 0) {
    headline('Problem');
    model.problems.forEach((problem) => {
      const line = document.createElement('div');
      line.className = 'hover-problem';
      line.textContent = 'TS' + problem.code + ': ' + problem.message;
      box.append(line);
    });
  }
}
