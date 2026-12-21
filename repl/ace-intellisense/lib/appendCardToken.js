/**
 * Appends one token of a hover card's type: a fold opens in place, a part
 * list recurses, and a name with a type becomes a link that digs it. Without
 * a dig handler, as in an editor that has no Type Explorer, every name stays
 * plain text, so nothing pretends to be clickable.
 * @param {HTMLElement} parent - The element receiving the token.
 * @param {object} token - The token from `foldTokens`.
 * @param {object} card - The card state, whose `opened` set records folds.
 * @param {Function} onChange - Renders the card again after a fold opens.
 * @param {Function} [onDig] - Digs a clicked name with the card's checker.
 * @returns {void} Nothing.
 * @example
 * appendCardToken(pre, {text: 'string'}, card, render);
 * // pre gains the text node 'string'
 */
export function appendCardToken(parent, token, card, onChange, onDig) {
  if (token.fold !== undefined) {
    const fold = document.createElement('span');
    fold.className = 'hover-fold';
    fold.textContent = token.text;
    fold.onclick = () => {
      card.opened.add(token.fold);
      onChange();
    };
    parent.append(fold);
    return;
  }
  if (token.parts !== undefined) {
    token.parts.forEach((part) => {
      appendCardToken(parent, part, card, onChange, onDig);
    });
    return;
  }
  if (token.link === undefined || token.type === undefined || onDig === undefined) {
    parent.append(document.createTextNode(token.text));
    return;
  }
  const link = document.createElement('span');
  link.className = 'dig-token dig-token-' + token.link;
  link.textContent = token.text;
  link.onclick = () => {
    onDig(token, card.checker);
  };
  parent.append(link);
}
