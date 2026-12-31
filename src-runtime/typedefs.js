/**
 * Every registered typedef by name. `registerTypedef` fills it. It is a module
 * of its own, because `registerClass` reads it too, and the two registries
 * must not import each other.
 * @type {Record<string, string|object>}
 */
const typedefs = {};
export {typedefs};
