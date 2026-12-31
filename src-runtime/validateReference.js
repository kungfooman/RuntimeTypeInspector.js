import {isUnknownSignature, parametersTuple} from './parametersTuple.js';
import {distributedMembers} from './distributedMembers.js';
import {typedefs, typedefTemplates} from "./registerTypedef.js";
import {classes        } from "./registerClass.js";
import {canonicalKey   } from "./canonicalKey.js";
import {checkNamedType } from "./checkNamedType.js";
import {isPlainFunction} from "./isPlainFunction.js";
import {libraryTypes   } from "./libraryTypes.js";
import {validators, recurse} from "./validators.js";
import {isFresh                    } from "./freshObjects.js";
import {createTypeFromMapping      } from "./createTypeFromMapping.js";
import {createTypeFromIndexedAccess} from "./createTypeFromIndexedAccess.js";
import {mergedClassShape, prototypeShape} from "./classShape.js";
import {nominalClassOf} from "./nominalClassOf.js";
import {getTypeKeys, resolveUtilityShape, provenanceHint} from "./getTypeKeys.js";
import {instantiateReference} from "./instantiateReference.js";
import {extendsCheck, resolveForExtends, stripLiteral} from "./evaluateCondition.js";
import {evaluateCondition} from "./evaluateCondition.js";
import {deepEqualType    } from "./deepEqualType.js";
import {atomStripOptional} from "./atomStripOptional.js";
import {snapshotMatches  } from "./snapshotMatches.js";
import {snapshotTag      } from "./snapshotTag.js";
import {isArrayValue     } from "./isArrayValue.js";
import {typeofObjectShape} from "./typeofObjectShape.js";
/**
 * Follows strings through typedefs (and materializes mappings) to object
 * shapes, distributing over unions like homomorphic mapped types do.
 * Never mutates the registry: callers build fresh containers.
 * @param {*} type - The type to resolve.
 * @param {console["warn"]} warn - Function to warn with.
 * @returns {object[]} Object shapes, empty when unresolvable.
 */
function resolveObjectArgs(type, warn) {
  let current = type;
  for (let i = 0; i < 10; i++) {
    if (typeof current === 'string') {
      if (typedefs[current]) {
        current = typedefs[current];
        continue;
      }
      if (classes[current]) {
        current = mergedClassShape(current);
        continue;
      }
      // Platform constructors (e.g. `Date`) reflect off the prototype chain
      // like key reads already do, so utilities accept their instances and
      // partial shapes instead of rejecting every value outright.
      const lookup = validators.lookupGlobalConstructor;
      const ctor = lookup ? lookup(current) : undefined;
      if (typeof ctor === 'function') {
        current = prototypeShape(ctor);
        continue;
      }
      return [];
    }
    if (current && current.type === 'indexedAccess') {
      const create = validators.createTypeFromIndexedAccess ?? createTypeFromIndexedAccess;
      const resolved = create ? create(current, () => undefined) : undefined;
      if (resolved === undefined) {
        return [];
      }
      current = resolved;
      continue;
    }
    if (current && current.type === 'mapping') {
      current = createTypeFromMapping(current, warn);
      continue;
    }
    if (current && current.type === 'typeof') {
      // `typeof someValue` over a registered object proves an object
      // lives there (members stay declaration-side knowledge): resolve to
      // the bare shape directly, since the loop's object gate below
      // demands declared properties and would fail closed like before.
      const shape = typeofObjectShape(current);
      if (!shape) {
        return [];
      }
      return [shape];
    }
    if (current && current.type === 'intersection' && Array.isArray(current.members)) {
      // Intersections merge member shapes (mirroring resolveObject): every
      // member must resolve to exactly one shape, otherwise fail closed
      // exactly like an unresolvable base did before.
      const merged = {};
      const signatures = [];
      let ok = true;
      for (const member of current.members) {
        const found = resolveObjectArgs(member, warn);
        if (found.length !== 1) {
          ok = false;
          break;
        }
        Object.assign(merged, found[0].properties ?? {});
        if (Array.isArray(found[0].indexSignatures)) {
          signatures.push(...found[0].indexSignatures);
        }
      }
      if (!ok) {
        return [];
      }
      current = signatures.length ? {
        type: 'object',
        properties: merged,
        indexSignatures: signatures,
      } : {
        type: 'object',
        properties: merged,
      };
      continue;
    }
    if (current && current.type === 'reference') {
      const {name, args} = current;
      if ((name === 'NonNullable' || name === 'Readonly' || name === 'NoInfer') && args?.length) {
        // Transparent wrappers re-enter the loop with their argument, keeping
        // the atom wrapper and clearing only the occurrence flag: an unwrapped
        // payload (a bare string or leaf) is not an object shape, so the loop
        // below would fall through and report the reference as unresolvable.
        // The next iteration still sees a tagged node and chases the payload
        // through the typedef, class and constructor branches exactly like an
        // unflagged atom would.
        current = atomStripOptional(args[0]);
        continue;
      }
      const isPartial = name === 'Partial';
      const isPick = name === 'Pick';
      const isOmit = name === 'Omit';
      const isRequired = name === 'Required';
      const isUtility = isPartial || isPick || isOmit || isRequired;
      if (isUtility && args?.length) {
        // Nested utilities (e.g. `Partial<Pick<...>>` inside
        // `ComponentOptionsOf`): materialize to shapes, then fall through
        // to the union/object handling below so homomorphic distribution
        // over unions is preserved. Pick/Omit tagging must survive one
        // more nesting level (`Omit<Partial<...>>`): re-tag unmarked
        // members so the failure rendering keeps naming the source.
        // Partial/Required map over optionality only and never remove
        // keys, so they leave existing tags (including none) alone.
        current = resolveUtilityShape(name, args, warn);
        if ((isPick || isOmit) && current) {
          const hint = provenanceHint(name, args);
          const members = current.type === 'union' && Array.isArray(current.members) ? current.members : [current];
          for (const member of members) {
            if (member && typeof member === 'object' && !member.__provenance) {
              Object.defineProperty(member, '__provenance', {
                value: hint,
                enumerable: false,
                writable: true,
                configurable: true,
              });
            }
          }
        }
        break;
      }
      if (typedefs[name]) {
        const instance = instantiateReference(current, warn);
        if (!instance || instance === current) {
          return [];
        }
        current = instance;
        continue;
      }
      return [];
    }
    break;
  }
  if (current && current.type === 'union' && Array.isArray(current.members)) {
    return current.members.flatMap((member) => resolveObjectArgs(member, warn));
  }
  if (current && current.type === 'object' && (current.properties || current.indexSignatures)) {
    return [current];
  }
  return [];
}
/**
 * @param {*} prop - A property type.
 * @returns {object} Same type marked optional, without mutating the input.
 */
