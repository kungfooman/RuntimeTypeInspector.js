import {matchesTemplate } from './matchesTemplate.js';
import {templatePatterns} from './templatePatterns.js';
/**
 * @param {*} value - The actual value that we need to validate.
 * @param {object} expect - The supposed type information of said value.
 * @param {string[]} expect.quasis - The literal chunks.
 * @param {import('./validateType.js').Type[]} expect.types - The interpolated types.
 * @param {string} loc - String like `BoundingBox#compute`
 * @param {string} name - Name of the argument
 * @param {boolean} critical - Only `false` for unions.
 * @param {console["warn"]} warn - Function to warn with.
 * @param {number} depth - The depth to detect recursion.
 * @returns {boolean} Boolean indicating if a type is correct.
 */
function validateTemplateLiteral(value, expect, loc, name, critical, warn, depth) {
  const patterns = templatePatterns(expect);
  if (typeof value === 'string' && patterns?.some((pattern) => matchesTemplate(pattern, value))) {
    return true;
  }
  warn(
    `Given value '${value}' doesn't satisfy template literal type.`,
    {
      loc,
      name,
      expect,
      patterns,
    },
  );
  return false;
}
export {validateTemplateLiteral};
