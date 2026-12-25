import {shapeOfKeys   } from './shapeOfKeys.js';
import {withQuotedKeys} from './withQuotedKeys.js';
import {classes, classVersion} from "./registerClass.js";
import {typedefs, typedefVersion} from "./registerTypedef.js";
import {registeredNameOf} from "./registeredNameOf.js";
import {deepFreeze      } from "./deepFreeze.js";
// Prototype enumeration is the expensive bit: once per constructor for its
// lifetime, never in a validation hot path. Harvested shapes (transpiled
// classes) never touch this map.
const methodShapes = new WeakMap();
// Arrays and typed arrays take any number as key.
const typedArrayPrototype = Object.getPrototypeOf(Uint8Array.prototype);
const {
  indexSignatures: listSignatures,
} = shapeOfKeys([{
  atomType: 'number',
}], () => 'any');
// Merged class shapes by registered name: the merge walks the constructor
// chain and copies every level's properties, so without memoization a
// mapped type over a 150-key component re-derives the same shape per key
// (and per validation). Entries carry the registry versions they were
// derived under plus the head constructor identity, so re-registration
// recomputes instead of serving stale shapes. Frozen once: validation is
// read-only over expects, and freezing here removes the per-call deepFreeze
// of freshly built shapes. Keyed by name (not constructor) so subclass and
// base entries stay distinct; the map is bounded by distinct class names,
// and the class registry itself pins every constructor anyway, so this adds
// no new retention beyond what registration already holds.
const mergedShapes = new Map();
/**
 * Builds a shape from the prototype chain: methods as `Function`,
 * getter/setter pairs as writable `any`, getter-only as readonly `any`.
 * Only used for classes without a harvested shape.
 * @param {Function} ctor - Constructor whose chain to read.
 * @returns {object} Object shape with a properties map.
 */
function prototypeShape(ctor) {
  let shape = methodShapes.get(ctor);
  if (!shape) {
    const properties = {};
    let proto = ctor.prototype;
    let isList = false;
    const seen = new Set();
    while (proto && proto !== Object.prototype && !seen.has(proto)) {
      seen.add(proto);
      isList = proto === Array.prototype || proto === typedArrayPrototype;
      for (const key of Object.getOwnPropertyNames(proto)) {
        if (key === 'constructor' || key in properties) {
          continue;
        }
        const desc = Object.getOwnPropertyDescriptor(proto, key);
        if (!desc) {
          continue;
        }
        if (typeof desc.value === 'function') {
          properties[key] = 'Function';
        } else if (desc.get || desc.set) {
          properties[key] = desc.get && !desc.set ? {
            type: 'any',
            readonly: true,
          } : 'any';
        } else if ('value' in desc) {
          properties[key] = 'any';
        }
      }
      proto = Object.getPrototypeOf(proto);
    }
    shape = {
      type: 'object',
      properties,
      ...isList ? {
        indexSignatures: listSignatures,
      } : {},
    };
    methodShapes.set(ctor, shape);
  }
  return shape;
}
/**
 * Merges the harvested shapes up the constructor chain, base first so the
 * subclass wins. Levels without a harvested shape contribute their
 * prototype members (methods, accessors) instead.
 * @param {string} name - Registered class name.
 * @returns {object} Merged object shape with a properties map.
 */
function mergedClassShape(name) {
  const head = classes[name];
  const cached = mergedShapes.get(name);
  const fresh = cached && cached.classV === classVersion && cached.typedefV === typedefVersion;
  if (fresh && cached.head === head) {
    return cached.shape;
  }
  const properties = {};
  /** @type {string[]} */
  const quotedKeys = [];
  let ctor = head;
  const seen = new Set();
  const chain = [];
  while (ctor && typeof ctor === 'function' && !seen.has(ctor)) {
    seen.add(ctor);
    chain.push(ctor);
    const proto = Object.getPrototypeOf(ctor);
    if (!proto || proto === Function.prototype || proto === Function || proto === Object) {
      break;
    }
    ctor = proto;
  }
  for (let i = chain.length - 1; i >= 0; i--) {
    const shapeName = registeredNameOf(chain[i]);
    const harvested = shapeName && typedefs[shapeName];
    if (harvested && harvested.type === 'object' && harvested.properties) {
      Object.assign(properties, harvested.properties);
      quotedKeys.push(...harvested.quotedKeys ?? []);
    } else {
      Object.assign(properties, prototypeShape(chain[i]).properties);
    }
  }
  const {indexSignatures} = chain.length ? prototypeShape(chain[0]) : {};
  const shape = deepFreeze(withQuotedKeys({
    type: 'object',
    properties,
    indexSignatures,
  }, quotedKeys));
  mergedShapes.set(name, {
    classV: classVersion,
    typedefV: typedefVersion,
    head,
    shape,
  });
  return shape;
}
export {mergedClassShape, prototypeShape};