function asOptional(prop) {
  if (prop && typeof prop === 'object') {
    return {
      ...prop,
      optional: true,
    };
  }
  return {
    type: prop,
    optional: true,
  };
}
/**
 * Applies an intrinsic string mapping to literal text.
 * @param {string} name - One of Uppercase/Lowercase/Capitalize/Uncapitalize.
 * @param {string} text - Literal text.
 * @returns {string} Mapped text.
 */
function applyStringIntrinsic(name, text) {
  switch (name) {
    case 'Uppercase':
      return text.toUpperCase();
    case 'Lowercase':
      return text.toLowerCase();
    case 'Capitalize':
      return text.length ? text[0].toUpperCase() + text.slice(1) : text;
    default:
      return text.length ? text[0].toLowerCase() + text.slice(1) : text;
  }
}
/**
 * Checks a broad string against an intrinsic mapping.
 * @param {string} name - One of Uppercase/Lowercase/Capitalize/Uncapitalize.
 * @param {string} value - The value.
 * @returns {boolean} True when the value already satisfies the mapping.
 */
function checkStringIntrinsic(name, value) {
  switch (name) {
    case 'Uppercase':
      return value === value.toUpperCase();
    case 'Lowercase':
      return value === value.toLowerCase();
    case 'Capitalize':
      return !value.length || value[0] === value[0].toUpperCase();
    default:
      return !value.length || value[0] === value[0].toLowerCase();
  }
}
/**
 * Strips quotes from literal keys, passing other values through untouched.
 * @param {*} key - The key candidate.
 * @returns {*} The stripped key name or the input unchanged.
 */
function stripOption(key) {
  if (typeof key === 'string') {
    return stripLiteral(key);
  }
  return key;
}
/**
 * Reads a key list from a union of literals (or anything getTypeKeys handles).
 * @param {*} keyType - The key type.
 * @param {console["warn"]} warn - Function to warn with.
 * @returns {string[]|undefined} Stripped key names or undefined.
 */
function keyList(keyType, warn) {
  if (keyType && keyType.type === 'union' && Array.isArray(keyType.members)) {
    const stripped = keyType.members.map((member) => stripOption(member));
    return stripped.filter((key) => typeof key === 'string');
  }
  const keys = getTypeKeys(keyType, warn);
  if (Array.isArray(keys)) {
    const stripped = keys.map((key) => stripOption(key));
    return stripped.filter((key) => typeof key === 'string');
  }
}
/**
 * @param {*} value - The actual value that we need to validate.
 * @param {*} elementType - The element type each indexed entry must satisfy.
 * @param {string} loc - String like `BoundingBox#compute`
 * @param {string} name - Name of the argument
 * @param {boolean} critical - Only `false` for unions.
 * @param {console["warn"]} warn - Function to warn with.
 * @param {number} depth - The depth to detect recursion.
 * @returns {boolean} Boolean indicating if a type is correct.
 */
/**
 * @param {*} value - The actual value that we need to validate.
 * @param {import('./validateType.js').TypeObject} expect - The supposed type information.
 * @param {string} loc - String like `BoundingBox#compute`
 * @param {string} name - Name of the argument
 * @param {boolean} critical - Only `false` for unions.
 * @param {console["warn"]} warn - Function to warn with.
 * @param {number} depth - The depth to detect recursion.
 * @returns {boolean} Boolean indicating if a type is correct.
 */
