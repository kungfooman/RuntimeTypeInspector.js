import {typedefs        } from "./registerTypedef.js";
import {classes         } from "./registerClass.js";
import {mergedClassShape} from "./classShape.js";
import {getTypeKeys     } from "./getTypeKeys.js";
import {validators      } from "./validators.js";
import {deepEqualType   } from "./deepEqualType.js";
validators.evaluateCondition = evaluateCondition;
validators.decideIfEquals = decideIfEquals;
/**
 * @param {*} type - A type or literal.
 * @returns {string|number|boolean|undefined} Stripped literal or itself.
 */
function stripLiteral(type) {
  if (typeof type === 'string' && type.length >= 2) {
    const isSingleQuoted = type[0] === "'" && type[type.length - 1] === "'";
    const isDoubleQuoted = type[0] === '"' && type[type.length - 1] === '"';
    if (isSingleQuoted || isDoubleQuoted) {
      return type.slice(1, -1);
    }
  }
  return type;
}
/**
 * @param {*} type - A type or literal.
 * @returns {string|undefined} Quoted form usable in type positions, or itself.
 */
function literalType(type) {
  if (typeof type === 'string' && !typedefs[type]) {
    const stripped = stripLiteral(type);
    if (stripped !== type) {
      return type;
    }
    return `"${type}"`;
  }
  return type;
}
/**
 * @param {*} literal - A literal value.
 * @returns {string|undefined} Primitive base type or undefined.
 */
function baseOf(literal) {
  if (typeof literal === 'string') {
    return 'string';
  }
  if (typeof literal === 'number') {
    return 'number';
  }
  if (typeof literal === 'boolean') {
    return 'boolean';
  }
}
/**
 * Resolves typedefs, indexed access over object shapes and NonNullable
 * wrappers down to a concrete type for `extends` decisions.
 * @param {*} type - The type to resolve.
 * @param {console["warn"]} warn - Function to warn with.
 * @param {number} depth - The depth to detect recursion.
 * @returns {*} Resolved type, or `undefined` when unresolvable.
 */
function resolveForExtends(type, warn, depth = 0) {
  if (depth > 10) {
    return;
  }
  if (typeof type === 'string') {
    // Class names keep their identity for prototype-chain decisions in
    // extendsCheck; plain typedefs resolve to their shape. (resolveObject,
    // which reads keys, prefers typedefs instead: different master.)
    if (classes[type]) {
      return type;
    }
    if (typedefs[type]) {
      return resolveForExtends(typedefs[type], warn, depth + 1);
    }
    return type;
  }
  if (!type || typeof type !== 'object') {
    return type;
  }
  if (type.type === 'indexedAccess') {
    // Shapes, not identities, are needed here even for classes.
    let rawObject = type.object;
    if (typeof rawObject === 'string' && typedefs[rawObject]) {
      rawObject = typedefs[rawObject];
    }
    let object = resolveForExtends(rawObject, warn, depth + 1);
    // Follow names through typedefs: indexed access reads static shapes,
    // so class/shorthand names resolve to their property maps here
    // (identity checks keep the name; see the string branch above).
    // Classes merge harvested shapes up the constructor chain.
    for (let i = 0; i < 10; i++) {
      if (typeof object !== 'string') {
        break;
      }
      if (classes[object]) {
        object = mergedClassShape(object);
      } else if (typedefs[object]) {
        object = resolveForExtends(typedefs[object], warn, depth + 1);
      } else {
        break;
      }
    }
    if (object && object.type === 'mapping') {
      const materialize = validators.materializeMapping;
      const materialized = materialize ? materialize(object, warn) : undefined;
      if (materialized) {
        object = materialized;
      }
    }
    if (!object || object.type !== 'object' || !object.properties) {
      return;
    }
    const key = stripLiteral(type.index);
    const prop = object.properties[key];
    if (prop === undefined) {
      return;
    }
    return resolveForExtends(prop, warn, depth + 1);
  }
  const isNonNull = type.type === 'reference' && type.name === 'NonNullable';
  const hasArgs = Array.isArray(type.args) && type.args.length;
  if (isNonNull && hasArgs) {
    const [innerArg] = type.args;
    const inner = resolveForExtends(innerArg, warn, depth + 1);
    if (inner === 'null' || inner === 'undefined') {
      return 'never';
    }
    if (inner && inner.type === 'union' && Array.isArray(inner.members)) {
      const kept = inner.members.filter((member) => member !== 'null' && member !== 'undefined');
      if (!kept.length) {
        return 'never';
      }
      if (kept.length === 1) {
        return resolveForExtends(kept[0], warn, depth + 1);
      }
      return {
        type: 'union',
        members: kept,
      };
    }
    return inner;
  }
  if (type.type === 'union' && Array.isArray(type.members)) {
    return {
      type: 'union',
      members: type.members.map((member) => resolveForExtends(member, warn, depth + 1)),
    };
  }
  if (type.type === 'intersection' && Array.isArray(type.members)) {
    return {
      type: 'intersection',
      members: type.members.map((member) => resolveForExtends(member, warn, depth + 1)),
    };
  }
  if (type.type === 'keyof') {
    const keys = getTypeKeys(type.argument, warn);
    if (!Array.isArray(keys)) {
      return;
    }
    return {
      type: 'union',
      members: keys.map((key) => (typeof key === 'string' ? literalType(key) : key)),
    };
  }
  return type;
}
const primitives = new Set([
  'string',
  'number',
  'boolean',
  'bigint',
  'symbol',
  'undefined',
  'object',
  'function',
]);
/**
 * Silent warn sink for internal resolutions: `extendsCheck` takes no `warn`
 * parameter, so key reads that cannot report use this instead.
 * @param {...any} _args - Ignored.
 */
