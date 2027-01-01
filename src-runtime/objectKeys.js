import {isNumericName} from './isNumericName.js';
/**
 * Keys of an object type the way `keyof` sees them. Properties are stored by
 * name, but a key written as a number is a number to `keyof`, so
 * `keyof {0: string}` admits `0` and not `'0'`. Quoted keys stay text.
 * @example
 * // input: {type: 'object', properties: {0: 'string', a: 'number'}}
 * objectKeys(expandType('{0: string, a: number}')); // [0, 'a']
 * @example
 * // input: {type: 'object', properties: {0: 'string'}, quotedKeys: ['0']}
 * objectKeys(expandType("{'0': string}")); // ['0']
 * @param {*} shape - The object type.
 * @returns {(string|number)[]} The keys, numbers where numbers were written.
 */
function objectKeys(shape) {
  const {
    properties,
    quotedKeys,
  } = shape;
  return Object.keys(properties ?? {}).map((name) => {
    const isText = !isNumericName(name) || quotedKeys?.includes(name);
    return isText ? name : Number(name);
  });
}
export {objectKeys};
