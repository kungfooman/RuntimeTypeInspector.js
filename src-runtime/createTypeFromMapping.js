import {coversKey        } from './coversKey.js';
import {recordKeys       } from './recordKeys.js';
import {resolveObjectSide} from './resolveObjectSide.js';
import {shapeOfKeys      } from './shapeOfKeys.js';
import {withQuotedKeys   } from './withQuotedKeys.js';
import {substituteType   } from "./substituteType.js";
import {deepFreeze       } from "./deepFreeze.js";
import {versionedCache   } from "./memoize.js";
import {canonicalKey     } from "./canonicalKey.js";
import {getTypeKeys      } from "./getTypeKeys.js";
import {typedefs, typedefVersion} from "./registerTypedef.js";
import {classVersion} from "./registerClass.js";
import {evaluateCondition, extendsCheck, literalType} from "./evaluateCondition.js";
import {resolveForExtends    } from "./evaluateCondition.js";
import {validators           } from "./validators.js";
import {applyQuestionModifier} from "./applyQuestionModifier.js";
import {applyReadonlyModifier} from "./applyReadonlyModifier.js";
validators.materializeMapping = createTypeFromMapping;
/**
 * Instantiated mappings by source node: instantiation re-derives keys,
 * conditions and indexed access per call, but nodes from the substituted
 * cache (and registry typedefs) are stable across calls, so repeats hit.
 */
const mappingCache = versionedCache(() => typedefVersion, () => classVersion);
/**
 * Content-keyed mappings alongside the identity cache: transpiled sites
 * without templates emit the mapping struct inline, so a fresh node per
 * call always misses identity keys even though the content is static per
 * site. The key is canonical (order-insensitive, `-0`/`NaN`/`undefined`
 * precise, unserializable nodes skip the cache); strings can't key a
 * WeakMap, so a registry version move clears the whole map instead.
 * @type {Map<string, object>}
 */
const contentMappings = new Map();
let contentTypedefVersion = -1;
let contentClassVersion = -1;
/**
 * Profile (#256, Node 22, dev machine): 500-key mapping materializes in
 * ~2ms and validates in ~1ms; 1000x small 3-key mapping validations take
 * ~11ms (~11us/call, incl. per-call structuredClone + materialization).
 * Dev-time checker only: no large-tower optimization scheduled.
 */
/**
 * @param {any} str - Value to strip quotes from.
 * @returns {any} Stripped value.
 */
function stripQuotes(str) {
  if (typeof str === 'string' && str.length >= 2) {
    const isSingleQuoted = str[0] === "'" && str[str.length - 1] === "'";
    const isDoubleQuoted = str[0] === '"' && str[str.length - 1] === '"';
    if (isSingleQuoted || isDoubleQuoted) {
      return str.slice(1, -1);
    }
  }
  return str;
}
/**
 * @param {*} type - Substituted true-branch of a remap condition.
 * @returns {string|number|undefined} Property key, or undefined when the
 * branch isn't a name (e.g. leftover variable or complex type).
 */
function branchName(type) {
  if (typeof type === 'number') {
    return type;
  }
  if (typeof type === 'string') {
    const stripped = stripQuotes(type);
    if (stripped !== type) {
      return stripped;
    }
  }
}
/**
 * @param {any} type - Type to flatten.
 * @returns {any} Flattened type: fresh objects on the rewrite path, every
 * unchanged subtree shared by identity (same contract as `substituteType`,
 * so downstream identity memos keep hitting). Never mutates its input, so
 * shared registry subtrees and frozen cache results pass through safely —
 * flattening is only an eager desugaring, and `validateTuple` expands rest
 * elements itself either way.
 */
