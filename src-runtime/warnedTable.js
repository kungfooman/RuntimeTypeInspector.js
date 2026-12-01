import {Table, Tr} from './jsx.js';
import {createTableHead} from './createTableHead.js';
/**
 * Builds the (empty) error table: a header row only, rows stream in
 * via `addError` and settle into place via `reorderWarnedRows`. Returns
 * null outside a DOM, so node harnesses skip panel construction.
 * @returns {*} The table node, or null.
 * @example
 * createTable(); // null outside a DOM
 */
function createTable() {
  if (typeof document === 'undefined') {
    return null;
  }
  const descs = ['Hide', 'Debug', 'Hits', 'Loc', 'Name', 'Expect', 'Value', 'Message', 'Inspect'];
  return Table(
    {
      className: 'rti-errors-table',
    },
    Tr({}, ...descs.map(createTableHead)),
  );
}
export {createTable};