function noopWarn(..._args) {}
/**
 * Decides a string literal against a template literal type. Only single
 * interpolation is decided (`_${string}`, `` `${A}_id` `` with literal
 * members); anything more complex is undecidable.
 * @param {string} check - Stripped literal text.
 * @param {object} target - Template literal type.
 * @returns {boolean|undefined} Decision or undefined when undecidable.
 */
function extendsTemplateLiteral(check, target) {
  const {quasis, types} = target;
  if (!Array.isArray(quasis) || !Array.isArray(types)) {
    return undefined;
  }
  if (!types.length) {
    return check === quasis[0];
  }
  if (types.length !== 1 || quasis.length !== 2) {
    return undefined;
  }
  const [pre, post] = quasis;
  if (pre.length + post.length > check.length || !check.startsWith(pre) || !check.endsWith(post)) {
    return false;
  }
  const middle = post ? check.slice(pre.length, -post.length) : check.slice(pre.length);
  return extendsCheck(`"${middle}"`, types[0]);
}
/**
 * Decides `check extends target` over resolved types. Returns `undefined`
 * when undecidable (e.g. structural comparison); callers should fail open.
 * @param {*} check - Resolved check type.
 * @param {*} target - Resolved extends target.
 * @returns {boolean|undefined} Decision or undefined when undecidable.
 */
