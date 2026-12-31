import {customTypes      } from "./customTypes.js";
import {customValidations} from "./customValidations.js";
import {libraryTypes     } from "./libraryTypes.js";
import {options          } from "./options.js";
import {classes          } from "./registerClass.js";
import {typedefs         } from "./registerTypedef.js";
import "./lookupGlobalConstructor.js";
import {validateArray              } from "./validateArray.js";
import {validateArrayLike          } from "./validateArrayLike.js";
import {validateCondition          } from "./validateCondition.js";
import {validateIntersection       } from "./validateIntersection.js";
import {validateGlobalConstructor  } from "./validateGlobalConstructor.js";
import {validateIndexedAccess      } from "./validateIndexedAccess.js";
import {validateIArguments         } from "./validateIArguments.js";
import {validateKeyof              } from "./validateKeyof.js";
import {validateMap                } from "./validateMap.js";
import {validateMapping            } from "./validateMapping.js";
import {validateNull               } from "./validateNull.js";
import {validateNumber             } from "./validateNumber.js";
import {validateObject             } from "./validateObject.js";
import {validateBigint             } from "./validateBigint.js";
import {validateBoolean            } from "./validateBoolean.js";
import {validateString             } from "./validateString.js";
import {validateSymbol             } from "./validateSymbol.js";
import {validateUndefined          } from "./validateUndefined.js";
import {validateVoid               } from "./validateVoid.js";
import {validatePromise            } from "./validatePromise.js";
import {validateRecord             } from "./validateRecord.js";
import {validateReference          } from "./validateReference.js";
import {validateSet                } from "./validateSet.js";
import {validateTemplateLiteral    } from "./validateTemplateLiteral.js";
import {validateTuple              } from "./validateTuple.js";
import {validateTypeof             } from "./validateTypeof.js";
import {validateTypedef            } from "./validateTypedef.js";
import {validateUnion              } from "./validateUnion.js";
import {createTypeFromIndexedAccess} from "./createTypeFromIndexedAccess.js";
import {chainMatchesName           } from "./chainMatchesName.js";
import {globallyVisible            } from "./globallyVisible.js";
import {atomUnwrap                 } from "./atomUnwrap.js";
import {snapshotMatches            } from "./snapshotMatches.js";
import {validators                 } from "./validators.js";
import {installWalkTimers          } from "./plugin-walk-timers/installWalkTimers.js";
/**
 * Populates the dispatch table: every edge points outward from here, so the
 * module graph stays acyclic. Importing this module (or the package index)
 * guarantees a full table. Shorthand keys mirror the export names.
 */
Object.assign(
  validators,
  {
    validateType,
    validateCondition,
    validateObject,
    validateRecord,
    validateReference,
    validateMap,
    validateMapping,
    validateArray,
    validateIntersection,
    validateGlobalConstructor,
    validateIndexedAccess,
    validateIArguments,
    validateKeyof,
    validateUnion,
    validateSet,
    validateTemplateLiteral,
    validateTuple,
    validateTypeof,
    validateNumber,
    validatePromise,
    validateArrayLike,
    validateTypedef,
    createTypeFromIndexedAccess,
    validateString,
    validateBoolean,
    validateNull,
    validateUndefined,
    validateSymbol,
    validateBigint,
    validateVoid,
  },
);
/**
 * Walk timing is a table plugin, installed once the table is populated.
 * When stats are off at import (the consumer never opted in), install is
 * skipped, so the table holds the pure cores and a disabled timer costs
 * literally nothing per check. Enabling later via `setOptions` installs
 * then; each wrapper also gates on the flag at call time, so disabling
 * again costs one boolean read per check with no clock calls.
 */
if (options.checkStats) {
  installWalkTimers();
}
/**
 * @typedef {object} TypeObject
 * @property {string} type - Something like 'string', 'number', 'object', 'MeshInstance' etc.
 * @property {boolean} optional - Is it an optional argument?
 * @property {object} [properties] - Extra information for `expect.type === 'object'`.
 * @property {string} [key] - Extra information for `expect.type === 'record'`.
 * @property {any} [val] - Extra information for `expect.type === 'record'`, same
 * type as "expect".
 * @property {any[]} [elements] - Extra information for `expect.type === 'record'`, same
 * type as "expect".
 * @property {any[]} [elementType] - Extra information for array/class.
 * @property {any[]} [members] - Extra information for union.
 */
/**
 * @typedef {string|TypeObject} Type
 */