function validateReference(value, expect, loc, name, critical, warn, depth) {
  const {
    name: refName,
    args,
    ref: refCtor,
  } = expect;
  // Live binding fast path (no type arguments): the transpiler emitted
  // the in-scope constructor next to the name, so minified/bundled
  // renames do not matter since identity survives every rename. With type
  // arguments the reference takes the normal path below (the generic
  // instantiation still needs to check the arguments).
  // A plain function that shares its name with a typedef is not the type.
  const typedef = typedefs[refName];
  const isTypedef = Boolean(typedef) && typeof typedef === 'object';
  const isType = typeof refCtor === 'function' && !(isTypedef && isPlainFunction(refCtor));
  if (isType && !args?.length) {
    try {
      if (value instanceof refCtor) {
        return true;
      }
    } catch {
      // Exotic values (revoked proxies) fail instanceof: name paths decide.
    }
    // A genuine instance of a *different* class with the same shape must
    // not pass: nominal means identity, not structure. Only continue to
    // the name paths for snapshots (prototypes stripped in transit), while
    // live values that fail instanceof are done.
    if (value !== null && (typeof value === 'object' || typeof value === 'function')) {
      try {
        if (Object.getPrototypeOf(value) !== Object.prototype && snapshotTag(value) === undefined) {
          return false;
        }
      } catch {
        return false;
      }
    } else {
      return false;
    }
  }
  const firstArg = args?.[0];
  switch (refName) {
    case 'ArrayLike':
    case 'NodeListOf':
    case 'HTMLCollectionOf':
    case 'NodeList':
    case 'HTMLCollection':
      // Bare `ArrayLike` / DOM list types without <T>: shape-only check
      // (the validator defaults a missing argument to `any`).
      return validators.validateArrayLike(value, expect, loc, name, critical, warn, depth + 1);
    case 'ReadonlyArray':
      // Readonly-ness is erased at runtime, same shape as Array.
      if (!firstArg) {
        warn('ReadonlyArray requires one type argument.', {expect});
        return false;
      }
      return validators.validateArray(
        value,
        {
          type: 'array',
          elementType: firstArg,
        },
        loc,
        name,
        critical,
        warn,
        depth + 1,
      );
    case 'ReadonlyMap':
      // Readonly-ness is erased at runtime, same shape as Map.
      if (args?.length !== 2) {
        warn('ReadonlyMap requires two type arguments.', {expect});
        return false;
      }
      return validators.validateMap(
        value,
        {
          type: 'map',
          key: args[0],
          val: args[1],
        },
        loc,
        name,
        critical,
        warn,
        depth + 1,
      );
    case 'ReadonlySet':
      // Readonly-ness is erased at runtime, same shape as Set.
      if (!firstArg) {
        warn('ReadonlySet requires one type argument.', {expect});
        return false;
      }
      return validators.validateSet(
        value,
        {
          type: 'set',
          elementType: firstArg,
        },
        loc,
        name,
        critical,
        warn,
        depth + 1,
      );
    case 'ConcatArray':
      // ConcatArray<T> is array-like (length + indexed access) plus join/slice.
      // Accept anything array-like here; arrays trivially satisfy it.
      if (!firstArg) {
        warn('ConcatArray requires one type argument.', {expect});
        return false;
      }
      return validators.validateArrayLike(value, expect, loc, name, critical, warn, depth + 1);
    case 'Readonly':
      // Readonly<T> doesn't change the runtime shape.
      if (!firstArg) {
        warn('Readonly requires one type argument.', {expect});
        return false;
      }
      return recurse(value, firstArg, loc, name, critical, warn, depth + 1);
    case 'NonNullable':
      if (!firstArg) {
        warn('NonNullable requires one type argument.', {expect});
        return false;
      }
      if (value === null || value === undefined) {
        warn('Expected NonNullable, got null/undefined.', {value});
        return false;
      }
      return recurse(value, firstArg, loc, name, critical, warn, depth + 1);
    case 'Partial': {
      if (!firstArg) {
        warn('Partial requires one type argument.', {expect});
        return false;
      }
      // Same-name nesting is idempotent, so collapse it iteratively instead
      // of recursing per layer: ten deep `Partial`s no longer blow the
      // utility-resolution depth budget.
      const isPartialRef = firstArg?.type === 'reference' && firstArg?.name === 'Partial';
      const hasPartialArgs = Array.isArray(firstArg?.args) && firstArg.args.length;
      if (isPartialRef && hasPartialArgs) {
        let [inner] = firstArg.args;
        for (let i = 0; i < 25 && inner?.type === 'reference' && inner?.name === 'Partial'; i++) {
          const nested = Array.isArray(inner.args) && inner.args.length ? inner.args : [];
          if (!nested.length) {
            break;
          }
          [inner] = nested;
        }
        return recurse(
          value,
          {
            type: 'reference',
            name: 'Partial',
            args: [inner],
          },
          loc,
          name,
          critical,
          warn,
          depth + 1,
        );
      }
      // Nominal classes accept their instances (including subclasses)
      // outright: a genuine instance already carries every member, so it
      // satisfies the partial just like it satisfies the bare class check.
      // Plain objects still validate structurally below, keeping mistyped
      // props loud.
      const partialNominal = nominalClassOf(firstArg);
      if (partialNominal && value instanceof partialNominal) {
        return true;
      }
      // Homomorphic distribution: `Partial<A | B>` validates each member
      // through `Partial` again so primitives survive alongside objects.
      if (firstArg && firstArg.type === 'union' && Array.isArray(firstArg.members)) {
        const members = firstArg.members.map((member) => ({
          type: 'reference',
          name: 'Partial',
          args: [member],
        }));
        return recurse(value, {
          type: 'union',
          members,
        }, loc, name, critical, warn, depth + 1);
      }
      // `Partial<GizmoTheme[K]>` resolves the indexed access first, then
      // re-applies `Partial` so primitives pass through and objects turn optional.
      if (firstArg && firstArg.type === 'indexedAccess') {
        const create = validators.createTypeFromIndexedAccess ?? createTypeFromIndexedAccess;
        const resolved = create ? create(firstArg, () => undefined) : undefined;
        if (resolved !== undefined) {
          return recurse(
            value,
            {
              type: 'reference',
              name: 'Partial',
              args: [resolved],
            },
            loc,
            name,
            critical,
            warn,
            depth + 1,
          );
        }
      }
      // Transparent wrappers keep homomorphic behavior through recursion.
      const isWrapper = firstArg?.type === 'reference' && firstArg?.args?.length;
      const wrapperName = isWrapper ? firstArg.name : '';
      const isReadonly = wrapperName === 'Readonly';
      const isNoInfer = wrapperName === 'NoInfer';
      const isNonNull = wrapperName === 'NonNullable';
      const isTransparent = isNonNull || isReadonly || isNoInfer;
      if (isTransparent) {
        const [unwrapped] = firstArg.args;
        return recurse(
          value,
          {
            type: 'reference',
            name: 'Partial',
            args: [unwrapped],
          },
          loc,
          name,
          critical,
          warn,
          depth + 1,
        );
      }
      // Typedef aliases (e.g. `type Id = number`) re-enter through Partial
      // so the underlying kind takes its own branch below (primitives pass
      // through, `any`/`unknown` take their shapes, objects turn optional).
      if (typeof firstArg === 'string' && typedefs[firstArg]) {
        const aliased = typedefs[firstArg];
        const isBare = typeof aliased === 'string' && !typedefs[aliased] && !classes[aliased];
        if (isBare) {
          return recurse(
            value,
            {
              type: 'reference',
              name: 'Partial',
              args: [aliased],
            },
            loc,
            name,
            critical,
            warn,
            depth + 1,
          );
        }
      }
      if (firstArg && firstArg.type === 'reference' && typedefs[firstArg.name]) {
        const instancePartial = instantiateReference(firstArg, warn);
        const isBare = typeof instancePartial === 'string';
        const isKnown = isBare && (typedefs[instancePartial] || classes[instancePartial]);
        if (isBare && !isKnown) {
          return recurse(
            value,
            {
              type: 'reference',
              name: 'Partial',
              args: [instancePartial],
            },
            loc,
            name,
            critical,
            warn,
            depth + 1,
          );
        }
      }
      // `any` maps over its string/number/symbol keys: an object bag with
      // `any` signatures, admitting objects (and functions, arrays) while
      // rejecting primitives and nullish values, exactly like TypeScript.
      if (firstArg === 'any') {
        return recurse(
          value,
          {
            type: 'object',
            properties: {},
            indexSignatures: [
              {
                type: 'indexSignature',
                indexType: 'any',
                indexParameters: [{
                  type: 'parameter',
                  paramType: 'string',
                  name: 'k',
                }],
              },
              {
                type: 'indexSignature',
                indexType: 'any',
                indexParameters: [{
                  type: 'parameter',
                  paramType: 'number',
                  name: 'n',
                }],
              },
            ],
          },
          loc,
          name,
          critical,
          warn,
          depth + 1,
        );
      }
      // `unknown` maps over `never` keys: the bare object, admitting every
      // non-nullish value and nothing else.
      if (firstArg === 'unknown') {
        return recurse(value, {
          type: 'object',
        }, loc, name, critical, warn, depth + 1);
      }
      // Template literals and key queries are already literal unions in
      // disguise: homomorphic Partial is the identity on them.
      if (firstArg && (firstArg.type === 'templateLiteral' || firstArg.type === 'keyof')) {
        return recurse(value, firstArg, loc, name, critical, warn, depth + 1);
      }
      const objects = resolveObjectArgs(firstArg, warn);
      if (objects.length) {
        const members = objects.map((object) => {
          const properties = {};
          for (const key of Object.keys(object.properties ?? {})) {
            properties[key] = asOptional(object.properties[key]);
          }
          // Index signatures carry over untouched: validation reads them
          // off the shape exactly like it does for the unmapped base.
          // Utility provenance (Omit/Pick removal) carries over too, so
          // explanation renderers keep naming the source spelling.
          const out = {
            type: 'object',
            properties,
          };
          if (Array.isArray(object.indexSignatures)) {
            out.indexSignatures = object.indexSignatures;
          }
          if (Object.hasOwn(object, '__provenance')) {
            Object.defineProperty(out, '__provenance', {
              value: object.__provenance,
              enumerable: false,
              writable: true,
              configurable: true,
            });
          }
          return out;
        });
        return recurse(
          value,
          members.length === 1 ? members[0] : {
            type: 'union',
            members,
          },
          loc,
          name,
          critical,
          warn,
          depth + 1,
        );
      }
      // Homomorphic passthrough: `Partial<number>` is `number` (and the same
      // for other primitives and literals), matching TypeScript. (`any`
      // and `unknown` take dedicated shapes above; `never` passes through
      // and then rejects every value, also matching TypeScript.)
      if (typeof firstArg === 'string') {
        if (!typedefs[firstArg] && !classes[firstArg]) {
          const primitives = new Set(['never',
            'null',
            'undefined',
            'void',
            'string',
            'number',
            'boolean',
            'bigint',
            'symbol',
            'Function',
            'CallableFunction',
            'NewableFunction',
            'function',
            'new',
            'ObjectConstructor',
            'IArguments',
            'ArrayBufferView']);
          const isQuoted = firstArg.length >= 2 &&
            ((firstArg[0] === '"' && firstArg[firstArg.length - 1] === '"') ||
             (firstArg[0] === "'" && firstArg[firstArg.length - 1] === "'"));
          if (primitives.has(firstArg) || isQuoted) {
            return recurse(value, firstArg, loc, name, critical, warn, depth + 1);
          }
        }
      }
      if (typeof firstArg === 'number' || typeof firstArg === 'boolean') {
        return recurse(value, firstArg, loc, name, critical, warn, depth + 1);
      }
      // Functions collapse to `{}`: TypeScript reduces homomorphic mappings
      // over bare signatures to an all-optional method bag, which admits
      // every non-nullish value (and rejects nullish ones) — exactly what
      // the bare object check below enforces.
      if (firstArg && (firstArg.type === 'function' || firstArg.type === 'new')) {
        return recurse(value, {
          type: 'object',
        }, loc, name, critical, warn, depth + 1);
      }
      // `Partial<string[]>` is `(string | undefined)[]`: arrays stay arrays
      // with optional elements instead of rejecting every array outright.
      if (firstArg && firstArg.type === 'array') {
        const element = firstArg.elementType;
        const isUnion = element?.type === 'union' && Array.isArray(element?.members);
        const mentionsUndefined = isUnion && element.members.includes('undefined');
        const hasUndefined = element === 'undefined' || mentionsUndefined;
        const partialElement = hasUndefined ? element : {
          type: 'union',
          members: [element, 'undefined'],
        };
        return recurse(
          value,
          {
            ...firstArg,
            type: 'array',
            elementType: partialElement,
          },
          loc,
          name,
          critical,
          warn,
          depth + 1,
        );
      }
      // `Partial<[number, string]>` is `[(number | undefined)?, (string |
      // undefined)?]`: tuples stay tuples with optional undefined-able
      // members instead of rejecting every tuple outright.
      if (firstArg && firstArg.type === 'tuple' && Array.isArray(firstArg.elements)) {
        const elements = firstArg.elements.map((element) => {
          if (element && element.type === 'rest') {
            return element;
          }
          const isMember = element?.type === 'tupleMember';
          const inner = isMember ? element.elementType : element;
          const isUnion = inner?.type === 'union' && Array.isArray(inner?.members);
          const mentionsUndefined = isUnion && inner.members.includes('undefined');
          const hasUndefined = inner === 'undefined' || mentionsUndefined;
          const elementType = hasUndefined ? inner : {
            type: 'union',
            members: [inner, 'undefined'],
          };
          if (element && element.type === 'tupleMember') {
            return {
              ...element,
              elementType,
              optional: true,
            };
          }
          return {
            type: 'tupleMember',
            elementType,
            optional: true,
          };
        });
        return recurse(
          value,
          {
            ...firstArg,
            type: 'tuple',
            elements,
          },
          loc,
          name,
          critical,
          warn,
          depth + 1,
        );
      }
      // Decidable conditions resolve to a branch first: `Partial<Cond>` is
      // `Partial<TrueBranch>` (or false). Typedef aliases (and generic
      // instantiations) are chased until the condition shows. Undecidable
      // ones stay failed closed exactly like unresolvable bases did before.
      if (firstArg !== undefined) {
        let target = firstArg;
        for (let i = 0; i < 10; i++) {
          if (typeof target === 'string' && typedefs[target]) {
            target = typedefs[target];
            continue;
          }
          if (target && target.type === 'reference' && typedefs[target.name]) {
            const instance = instantiateReference(target, warn);
            if (!instance || instance === target) {
              break;
            }
            target = instance;
            continue;
          }
          break;
        }
        if (target && target.type === 'condition') {
          const decision = evaluateCondition(target.checkType, target.extendsType, warn);
          if (decision === true) {
            return recurse(
              value,
              {
                type: 'reference',
                name: 'Partial',
                args: [target.trueType],
              },
              loc,
              name,
              critical,
              warn,
              depth + 1,
            );
          }
          if (decision === false) {
            return recurse(
              value,
              {
                type: 'reference',
                name: 'Partial',
                args: [target.falseType],
              },
              loc,
              name,
              critical,
              warn,
              depth + 1,
            );
          }
        }
      }
      // `Partial<Record<string, number>>` is `Record<string, number |
      // undefined>`: records stay records with optional values.
      if (firstArg && firstArg.type === 'record') {
        const {val} = firstArg;
        const isUnion = val?.type === 'union' && Array.isArray(val?.members);
        const hasUndefined = val === 'undefined' || (isUnion && val.members.includes('undefined'));
        const partialVal = hasUndefined ? val : {
          type: 'union',
          members: [val, 'undefined'],
        };
        return recurse(value, {
          ...firstArg,
          val: partialVal,
        }, loc, name, critical, warn, depth + 1);
      }
      warn('Partial requires an object type argument.', {expect});
      return false;
    }
    case 'Pick':
    case 'Omit': {
      const [target, keys] = args ?? [];
      if (!target || keys === undefined) {
        warn(`${refName} requires two type arguments.`, {expect});
        return false;
      }
      // Class instances satisfy any Pick/Omit of their class structurally
      // in tsc (extra members are fine for non-fresh values), and RTI
      // agrees with the bare class check — so accept them nominally here
      // too instead of tripping the excess check on sibling members.
      const pickNominal = nominalClassOf(target);
      if (pickNominal && value instanceof pickNominal) {
        return true;
      }
      const objects = resolveObjectArgs(target, warn);
      const names = keyList(keys, warn);
      if (!objects.length || !names) {
        warn(`${refName} requires an object and key names.`, {expect});
        return false;
      }
      const wanted = new Set(names);
      const tagged = provenanceHint(refName, args);
      const members = objects.map((object) => {
        const properties = {};
        for (const key of Object.keys(object.properties ?? {})) {
          if (wanted.has(key) === (refName === 'Pick')) {
            properties[key] = object.properties[key];
          }
        }
        // Omit/Pick members always carry their exclusion tag (explainer
        // wording and stale/fresh verdicts alike read it downstream):
        // validation fails fresh-only while stale passes, but the tag
        // itself is verdict-independent.
        const out = {
          type: 'object',
          properties,
        };
        if (Array.isArray(object.indexSignatures)) {
          out.indexSignatures = object.indexSignatures;
        }
        Object.defineProperty(out, '__provenance', {
          value: tagged,
          enumerable: false,
          writable: true,
          configurable: true,
        });
        return out;
      });
      return recurse(
        value,
        members.length === 1 ? members[0] : {
          type: 'union',
          members,
        },
        loc,
        name,
        critical,
        warn,
        depth + 1,
      );
    }
    case 'IfEquals': {
      // Identity comparison for WritableKeys-style filtering. Missing A/B
      // fall back to the TypeScript defaults (A=X, B=never).
      const [X, Y, A, B] = args ?? [];
      if (X === undefined || Y === undefined) {
        warn('IfEquals requires two type arguments.', {expect});
        return false;
      }
      const decide = validators.decideIfEquals;
      const decision = decide ? decide(X, Y, warn) : undefined;
      if (decision === true) {
        return recurse(value, A ?? X, loc, name, critical, warn, depth + 1);
      }
      if (decision === false) {
        return recurse(value, B ?? 'never', loc, name, critical, warn, depth + 1);
      }
      warn('IfEquals: undecidable comparison, failing closed.', {expect});
      return false;
    }
    case 'Extract': {
      const [from, to] = args ?? [];
      if (from === undefined || to === undefined) {
        warn('Extract requires two type arguments.', {expect});
        return false;
      }
      const resolvedTo = resolveForExtends(to, warn);
      const members = distributedMembers(from, warn);
      const extendsTo = (member) => resolveForExtends(member, warn);
      const doesExtend = (member) => extendsCheck(extendsTo(member), resolvedTo, warn);
      const kept = members.filter((member) => doesExtend(member) !== false);
      if (!kept.length) {
        warn('Extract kept no members.', {expect});
        return false;
      }
      if (kept.length === 1) {
        return recurse(value, kept[0], loc, name, critical, warn, depth + 1);
      }
      return recurse(value, {
        type: 'union',
        members: kept,
      }, loc, name, critical, warn, depth + 1);
    }
    case 'Exclude': {
      const [from, to] = args ?? [];
      if (from === undefined || to === undefined) {
        warn('Exclude requires two type arguments.', {expect});
        return false;
      }
      const resolvedTo = resolveForExtends(to, warn);
      const members = distributedMembers(from, warn);
      const extendsTo = (member) => resolveForExtends(member, warn);
      const doesExtend = (member) => extendsCheck(extendsTo(member), resolvedTo, warn);
      const kept = members.filter((member) => doesExtend(member) !== true);
      if (!kept.length) {
        warn('Exclude kept no members.', {expect});
        return false;
      }
      if (kept.length === 1) {
        return recurse(value, kept[0], loc, name, critical, warn, depth + 1);
      }
      return recurse(value, {
        type: 'union',
        members: kept,
      }, loc, name, critical, warn, depth + 1);
    }
    case 'Required': {
      if (!firstArg) {
        warn('Required requires one type argument.', {expect});
        return false;
      }
      // Same idempotent collapse as Partial.
      const isRequiredRef = firstArg?.type === 'reference' && firstArg?.name === 'Required';
      const hasRequiredArgs = Array.isArray(firstArg?.args) && firstArg.args.length;
      if (isRequiredRef && hasRequiredArgs) {
        let [inner] = firstArg.args;
        for (let i = 0; i < 25 && inner?.type === 'reference' && inner?.name === 'Required'; i++) {
          const nested = Array.isArray(inner.args) && inner.args.length ? inner.args : [];
          if (!nested.length) {
            break;
          }
          [inner] = nested;
        }
        return recurse(
          value,
          {
            type: 'reference',
            name: 'Required',
            args: [inner],
          },
          loc,
          name,
          critical,
          warn,
          depth + 1,
        );
      }
      // Same nominal shortcut as Partial: instances already carry every
      // member the bare class check demands.
      const requiredNominal = nominalClassOf(firstArg);
      if (requiredNominal && value instanceof requiredNominal) {
        return true;
      }
      // Homomorphic like Partial: distribute over unions and resolve indexed
      // access first so `Required<Box | number>` keeps the primitive.
      if (firstArg && firstArg.type === 'union' && Array.isArray(firstArg.members)) {
        const members = firstArg.members.map((member) => ({
          type: 'reference',
          name: 'Required',
          args: [member],
        }));
        return recurse(value, {
          type: 'union',
          members,
        }, loc, name, critical, warn, depth + 1);
      }
      if (firstArg && firstArg.type === 'indexedAccess') {
        const access = validators.createTypeFromIndexedAccess ?? createTypeFromIndexedAccess;
        const resolved = access ? access(firstArg, () => undefined) : undefined;
        if (resolved !== undefined) {
          return recurse(
            value,
            {
              type: 'reference',
              name: 'Required',
              args: [resolved],
            },
            loc,
            name,
            critical,
            warn,
            depth + 1,
          );
        }
      }
      const isWrapper = firstArg?.type === 'reference' && firstArg?.args?.length;
      const wrapperName = isWrapper ? firstArg.name : '';
      const isTransparent = wrapperName === 'NonNullable' || wrapperName === 'Readonly';
      const isNoInfer = wrapperName === 'NoInfer';
      if (isTransparent || isNoInfer) {
        const [unwrapped] = firstArg.args;
        return recurse(
          value,
          {
            type: 'reference',
            name: 'Required',
            args: [unwrapped],
          },
          loc,
          name,
          critical,
          warn,
          depth + 1,
        );
      }
      if (typeof firstArg === 'string' && typedefs[firstArg]) {
        const aliased = typedefs[firstArg];
        const isBare = typeof aliased === 'string' && !typedefs[aliased] && !classes[aliased];
        if (isBare) {
          return recurse(
            value,
            {
              type: 'reference',
              name: 'Required',
              args: [aliased],
            },
            loc,
            name,
            critical,
            warn,
            depth + 1,
          );
        }
      }
      if (firstArg && firstArg.type === 'reference' && typedefs[firstArg.name]) {
        const instanceRequired = instantiateReference(firstArg, warn);
        const isBare = typeof instanceRequired === 'string';
        const isKnown = isBare && (typedefs[instanceRequired] || classes[instanceRequired]);
        if (isBare && !isKnown) {
          return recurse(
            value,
            {
              type: 'reference',
              name: 'Required',
              args: [instanceRequired],
            },
            loc,
            name,
            critical,
            warn,
            depth + 1,
          );
        }
      }
      // `any`/`unknown`/template literals/`keyof` behave exactly like under
      // Partial (see above): signatures bag, bare object, identity.
      if (firstArg === 'any') {
        return recurse(
          value,
          {
            type: 'object',
            properties: {},
            indexSignatures: [
              {
                type: 'indexSignature',
                indexType: 'any',
                indexParameters: [{
                  type: 'parameter',
                  paramType: 'string',
                  name: 'k',
                }],
              },
              {
                type: 'indexSignature',
                indexType: 'any',
                indexParameters: [{
                  type: 'parameter',
                  paramType: 'number',
                  name: 'n',
                }],
              },
            ],
          },
          loc,
          name,
          critical,
          warn,
          depth + 1,
        );
      }
      if (firstArg === 'unknown') {
        return recurse(value, {
          type: 'object',
        }, loc, name, critical, warn, depth + 1);
      }
      if (firstArg && (firstArg.type === 'templateLiteral' || firstArg.type === 'keyof')) {
        return recurse(value, firstArg, loc, name, critical, warn, depth + 1);
      }
      const objects = resolveObjectArgs(firstArg, warn);
      if (objects.length) {
        // Required is shallow: only top-level optionality is stripped.
        const members = objects.map((object) => {
          const properties = {};
          for (const key of Object.keys(object.properties ?? {})) {
            const prop = object.properties[key];
            properties[key] = prop && typeof prop === 'object' ? {
              ...prop,
              optional: false,
            } : prop;
          }
          const out = {
            type: 'object',
            properties,
          };
          if (Array.isArray(object.indexSignatures)) {
            out.indexSignatures = object.indexSignatures;
          }
          return out;
        });
        return recurse(
          value,
          members.length === 1 ? members[0] : {
            type: 'union',
            members,
          },
          loc,
          name,
          critical,
          warn,
          depth + 1,
        );
      }
      // `Required<number>` is `number`, mirroring Partial passthrough
      // (`any`/`unknown` take their dedicated shapes above).
      if (typeof firstArg === 'string') {
        if (!typedefs[firstArg] && !classes[firstArg]) {
          const primitives = new Set(['never',
            'null',
            'undefined',
            'void',
            'string',
            'number',
            'boolean',
            'bigint',
            'symbol',
            'Function',
            'CallableFunction',
            'NewableFunction',
            'function',
            'new',
            'ObjectConstructor',
            'IArguments',
            'ArrayBufferView']);
          const isQuoted = firstArg.length >= 2 &&
            ((firstArg[0] === '"' && firstArg[firstArg.length - 1] === '"') ||
             (firstArg[0] === "'" && firstArg[firstArg.length - 1] === "'"));
          if (primitives.has(firstArg) || isQuoted) {
            return recurse(value, firstArg, loc, name, critical, warn, depth + 1);
          }
        }
      }
      if (typeof firstArg === 'number' || typeof firstArg === 'boolean') {
        return recurse(value, firstArg, loc, name, critical, warn, depth + 1);
      }
      // Functions and arrays pass through like primitives do; Required only
      // strips object optionality, which neither of them carries. Bare
      // signatures collapse to `{}` just like under Partial (see above).
      if (firstArg && (firstArg.type === 'function' || firstArg.type === 'new')) {
        return recurse(value, {
          type: 'object',
        }, loc, name, critical, warn, depth + 1);
      }
      if (firstArg && firstArg.type === 'array') {
        return recurse(value, firstArg, loc, name, critical, warn, depth + 1);
      }
      // `Required` strips tuple member optionality but keeps element types
      // (including `| undefined`) exactly like it keeps property types.
      if (firstArg && firstArg.type === 'tuple' && Array.isArray(firstArg.elements)) {
        const elements = firstArg.elements.map((element) => {
          if (element && element.type === 'tupleMember') {
            return {
              ...element,
              optional: false,
            };
          }
          return element;
        });
        return recurse(
          value,
          {
            ...firstArg,
            type: 'tuple',
            elements,
          },
          loc,
          name,
          critical,
          warn,
          depth + 1,
        );
      }
      // Decidable conditions resolve to a branch first, mirroring Partial.
      if (firstArg !== undefined) {
        let target = firstArg;
        for (let i = 0; i < 10; i++) {
          if (typeof target === 'string' && typedefs[target]) {
            target = typedefs[target];
            continue;
          }
          if (target && target.type === 'reference' && typedefs[target.name]) {
            const instance = instantiateReference(target, warn);
            if (!instance || instance === target) {
              break;
            }
            target = instance;
            continue;
          }
          break;
        }
        if (target && target.type === 'condition') {
          const decision = evaluateCondition(target.checkType, target.extendsType, warn);
          if (decision === true) {
            return recurse(
              value,
              {
                type: 'reference',
                name: 'Required',
                args: [target.trueType],
              },
              loc,
              name,
              critical,
              warn,
              depth + 1,
            );
          }
          if (decision === false) {
            return recurse(
              value,
              {
                type: 'reference',
                name: 'Required',
                args: [target.falseType],
              },
              loc,
              name,
              critical,
              warn,
              depth + 1,
            );
          }
        }
      }
      // `Required` keeps record values exactly (it never strips undefined).
      if (firstArg && firstArg.type === 'record') {
        return recurse(value, firstArg, loc, name, critical, warn, depth + 1);
      }
      warn('Required requires an object type argument.', {expect});
      return false;
    }
    case 'Awaited': {
      if (!firstArg) {
        warn('Awaited requires one type argument.', {expect});
        return false;
      }
      let inner = firstArg;
      for (let i = 0; i < 10 && inner && inner.type === 'promise'; i++) {
        inner = inner.elementType;
      }
      // Unwrap to the fulfillment type: a Promise is never assignable to
      // its own Awaited type (matching tsc), only the resolved value is.
      // A bare `Promise` without an element type unwraps to `unknown`:
      // the fulfillment could be nullish, so only non-nullish passes.
      return recurse(value, inner ?? 'unknown', loc, name, critical, warn, depth + 1);
    }
    case 'ConstructorParameters':
    case 'Parameters': {
      const tuple = parametersTuple(firstArg);
      if (!tuple) {
        warn(`${expect.name} requires a function type with known parameters.`, {expect});
        return false;
      }
      return recurse(value, tuple, loc, name, critical, warn, depth + 1);
    }
    case 'ReturnType': {
      if (!firstArg) {
        warn('ReturnType requires one type argument.', {expect});
        return false;
      }
      if (isUnknownSignature(firstArg)) {
        return true;
      }
      const aliased = typeof firstArg === 'string' && typedefs[firstArg];
      const resolved = aliased ? typedefs[firstArg] : firstArg;
      const isObject = resolved && typeof resolved === 'object';
      const isCallable = isObject && (resolved.type === 'function' || resolved.type === 'new');
      const ret = isCallable ? resolved.ret : undefined;
      if (ret === undefined) {
        warn('ReturnType requires a function type with a known return type.', {expect});
        return false;
      }
      return recurse(value, ret, loc, name, critical, warn, depth + 1);
    }
    case 'NoInfer': {
      // Blocks inference in TypeScript; the runtime shape is unchanged.
      if (!firstArg) {
        warn('NoInfer requires one type argument.', {expect});
        return false;
      }
      return recurse(value, firstArg, loc, name, critical, warn, depth + 1);
    }
    case 'Uppercase':
    case 'Lowercase':
    case 'Capitalize':
    case 'Uncapitalize': {
      if (firstArg === undefined) {
        warn(`${refName} requires one type argument.`, {expect});
        return false;
      }
      const resolved = resolveForExtends(firstArg, warn) ?? firstArg;
      if (resolved && resolved.type === 'union' && Array.isArray(resolved.members)) {
        // Intrinsics distribute over unions, like TypeScript does.
        const members = [];
        for (const member of resolved.members) {
          if (typeof member !== 'string' || stripLiteral(member) === member) {
            warn(`${refName} needs string literals or string.`, {expect});
            return false;
          }
          members.push(`"${applyStringIntrinsic(refName, stripLiteral(member))}"`);
        }
        return recurse(value, {
          type: 'union',
          members,
        }, loc, name, critical, warn, depth + 1);
      }
      if (typeof resolved === 'string') {
        const stripped = stripLiteral(resolved);
        if (stripped !== resolved) {
          const expected = applyStringIntrinsic(refName, stripped);
          if (value !== expected) {
            warn(`Expected ${expected}.`, {value, expect});
          }
          return value === expected;
        }
        if (resolved === 'string') {
          if (typeof value !== 'string' || !checkStringIntrinsic(refName, value)) {
            warn(`Expected ${refName}<string>.`, {value, expect});
            return false;
          }
          return true;
        }
      }
      warn(`${refName} needs a string literal or string argument.`, {expect});
      return false;
    }
    case 'Iterable':
    case 'IterableIterator':
      if (value === null || value === undefined) {
        warn(`Expected ${refName}, got ${value}.`, {value});
        return false;
      }
      if (typeof value[Symbol.iterator] !== 'function') {
        warn(`Expected ${refName} with [Symbol.iterator].`, {value});
        return false;
      }
      if (firstArg && isArrayValue(value)) {
        return validators.validateArrayLike(value, expect, loc, name, critical, warn, depth + 1);
      }
      return true;
    case 'AsyncIterable':
    case 'AsyncIterableIterator':
      if (value === null || value === undefined) {
        warn(`Expected ${refName}, got ${value}.`, {value});
        return false;
      }
      if (typeof value[Symbol.asyncIterator] !== 'function') {
        warn(`Expected ${refName} with [Symbol.asyncIterator].`, {value});
        return false;
      }
      return true;
  }
  if (typedefs[refName] && !classes[refName]) {
    const params = typedefTemplates[refName];
    if (args?.length && params?.length) {
      // Generic typedef: instantiate via the shared memoized path instead of
      // cloning the whole tower per value (pure substitution, frozen once).
      const instance = instantiateReference(expect, warn);
      const argsKey = canonicalKey(args);
      return checkNamedType(
        value,
        argsKey === undefined ? undefined : `${refName}<${argsKey}>`,
        () => recurse(value, instance, loc, name, critical, warn, depth + 1),
      );
    }
    if (args?.length) {
      const message = `Generic typedef '${refName}' with type arguments isn't supported yet.`;
      warn(`${message} Validating against raw typedef.`, {expect});
    }
    return checkNamedType(
      value,
      refName,
      () => recurse(value, typedefs[refName], loc, name, critical, warn, depth + 1),
    );
  }
  if (libraryTypes[refName] && !classes[refName]) {
    return libraryTypes[refName](value);
  }
  if (classes[refName]) {
    // A class reference with type arguments (e.g. three.js's `Node<vec4>`,
    // whose class declares no `@template`): no generic definition exists to
    // instantiate, so the arguments constrain nothing and validation stays
    // nominal — the same `instanceof` rule the bare class takes. This keeps
    // genuine nodes passing and plain objects failing for the right reason
    // instead of falling through to `unchecked` below.
    if (value instanceof classes[refName]) {
      return true;
    }
    // Tagged snapshots cross messaging as plain data: `instanceof` fails
    // because prototypes do not survive, so accept on the recorded
    // constructor name (same nominal rule the differ uses). Hand-forged
    // `$type` tags gain nothing a hand-built shape would not already give.
    return snapshotMatches(value, refName);
  }
  // Last resort when no live binding rode along (`ref` absent for
  // externals, circular imports, template params, member expressions):
  // exact spelling, then the overridable global table. Direct
  // `globalThis[name]` reads would bypass a blinded table, so the table
  // is the only environment reader here.
  const refCtorName = value && value.constructor ? value.constructor.name : undefined;
  if (refCtorName === refName) {
    return true;
  }
  const globalCtor = validators.lookupGlobalConstructor ?
    validators.lookupGlobalConstructor(refName) :
    undefined;
  if (typeof globalCtor === 'function') {
    try {
      if (value instanceof globalCtor) {
        return true;
      }
    } catch {
      return false;
    }
  }
  warn('unchecked', {
    value,
    type: 'reference',
    loc,
    name,
    expect,
  });
  return false;
}
export {validateReference};
