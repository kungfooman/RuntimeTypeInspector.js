/** @typedef {import('./enumEntries.js').EnumEntry} EnumEntry */
/**
 * Spells an enum as types. The enum itself accepts any number, as in
 * TypeScript where flags are combined (`Flags.A | Flags.B`), while string members
 * only accept themselves. Each member is a type of its own, `Status.New`.
 * @param {string} name - The enum name.
 * @param {EnumEntry[]} entries - The members with their values.
 * @param {boolean} isAddition - Whether an earlier declaration already named the enum.
 * @returns {string[]} The `@typedef` lines.
 * @example
 * enumTypeLines('E', [{name: 'A', value: 0}, {name: 'B', value: 'b'}], false);
 * // ['@typedef {number|"b"} E', '@typedef {0} E.A', '@typedef {"b"} E.B']
 */
function enumTypeLines(name, entries, isAddition) {
  const lines = [];
  if (!isAddition) {
    const strings = entries.filter(({value}) => typeof value === 'string');
    const union = strings.map(({value}) => JSON.stringify(value));
    if (strings.length < entries.length || !entries.length) {
      union.unshift('number');
    }
    lines.push(`@typedef {${union.join('|')}} ${name}`);
  }
  for (const entry of entries) {
    if (!/^[A-Za-z_$][\w$]*$/.test(entry.name)) {
      continue;
    }
    const type = entry.value === undefined ? 'number' : JSON.stringify(entry.value);
    lines.push(`@typedef {${type}} ${name}.${entry.name}`);
  }
  return lines.map((line) => line.replaceAll('*/', '*\\/'));
}
export {enumTypeLines};