/**
 * @param {*} value - The actual value which we need to check.
 * @param {Type} expect - Expected type structure.
 * @param {string} loc - String like `BoundingBox#compute`
 * @param {string} name - Name of the argument.
 * @param {boolean} critical - Only false for unions.
 * @param {console["warn"]} warn - Function to warn with.
 * @param {number} depth - The depth to detect recursion.
 * @returns {boolean} Returns wether `value` is in the shape of `expect`.
 */
function validateType(value, expect, loc, name, critical = true, warn, depth) {
  if (depth > options.depthLimit) {
    // Too deep to look further, which says nothing about the value.
    return true;
  }
  if (!options.strictNullChecks && (value === null || value === undefined)) {
    return true;
  }
  if (!(expect instanceof Object)) {
    expect = {
      type: expect,
      optional: false,
    };
  }
  // Tagged annotated atoms (`{type: 'atom', atomType: T}`) unwrap to the
  // inner type with the occurrence flags merged in: a tree replacement
  // keeps its own shape, so the inner node must flow into validation.
  if (expect.type === 'atom') {
    return validateType(value, atomUnwrap(expect), loc, name, critical, warn, depth);
  }
  const {type, optional} = expect;
  if (type === undefined) {
    // No usable expectation (e.g. a reference whose instantiation failed):
    // fail closed like the unknown-type tail below instead of crashing on
    // the string reads further down.
    warn('unchecked', {value, expect, loc, name});
    return false;
  }
  if (optional) {
    if (value === undefined) {
      return true;
    }
    // Allow `null` for optional, because engine doesn't support strictNullChecks yet.
    if (value === null) {
      return true;
    }
  }
  const customCheck = customTypes[type];
  if (customCheck) {
    return customCheck(value);
  }
  if (typeof type === 'number' || typeof type === 'boolean') {
    const ret = value === type;
    if (!ret) {
      const what = typeof type;
      warn(`Expected literal ${what}.`, {value, expect});
    }
    return ret;
  }
  if (typeof value === 'number') {
    if (isNaN(value)) {
      warn("value is NaN");
      return false;
    }
    if (!isFinite(value)) {
      if (options.checkInfinity) {
        warn("value is +-infinite");
        return false;
      }
    }
  }
  for (const customValidation of customValidations) {
    /** @type {any[]} */
    const warnings = [];
    /** @type {typeof warn} */
    const pushWarning = (...args) => {
      warnings.push(...args);
    };
    const ret = customValidation(value, expect, loc, name, critical, pushWarning, depth + 1);
    if (!ret) {
      warn(`Custom validation failed due to:`, ...warnings);
      return false;
    }
  }
  if (typedefs[type] && !classes[type]) {
    // If a typedef is also a class, it's just a shorthand-typedef-class
    return validators.validateTypedef(value, expect, loc, name, critical, warn, depth + 1);
  }
  if (libraryTypes[type] && !classes[type]) {
    return libraryTypes[type](value);
  }
  switch (type) {
    case 'undefined': {
      return validators.validateUndefined(value, expect, loc, name, critical, warn, depth + 1);
    }
    case 'object':
      return validators.validateObject(value, expect, loc, name, critical, warn, depth + 1);
    case 'promise':
      return validators.validatePromise(value, expect, loc, name, critical, warn, depth + 1);
    case 'record':
      return validators.validateRecord(value, expect, loc, name, critical, warn, depth + 1);
    case 'reference':
      return validators.validateReference(value, expect, loc, name, critical, warn, depth + 1);
    case 'map':
      return validators.validateMap(value, expect, loc, name, critical, warn, depth + 1);
    case 'mapping':
      return validators.validateMapping(value, expect, loc, name, critical, warn, depth + 1);
    case 'array':
      return validators.validateArray(value, expect, loc, name, critical, warn, depth + 1);
    case 'intersection':
      return validators.validateIntersection(value, expect, loc, name, critical, warn, depth + 1);
    case 'condition':
      return validators.validateCondition(value, expect, loc, name, critical, warn, depth + 1);
    case 'indexedAccess':
      return validators.validateIndexedAccess(value, expect, loc, name, critical, warn, depth + 1);
    case 'keyof':
      return validators.validateKeyof(value, expect, loc, name, critical, warn, depth + 1);
    case 'union':
      return validators.validateUnion(value, expect, loc, name, critical, warn, depth + 1);
    case 'set':
      return validators.validateSet(value, expect, loc, name, critical, warn, depth + 1);
    case 'templateLiteral':
      return validators.validateTemplateLiteral(
        value,
        expect,
        loc,
        name,
        critical,
        warn,
        depth + 1,
      );
    case 'tuple':
      // Trigger: pc.app.scene.setSkybox([1, 2, 3]);
      return validators.validateTuple(value, expect, loc, name, critical, warn, depth + 1);
    case 'typeof':
      return validators.validateTypeof(value, expect, loc, name, critical, warn, depth + 1);
    case '*':
    case 'any':
    case 'unknown':
      return true;
    case 'never':
      warn('Expected never: no value validates.', {value});
      return false;
    case 'null': {
      return validators.validateNull(value, expect, loc, name, critical, warn, depth + 1);
    }
    case 'void': {
      return validators.validateVoid(value, expect, loc, name, critical, warn, depth + 1);
    }
    case 'symbol': {
      return validators.validateSymbol(value, expect, loc, name, critical, warn, depth + 1);
    }
    case 'bigint':
      return validators.validateBigint(value, expect, loc, name, critical, warn, depth + 1);
    case 'number':
      return validators.validateNumber(value, expect, loc, name, critical, warn, depth + 1);
    case 'string':
      return validators.validateString(value, expect, loc, name, critical, warn, depth + 1);
    case 'boolean': {
      return validators.validateBoolean(value, expect, loc, name, critical, warn, depth + 1);
    }
    case 'Function':
    case 'CallableFunction':
    case 'NewableFunction':
    case 'function':
    case 'new':
      return typeof value === 'function';
    case 'ObjectConstructor':
      return (
        value !== null &&
        value !== undefined &&
        typeof value.constructor === 'function'
      );
    case 'IArguments':
      return validators.validateIArguments(value, expect, loc, name, critical, warn, depth + 1);
    case 'ArrayBufferView':
      /**
       * @todo unit tests + TS Lib object like customObjects...
       * for e.g. different TS versions or environments
       */
      return ArrayBuffer.isView(value);
  }
  //if (value === null) {
  //  /** @todo Add unit-tests/asserts tests to make sure this never happens */
  //  console.warn('type !== null already, so this can only be false');
  //  return false;
  //} else
  // String names are a last resort: the transpiler emits identity (`ref`)
  // whenever the binding is visible, so a renamed runtime constructor is
  // already accepted before names are compared. An exact spelling match
  // here covers cross-realm duplicates and registered aliases only.
  const ctorName = value && value.constructor ? value.constructor.name : undefined;
  if (type[0] === '"' && type[type.length - 1] === '"') {
    const typeSlice = type.slice(1, -1);
    const ret = value === typeSlice;
    if (!ret) {
      warn(`Expected literal ${type}.`, {value, expect});
    }
    return ret;
  } else if (type[0] === "'" && type[type.length - 1] === "'") {
    const typeSlice = type.slice(1, -1);
    const ret = value === typeSlice;
    if (!ret) {
      warn(`Expected literal ${type}.`, {value, expect});
    }
    return ret;
  } else if (ctorName === type) {
    // Camera, Float32Array etc.
    return true;
  } else if (classes[type]) {
    // Inheritance check, allow Application for AppBase, allow Entity for GraphNode etc.
    if (value instanceof classes[type]) {
      return true;
    }
    // Tagged snapshots cross messaging as plain data: `instanceof` fails
    // because prototypes do not survive, so accept on the recorded
    // constructor name (same nominal rule `validateReference` uses).
    return snapshotMatches(value, type);
  }
  // Unregistered platform constructors resolve through the overridable
  // table (`globalThis`, then `window`, then the `globalThis.` prefix),
  // so blinding the lookup fails closed everywhere: no inline window
  // read may reopen what the table closed.
  if (validators.validateGlobalConstructor(value, expect, loc, name, critical, warn, depth)) {
    return true;
  }
  const isUserObject = typeof value === 'object' || typeof value === 'function';
  const chainNamesBase = typeof type === 'string' && value !== null && value !== undefined &&
    isUserObject && globallyVisible(type) === false && chainMatchesName(value, type);
  if (chainNamesBase) {
    // Old-style hierarchies (cannon.js `X.prototype = new Base()`) never
    // register their constructors, so neither the direct-name check nor
    // the registry branch can see them. The chain walk reads real
    // prototype links (forgeries fail: see chainMatchesName), so a
    // subclass still satisfies its JSDoc base spelling.
    // Platform names never reach this walk: they own the overridable
    // lookup gate above (blinding it fails closed), and the walk must not
    // reopen what the gate closed.
    return true;
  }
  warn('unchecked', {value, type, loc, name});
  return false;
}
export {validateType};