function extendsCheck(check, target) {
  if (check === undefined || target === undefined) {
    return undefined;
  }
  if (check === 'void') {
    check = 'undefined';
  }
  if (target === 'void') {
    target = 'undefined';
  }
  if (check === 'any' || target === 'any') {
    return true;
  }
  if (check === 'never') {
    return true;
  }
  if (target === 'never') {
    return check === 'never';
  }
  if (check === target) {
    return true;
  }
  const isBareTemplate = check?.type === 'templateLiteral' && Array.isArray(check?.types);
  if (isBareTemplate && !check.types.length) {
    // Bare template without interpolation is just its literal text.
    check = `"${check.quasis[0] ?? ''}"`;
  }
  if (check === 'null' || check === 'undefined') {
    return false;
  }
  const isCallableName = target === 'Function' || target === 'CallableFunction';
  const isNewableName = target === 'NewableFunction';
  if (typeof target === 'string' && (isCallableName || isNewableName)) {
    if (check && (check.type === 'function' || check.type === 'new')) {
      return true;
    }
    if (typeof check === 'string') {
      if (check === 'function') {
        return true;
      }
      if (classes[check]) {
        // Class instances are never callable.
        return false;
      }
      const stripped = stripLiteral(check);
      if (stripped !== check || primitives.has(check) || check === 'unknown' || check === 'null') {
        // Literals, primitives and null never extend Function.
        // Other names stay undecidable rather than failing closed.
        return false;
      }
    }
    const isResolvedShape = check && typeof check === 'object' && check.type !== undefined;
    const isUncallable = check.type !== 'reference' && check.type !== 'typeof' && check.type !== 'condition';
    const isCompound = check.type !== 'intersection' && check.type !== 'union';
    if (isResolvedShape && isUncallable && isCompound) {
      // Resolved shapes that aren't callable never extend Function. Unions
      // distribute through the member loop below; references and other
      // deferred forms stay undecidable rather than failing closed.
      return false;
    }
  }
  if (typeof check === 'object' || typeof target === 'object') {
    if (check && check.type === 'union' && Array.isArray(check.members)) {
      let decided = true;
      for (const member of check.members) {
        const result = extendsCheck(member, target);
        if (result === false) {
          return false;
        }
        if (result === undefined) {
          decided = undefined;
        }
      }
      return decided;
    }
    if (target && target.type === 'union' && Array.isArray(target.members)) {
      for (const member of target.members) {
        if (extendsCheck(check, member) === true) {
          return true;
        }
      }
      return false;
    }
    if (target && target.type === 'intersection' && Array.isArray(target.members)) {
      // `check extends (A & B)` holds iff it extends every member.
      let decided = true;
      for (const member of target.members) {
        const result = extendsCheck(check, member);
        if (result === false) {
          return false;
        }
        if (result === undefined) {
          decided = undefined;
        }
      }
      return decided;
    }
    if (check && check.type === 'intersection' && Array.isArray(check.members)) {
      // `(A & B) extends target` holds when either member extends it. Objects
      // can also fit only together, which stays undecided here.
      const results = check.members.map((member) => extendsCheck(member, target));
      if (results.includes(true)) {
        return true;
      }
      return results.includes(undefined) ? undefined : false;
    }
    if (target && target.type === 'keyof') {
      // `check extends keyof T` reads the key names first, then decides
      // against their union (e.g. `"render" extends keyof ComponentMap`).
      const keys = getTypeKeys(target.argument, noopWarn);
      if (!Array.isArray(keys)) {
        return undefined;
      }
      return extendsCheck(
        check,
        {
          type: 'union',
          members: keys.map((key) => (typeof key === 'string' ? literalType(key) : key)),
        },
      );
    }
    if (target && target.type === 'templateLiteral') {
      if (typeof check === 'string') {
        const stripped = stripLiteral(check);
        if (stripped !== check) {
          return extendsTemplateLiteral(stripped, target);
        }
      }
      return false;
    }
    const isBareObject = target && target.type === 'object';
    const hasNoMembers = target.properties === undefined && !target.indexSignatures;
    if (isBareObject && hasNoMembers) {
      // `{}` accepts every non-nullish type, like TS (`1 extends {}`).
      // Only the bare literal shape (no `properties` key): `object` keeps
      // rejecting primitives below, as before.
      if (check === null || check === undefined || check === 'null' || check === 'undefined') {
        return false;
      }
      if (typeof check !== 'object') {
        // Literals, primitives and classes extend {}; unknown names stay
        // undecidable rather than failing closed.
        if (typeof check !== 'string') {
          return true;
        }
        const stripped = stripLiteral(check);
        const isLiteral = stripped !== check;
        const isPrimitive = primitives.has(check);
        const isClassName = classes[check] !== undefined;
        if (isLiteral || isPrimitive || isClassName) {
          return true;
        }
        return undefined;
      }
      switch (check.type) {
        case 'object':
        case 'array':
        case 'tuple':
        case 'record':
        case 'map':
        case 'set':
        case 'promise':
        case 'function':
        case 'new':
        case 'templateLiteral':
          return true;
        default:
          return undefined;
      }
    }
    if (typeof target === 'string' && classes[target] && check && typeof check === 'object') {
      // Nominal classes: only (sub)class instances extend them (decided in
      // the class-target handling below for name checks). Concrete value
      // shapes (plain objects, arrays, records, functions, ...) are never
      // class instances at runtime (`instanceof` fails), so they
      // decisively do not extend. Deferred forms (references, conditions,
      // indexed access, keyof, unions handled above, ...) stay undecidable
      // rather than failing closed.
      const isArrayRef = check.type === 'reference' && check.name === 'Array';
      const isReadonlyRef = check.type === 'reference' && check.name === 'ReadonlyArray';
      if (isArrayRef || isReadonlyRef) {
        return false;
      }
      switch (check.type) {
        case 'object':
        case 'array':
        case 'tuple':
        case 'record':
        case 'map':
        case 'set':
        case 'promise':
        case 'function':
        case 'new':
        case 'templateLiteral':
          return false;
        default:
          break;
      }
      if (typeof check.type === 'string' && (classes[check.type] || typedefs[check.type])) {
        // Named-type wrappers `{type: Name, optional?, readonly?}` (from
        // `Partial`, harvest, etc.): decide on the name, so class checks
        // stay nominal instead of degrading to undecidable. Only the
        // decision reads through the wrapper — materialization keeps the
        // flags, which identity comparisons like `IfEquals` rely on.
        // Structural kind names never resolve here (nothing registers them).
        return extendsCheck(check.type, target);
      }
    }
    return undefined;
  }
  // Quoted literals extend their primitive base ('"camera"' extends string);
  // mismatched literals and distinct primitives decisively do not.
  if (typeof check === 'string') {
    const stripped = stripLiteral(check);
    if (stripped !== check) {
      const base = baseOf(stripped);
      if (base !== undefined && target === base) {
        return true;
      }
      if (typeof target === 'string') {
        const targetStripped = stripLiteral(target);
        if (targetStripped !== target) {
          return stripped === targetStripped;
        }
        if (primitives.has(target)) {
          return false;
        }
      } else if (typeof target === 'boolean' || typeof target === 'number') {
        // String literal vs boolean/number literal: distinct kinds never extend.
        return false;
      }
    } else if (primitives.has(check) && primitives.has(target)) {
      // Distinct primitives never extend each other.
      return false;
    }
  } else {
    const base = baseOf(check);
    if (base !== undefined) {
      if (target === base) {
        return true;
      }
      if (typeof target === 'string') {
        const targetStripped = stripLiteral(target);
        if (targetStripped !== target || primitives.has(target)) {
          return false;
        }
      } else if (typeof target === 'boolean' || typeof target === 'number') {
        // Distinct boolean/number literals never extend each other
        // (identical ones already returned true above).
        return check === target;
      }
    }
  }
  if (typeof target === 'string' && classes[target]) {
    // Class target: only subclasses (or itself) extend it. Primitives and
    // literals never do; other objects are undecidable rather than false.
    if (typeof check === 'string' && classes[check]) {
      if (check === target) {
        return true;
      }
      try {
        if (classes[check].prototype instanceof classes[target]) {
          return true;
        }
      } catch {
        return undefined;
      }
      // Dual-package tolerance: transpiled and original modules can hold
      // distinct objects for one class name (the `.rti.mjs` twin imports
      // the untranspiled parent while the registry holds the transpiled
      // copy), so `instanceof` fails across the copy boundary. Walk the
      // real prototype chain by constructor name instead: names are
      // already RTI's nominal currency (`registeredNameOf`,
      // `snapshotTag`/`classMatches` below). Only upgrades false to
      // true, never the reverse, so verdicts stay fail-closed.
      try {
        let ctor = classes[check];
        for (let i = 0; i < 32 && typeof ctor === 'function' && ctor !== Object; i++) {
          if (ctor.name === target) {
            return true;
          }
          ctor = Object.getPrototypeOf(ctor);
        }
      } catch {
        // Unreadable chain: keep the instanceof verdict below.
      }
      return false;
    }
    if (check !== null && (typeof check === 'object' || baseOf(check) !== undefined)) {
      return baseOf(check) !== undefined ? false : undefined;
    }
    return false;
  }
  return undefined;
}
/**
 * Decides IfEquals-style identity: materializes single-key mappings, then
 * compares structurally (readonly- and optional-sensitive).
 * @param {*} X - First side.
 * @param {*} Y - Second side.
 * @param {console["warn"]} warn - Function to warn with.
 * @returns {boolean|undefined} Decision or undefined when undecidable.
 */
