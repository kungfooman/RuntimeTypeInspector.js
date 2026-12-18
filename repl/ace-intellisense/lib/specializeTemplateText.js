/**
 * @typedef {object} TemplateScope
 * @property {Array<{name: string}>} params - The enclosing view parameters.
 * @property {Array<string>} args - The live argument texts, positionally.
 */
/**
 * Fills a template spelling with the enclosing inputs, because clicking
 * `hello ${Name}` in the Greet preview should evaluate to "hello Bob"
 * when the view binds Name: the declaration alone leaves every placeholder
 * bare, while the text plus the live arguments already name the answer.
 * Every placeholder must resolve to a written value, so a bare parameter,
 * a blank input, a nested template spelling, or a missing binding leaves
 * the template unresolved instead of probing something half-bound.
 * @param {string} text - The written template spelling.
 * @param {TemplateScope|undefined} scope - The enclosing view parameters with live values.
 * @returns {string|undefined} The specialized spelling, if every placeholder resolved.
 * @example
 * specializeTemplateText('`hello ${Name}`', greetScope); // returns '`hello ${("Bob")}`'
 * @example
 * specializeTemplateText('`hello ${Name}`', undefined); // returns undefined
 */
export function specializeTemplateText(text, scope) {
  if (scope === undefined) {
    return undefined;
  }
  const names = [];
  text.replace(/\$\{([^{}]*)\}/g, (match, name) => {
    names.push(name.trim());
    return match;
  });
  if (names.length === 0) {
    return undefined;
  }
  let specialized = text;
  for (const name of names) {
    const index = scope.params.findIndex((param) => param.name === name);
    if (index === -1) {
      return undefined;
    }
    const value = scope.args[index];
    if (value === undefined || value === '') {
      return undefined;
    }
    if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(value) && scope.params.some((param) => param.name === value)) {
      return undefined;
    }
    if (value.includes('`') || value.includes('${')) {
      return undefined;
    }
    const pattern = new RegExp('\\$\\{\\s*' + name + '\\s*\\}', 'g');
    specialized = specialized.replace(pattern, '${(' + value + ')}');
  }
  return specialized;
}
