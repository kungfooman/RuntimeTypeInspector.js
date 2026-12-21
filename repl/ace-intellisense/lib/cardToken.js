import {Span} from '@runtime-type-inspector/runtime';
/**
 * Builds one token of a hover card's type: a fold becomes a clickable
 * placeholder, a part list yields its parts, and a name with a type becomes
 * a link that digs it. Without a dig handler, as in an editor that has no
 * Type Explorer, every name stays plain text, so nothing pretends to be
 * clickable. The card itself keeps which folds are open, so a fold only
 * reports its key.
 * @param {object} token - The token from `foldTokens`.
 * @param {object} checker - The checker the card's types came from.
 * @param {Function} onFold - Opens the fold with the given key.
 * @param {Function} [onDig] - Digs a clicked name with the card's checker.
 * @returns {string|HTMLElement|Array<string|HTMLElement>} The text or nodes.
 * @example
 * cardToken({text: 'string'}, checker, openFold);
 * // returns 'string'
 * @example
 * cardToken({text: 'Todo', link: 'type', type}, checker, openFold, digToken);
 * // returns <span class="dig-token dig-token-type">Todo</span>
 */
export function cardToken(token, checker, onFold, onDig) {
  if (token.fold !== undefined) {
    return Span(
      {
        className: 'hover-fold',
        onclick: () => onFold(token.fold),
      },
      token.text,
    );
  }
  if (token.parts !== undefined) {
    return token.parts.map((part) => cardToken(part, checker, onFold, onDig));
  }
  if (token.link === undefined || token.type === undefined || onDig === undefined) {
    return token.text;
  }
  return Span(
    {
      className: 'dig-token dig-token-' + token.link,
      onclick: () => onDig(token, checker),
    },
    token.text,
  );
}