function flattenRest(type) {
  if (!type || typeof type !== 'object') {
    return type;
  }
  if (type.type === 'tuple' && Array.isArray(type.elements)) {
    let changed = false;
    const flat = [];
    for (const el of type.elements) {
      if (el && typeof el === 'object' && el.type === 'rest') {
        const ann = el.annotation;
        if (ann && ann.type === 'tuple' && Array.isArray(ann.elements)) {
          // Splicing always rebuilds, even when the inner tuple was already
          // flat: the rewrite path allocates, everything else is shared.
          changed = true;
          flat.push(...flattenRest(ann).elements);
        } else if (ann) {
          const flatAnn = flattenRest(ann);
          flat.push(flatAnn === ann ? el : {
            ...el,
            annotation: flatAnn,
          });
          if (flatAnn !== ann) {
            changed = true;
          }
        } else {
          flat.push(el);
        }
      } else {
        const next = flattenRest(el);
        flat.push(next);
        if (next !== el) {
          changed = true;
        }
      }
    }
    return changed ? {
      ...type,
      elements: flat,
    } : type;
  } else if (type.type === 'object' && type.properties) {
    let changed = false;
    const properties = {};
    for (const key in type.properties) {
      const next = flattenRest(type.properties[key]);
      properties[key] = next;
      if (next !== type.properties[key]) {
        changed = true;
      }
    }
    return changed ? {
      ...type,
      properties,
    } : type;
  } else if (type.type === 'union' && Array.isArray(type.members)) {
    let changed = false;
    const members = type.members.map((member) => {
      const next = flattenRest(member);
      if (next !== member) {
        changed = true;
      }
      return next;
    });
    return changed ? {
      ...type,
      members,
    } : type;
  } else if (type.type === 'intersection' && Array.isArray(type.members)) {
    let changed = false;
    const members = type.members.map((member) => {
      const next = flattenRest(member);
      if (next !== member) {
        changed = true;
      }
      return next;
    });
    return changed ? {
      ...type,
      members,
    } : type;
  } else if (type.type === 'array' && type.elementType) {
    const next = flattenRest(type.elementType);
    return next === type.elementType ? type : {
      ...type,
      elementType: next,
    };
  } else if (type.type === 'rest' && type.annotation) {
    const next = flattenRest(type.annotation);
    return next === type.annotation ? type : {
      ...type,
      annotation: next,
    };
  }
  return type;
}
/**
 * @param {string|import('./validateMapping.js').Mapping} expect - The supposed type information of said value.
 * @param {console["warn"]} warn - Function to warn with.
 * @returns {import('./validateType.js').TypeObject|undefined} - New type that can be used for validation.
 */
function createTypeFromMapping(expect, warn) {
  /** @todo some kind of resolveType(expect, 'mapping', depth = 0) function */
  if (typeof expect === 'string' && typedefs[expect]) {
    expect = typedefs[expect];
  }
  if (expect !== null && typeof expect === 'object') {
    if (mappingCache.has(expect)) {
      return mappingCache.get(expect);
    }
    const key = canonicalKey(expect);
    if (key !== undefined) {
      if (contentTypedefVersion !== typedefVersion || contentClassVersion !== classVersion) {
        contentTypedefVersion = typedefVersion;
        contentClassVersion = classVersion;
        contentMappings.clear();
      }
      const hit = contentMappings.get(key);
      if (hit !== undefined) {
        return hit;
      }
    }
    const result = deepFreeze(instantiateMapping(expect, warn));
    mappingCache.set(expect, result);
    if (key !== undefined) {
      contentMappings.set(key, result);
    }
    return result;
  }
  return deepFreeze(instantiateMapping(expect, warn));
}
/**
 * @param {import('./validateMapping.js').Mapping} expect - The mapping node.
 * @param {console["warn"]} warn - Function to warn with.
 * @returns {import('./validateType.js').TypeObject|undefined} - New type that can be used for validation.
 */