function decideIfEquals(X, Y, warn) {
  const materialize = validators.materializeMapping;
  const prepare = (side) => {
    const resolved = resolveForExtends(side, warn) ?? side;
    if (resolved && resolved.type === 'mapping' && materialize) {
      return materialize(resolved, warn) ?? resolved;
    }
    return resolved;
  };
  const preparedX = prepare(X);
  const preparedY = prepare(Y);
  if (preparedX === undefined || preparedY === undefined) {
    return undefined;
  }
  if (deepEqualType(preparedX, preparedY)) {
    return true;
  }
  if (preparedX?.type === 'mapping' || preparedY?.type === 'mapping') {
    return undefined;
  }
  return false;
}
/**
 * Evaluates a substituted conditional type (`check extends target`).
 * @param {*} checkType - Substituted check type.
 * @param {*} extendsType - Substituted extends target.
 * @param {console["warn"]} warn - Function to warn with.
 * @returns {boolean|undefined} Decision or undefined when undecidable.
 */
function evaluateCondition(checkType, extendsType, warn) {
  const check = resolveForExtends(checkType, warn);
  const base = resolveForExtends(extendsType, warn);
  return extendsCheck(check, base);
}
export {evaluateCondition, extendsCheck, resolveForExtends, literalType, stripLiteral};
export {decideIfEquals};