function instantiateMapping(expect, warn) {
  const {iterable, element, result, nameType, question, readonly} = expect;
  // Arrays keep their own keys out of a mapped type, everything else maps
  // whole kinds of keys to index signatures.
  const isKeyof = iterable?.type === 'keyof';
  const isList = isKeyof && !resolveObjectSide(iterable.argument, () => undefined);
  const keys = isList ? getTypeKeys(iterable, warn) : recordKeys(iterable, warn);
  // `keyof` keeps the properties next to a signature, in a union written out
  // the whole kind takes them in.
  const kindsOnly = keys?.filter((key) => typeof key === 'object');
  const typeKeys = isKeyof ? keys : keys?.filter((key) => (
    typeof key === 'object' || !coversKey(kindsOnly, key)
  ));
  if (!typeKeys) {
    warn('validateMapping: missing typeKeys');
    return;
  }
  /** @type {Record<string, import('./validateType.js').Type>} */
  const properties = {};
  const kinds = [];
  const open = new Map();
  for (const typeKey of typeKeys) {
    const isOpen = typeof typeKey === 'object';
    const keyType = isOpen ? typeKey.atomType ?? typeKey : literalType(typeKey);
    let propType = flattenRest(substituteType(result, element, keyType, warn));
    if (propType && propType.type === 'indexedAccess') {
      // Eagerly resolve concrete indexed access so flags (`optional`,
      // `readonly`) live on the materialized type instead of behind lazy
      // references: the lazy path keeps them on union members for
      // validation, but the differ reads flags off the materialized prop
      // itself. Silent probe — unresolvable props stay lazy and warn at
      // validation time, exactly as before.
      const createIndexed = validators.createTypeFromIndexedAccess;
      const created = createIndexed ? createIndexed(propType, () => undefined) : undefined;
      if (created !== undefined) {
        propType = created;
      } else {
        const resolved = resolveForExtends(propType, warn);
        if (resolved !== undefined) {
          propType = resolved;
        }
      }
    }
    propType = applyQuestionModifier(propType, question);
    propType = applyReadonlyModifier(propType, readonly);
    let propKey = typeKey;
    // Inference fallback (`createMappingForValue`) sets `keepDropped`: tsc
    // checks every source value against an inferred homomorphic target and
    // never excess-checks it, so keys the `as` clause would drop stay with
    // their original name instead of vanishing (which would false-positive
    // an excess finding the checker the fallback mirrors never reports).
    const keepDropped = expect.keepDropped === true;
    if (nameType !== undefined) {
      // `as` key remapping: evaluate the (substituted) condition per key.
      // Pure substitution returns the new tree (nothing is modified in
      // place anymore), so no clone is needed first. Either branch may
      // carry the kept name (`? K : never` keeps on true, `? never : K`
      // keeps on false); a `never` branch drops the key.
      const substitutedCond = substituteType(nameType, element, keyType, warn);
      if (!substitutedCond || substitutedCond.type !== 'condition') {
        // Idiomatic `Exclude` filters (`as Exclude<K, 'drop'>`) decide per
        // key directly: excluded keys drop, the rest keep their name.
        const isRef = substitutedCond?.type === 'reference';
        const isExclude = isRef && substitutedCond?.name === 'Exclude';
        const hasArgs = Array.isArray(substitutedCond?.args) && substitutedCond.args.length === 2;
        if (isExclude && hasArgs) {
          const excluded = extendsCheck(keyType, substitutedCond.args[1], warn);
          if (excluded === true && !keepDropped) {
            continue;
          }
          if (excluded !== false) {
            warn('validateMapping: undecidable Exclude, keeping key', {typeKey});
          }
        } else {
          warn('validateMapping: nameType is not a condition after substitution', substitutedCond);
        }
      } else {
        const {checkType, extendsType} = substitutedCond;
        const decision = evaluateCondition(checkType, extendsType, warn);
        if (decision === true || decision === false) {
          const branch = decision === true ? substitutedCond.trueType : substitutedCond.falseType;
          if (branch === 'never' && !keepDropped) {
            continue;
          }
          const newName = branchName(branch, warn);
          if (newName !== undefined) {
            propKey = newName;
          } else {
            warn('validateMapping: unresolvable branch, keeping key', {typeKey});
          }
        } else {
          warn('validateMapping: undecidable condition, keeping key', {typeKey});
        }
      }
    }
    if (typeof propKey === 'object') {
      open.set(propKey, propType);
      continue;
    }
    properties[propKey] = propType;
    kinds.push(propKey);
  }
  const {indexSignatures} = shapeOfKeys([...open.keys()], (key) => open.get(key));
  return withQuotedKeys({
    type: 'object',
    properties,
    indexSignatures,
    optional: false,
  }, kinds);
}
export {createTypeFromMapping};
