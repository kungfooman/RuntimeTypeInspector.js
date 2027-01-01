import {annotateOptional      } from './annotateOptional.js';
import {arrowArity            } from './arrowArity.js';
import {arrowInferredName     } from './arrowInferredName.js';
import {collectOverloadBlocks } from './jsdoc-parsing-depfree/collectOverloadBlocks.js';
import {defaultPath           } from './defaultPath.js';
import {dummyArityHead        } from './dummyArityHead.js';
import {freshKeyName          } from './freshKeyName.js';
import {overloadArity         } from './overloadArity.js';
import {overloadIgnoreSet     } from './overloadIgnoreSet.js';
import {overloadInspectionArgs} from './overloadInspectionArgs.js';
import {overloadNameKey       } from './overloadNameKey.js';
import {overloadSignatures    } from './overloadSignatures.js';
import {splitOverloadSections } from './jsdoc-parsing-depfree/splitOverloadSections.js';
import {requiredTypeofs       } from './expandType.js';
import {expandTypeDepFree     } from './expandTypeDepFree.js';
import {harvestClassShape     } from './harvestClassShape.js';
import {harvestTsTypedefs     } from './harvestTsTypedefs.js';
import {harvestLibTypedefs    } from './harvestLibTypedefs.js';
import {collectTypeNames      } from './collectTypeNames.js';
import {inferTypeFromDefault  } from './inferTypeFromDefault.js';
import {importedNames         } from './importedNames.js';
import {parseJsdocImports     } from './parseJsdocImports.js';
import {parseInlineParamType  } from './jsdoc-parsing-depfree/parseInlineParamType.js';
import {escapeName            } from './escapeName.js';
import {exportOf              } from './exportOf.js';
import {keepOnLine            } from './keepOnLine.js';
import {isPatternParam        } from './isPatternParam.js';
import {nodeIsFunctionLike    } from './nodeIsFunctionLike.js';
import {parseJSDoc            } from './jsdoc-parsing-depfree/parseJSDoc.js';
import {parseJSDocDocument    } from './jsdoc-parsing-depfree/parseJSDocDocument.js';
import {parseJSDocTypedef     } from './jsdoc-parsing-depfree/parseJSDocTypedef.js';
import {docReaderBoth         } from './jsdoc-parsing-ts/docReaderBoth.js';
import {markTypeofRequirements} from './markTypeofRequirements.js';
import {ignoredParamsIn       } from './ignoredParamsIn.js';
import {runtimeImportNames    } from './runtimeImportNames.js';
import {typeSourceWithRefs    } from './typeSourceWithRefs.js';
import {simplifyTypeToSource  } from './simplifyTypeToSource.js';
import {statReset             } from './stat.js';
import {Stringifier           } from './Stringifier.js';
/** @typedef {import('@babel/types').Node              } Node               */
/** @typedef {import('@babel/types').ClassMethod       } ClassMethod        */
/** @typedef {import('@babel/types').ClassPrivateMethod} ClassPrivateMethod */
/** @typedef {import('./stat.js').Stat                 } Stat               */
/**
 * @typedef {object} Options
 * @property {boolean} [forceCurly] - Determines whether curly braces are enforced in Stringifier.
 * @property {boolean} [validateDivision] - Whether division is validated.
 * @property {boolean} [inspectIndexedAccess] - Indicates whether indexed accesses
 * like `arr[i]` should be wrapped for bounds and integer validation. Disable
 * to drop indexed access inspection entirely. Defaults to true.
 * @property {import('./parseJSDoc.js').ExpandType} [expandType] - Expands type shorthands.
 * @property {string} [filename] - The name of a file to which the instance pertains.
 * @property {boolean} [addHeader] - Whether to add import declarations headers. Defaults to true.
 * @property {boolean} [reexportRuntime] - Whether the header re-exports the
 * runtime (`export * from '@runtime-type-inspector/runtime'`). Defaults to
 * true (UMD breakpoint builds rely on it); multi-entry bundling sets it to
 * false so entries do not re-export every helper through every module.
 * @property {string[]} [ignoreLocations] - Ignore these locations, known false-positives.
 * @property {string} [projectVersion] - Host project version funneled into
 * the emitted header via `setProjectVersion(...)`, so `Download log` meta
 * identifies the app build. Bundler plugins resolve it from their own
 * option or the host package.json.
 * @property {import('./jsdoc-parsing-ts/docReaderBoth.js').DocReader} [docReader] - Injectable
 * doc-reader probe running over every JSDoc comment at transpile time.
 * Absent unless set: import `docReaderBoth` from the transpiler and pass
 * it to observe depfree-vs-TS parity (warns on DRIFT in devtools).
 */
class Asserter extends Stringifier {
  /**
   * @param {Options} [options] - The options.
   */
  constructor({
    forceCurly = true,
    validateDivision = true,
    inspectIndexedAccess = true,
    expandType = expandTypeDepFree,
    filename,
    addHeader = true,
    reexportRuntime = true,
    ignoreLocations = [],
    projectVersion,
    docReader,
  } = {}) {
    super();
    this.forceCurly = forceCurly;
    this.validateDivision = validateDivision;
    this.inspectIndexedAccess = inspectIndexedAccess;
    // @todo collect every type + manually validate as test set
    // + implement expandType using Babel Flow type parser aswell
    this.expandType = expandType;
    this.filename = filename;
    this.addHeader = addHeader;
    this.reexportRuntime = reexportRuntime;
    this.ignoreLocations = ignoreLocations;
    this.projectVersion = projectVersion;
    // Fail closed: only a real function probes. Garbage (a typo, a
    // deleted key, a stale string) disables instead of enabling.
    /** @type {import('./jsdoc-parsing-ts/docReaderBoth.js').DocReader|undefined} */
    this.docReader = typeof docReader === 'function' ? docReader : undefined;
  }
  /** @type {Record<string, Stat>} */
  stats = {
    'ArrowFunctionExpression'  : {
      checked: 0,
      unchecked: 0,
    },
    'ClassMethod#constructor'  : {
      checked: 0,
      unchecked: 0,
    },
    'ClassMethod#get'          : {
      checked: 0,
      unchecked: 0,
    },
    'ClassMethod#method'       : {
      checked: 0,
      unchecked: 0,
    },
    'ClassMethod#set'          : {
      checked: 0,
      unchecked: 0,
    },
    'ClassPrivateMethod#get'   : {
      checked: 0,
      unchecked: 0,
    },
    'ClassPrivateMethod#method': {
      checked: 0,
      unchecked: 0,
    },
    'ClassPrivateMethod#set'   : {
      checked: 0,
      unchecked: 0,
    },
    'FunctionDeclaration'      : {
      checked: 0,
      unchecked: 0,
    },
    'FunctionExpression'       : {
      checked: 0,
      unchecked: 0,
    },
    'ObjectMethod'             : {
      checked: 0,
      unchecked: 0,
    },
  };
  /**
   * We expand type-asserted ArrowFunctionExpressions in order to add type assertions.
   * @override
   * @param {import("@babel/types").ArrowFunctionExpression} node - The Babel AST node.
   * @returns {string} Stringification of the node.
   */
  ArrowFunctionExpression(node) {
    const {async, body, generator, params/*, extra*/} = node;
    const {wrapper, keepName, nameKey} = this.overloadArrowHead(node, async, generator);
    if (!wrapper) {
      let plain = '';
      if (async) {
        plain += 'async ';
      }
      if (generator) {
        plain += ' * ';
      }
      plain += this.FunctionDeclarationParams(params);
      plain += ' =>';
      if (body.type === 'BlockStatement') {
        plain += this.toSource(body);
      } else {
        plain += ' {\n';
        plain += this.generateTypeChecks(node);
        const {spaces} = this;
        this.numSpaces++;
        plain += this.spaces + 'return ' + keepOnLine(this.toSource(body)) + ';\n';
        this.numSpaces--;
        plain += spaces;
        plain += '}';
      }
      return plain;
    }
    let out = '';
    if (keepName) {
      out += '({\n';
      this.numSpaces++;
      out += this.spaces + nameKey + ': ';
    }
    out += wrapper.open + '\n';
    this.numSpaces++;
    out += this.spaces + wrapper.store + '\n';
    out += this.spaces + wrapper.entry;
    out += this.FunctionDeclarationParams(params);
    out += ' =>';
    if (body.type === 'BlockStatement') {
      out += this.toSource(body);
    } else {
      out += ' {\n';
      out += this.generateTypeChecks(node);
      const {spaces} = this;
      this.numSpaces++;
      out += this.spaces + 'return ' + keepOnLine(this.toSource(body)) + ';\n';
      this.numSpaces--;
      out += spaces;
      out += '}';
    }
    out += '\n' + this.spaces + ')(' + wrapper.invocation + ');\n';
    this.numSpaces--;
    out += this.spaces + '}';
    if (keepName) {
      this.numSpaces--;
      out += '\n' + this.spaces + '})' + nameKey;
    }
    return out;
  }
  /**
   * Builds the dummy wrapper and static name key for an overloaded arrow.
   * Static literal keys keep the object shell that restores quoting on
   * Node 18 class fields; computed keys are captured outside the arrow by
   * the property emitters, so they need no shell here.
   * @param {import("@babel/types").ArrowFunctionExpression} node - The Babel AST node.
   * @param {boolean} isAsync - Whether the arrow is async.
   * @param {boolean} isGenerator - Whether the arrow is a generator.
   * @returns {{wrapper: object|null, keepName: boolean|null, nameKey: string}} Wrapper head.
   */
  overloadArrowHead(node, isAsync, isGenerator) {
    const sections = splitOverloadSections(collectOverloadBlocks(node, this.parents));
    let wrapper = null;
    if (sections.overloads.length) {
      wrapper = dummyArityHead(node, this.overloadArityOf(node), isAsync, isGenerator);
      node.rtiOverloadArguments = wrapper.callName;
      node.rtiOverloadWrapper = wrapper;
    } else if (this.arrowNeedsArguments(node)) {
      // The wrapper sits where the arrow sat, so it infers the same name.
      wrapper = dummyArityHead(node, arrowArity(node), isAsync, isGenerator);
      node.rtiOverloadArguments = wrapper.callName;
    }
    let arrowName = null;
    if (sections.overloads.length) {
      arrowName = arrowInferredName(node, this.parent);
    }
    const keepName = Boolean(arrowName !== null && !node.rtiOverloadKeyName);
    const nameKey = keepName ? overloadNameKey(null, arrowName) : '';
    return {wrapper, keepName, nameKey};
  }
  /**
   * Routes a default inside a documented, destructured parameter through a
   * check, because the passed argument does not contain it.
   * @override
   * @param {import('@babel/types').AssignmentPattern} node - The Babel AST node.
   * @returns {string} Stringification of the node.
   */
  AssignmentPattern(node) {
    const expectation = this.defaultExpectation();
    if (!expectation) {
      return super.AssignmentPattern(node);
    }
    const {left, right} = node;
    let value = this.toSource(right);
    const functions = ['ArrowFunctionExpression', 'FunctionExpression', 'ClassExpression'];
    if (left.type === 'Identifier' && functions.includes(right.type)) {
      // An anonymous function takes its name from the variable it is assigned
      // to, which only works while nothing stands between the two.
      value = `{${left.name}: ${value}}.${left.name}`;
    }
    return `${this.toSource(left)} = inspectDefault(${value}, ${expectation})`;
  }
  /**
   * Finds the documented name of a destructured parameter that gets checked.
   * @param {import('@babel/types').Function} fnNode - The function.
   * @param {number} index - Position of the parameter.
   * @returns {string|undefined} Its name in the JSDoc, undefined when the
   * parameter is no pattern, not documented or ignored.
   */
  checkedPatternName(fnNode, index) {
    const name = Object.keys(this.getJSDoc(fnNode)?.params ?? {})[index];
    if (!isPatternParam(fnNode.params[index])) {
      return undefined;
    }
    const ignored = overloadIgnoreSet(this.getLeadingComment(fnNode));
    const isIgnored = ignored instanceof Set && ignored.has(name);
    return isIgnored || this.nodeHasParamName(fnNode, name) ? undefined : name;
  }
  /**
   * Describes what the default being emitted is checked against.
   * @returns {string|undefined} Source of the remaining `inspectDefault`
   * arguments, undefined when the default belongs to no documented pattern.
   */
  defaultExpectation() {
    const {parents, spaces} = this;
    const start = parents.findLastIndex(nodeIsFunctionLike);
    const fnNode = parents[start];
    const nodes = parents.slice(start + 1);
    const index = fnNode?.params?.indexOf(nodes[0]) ?? -1;
    const name = index === -1 ? undefined : this.checkedPatternName(fnNode, index);
    const path = defaultPath(nodes);
    if (name === undefined || !path) {
      return undefined;
    }
    const loc = this.getName(fnNode);
    if (this.ignoreLocations.includes(loc)) {
      return undefined;
    }
    const {
      params = {},
      templates: ownTemplates,
    } = this.getJSDoc(fnNode) ?? {};
    const templates = {
      ...this.getScopeTemplates(fnNode),
      ...ownTemplates,
    };
    // Written-out properties resolve right here, so a bag of options does not
    // repeat its whole type for every default. The rest resolves at runtime.
    let expect = params[name];
    while (Object.hasOwn(expect.properties ?? {}, path[0])) {
      expect = expect.properties[path.shift()];
    }
    const type = typeSourceWithRefs(expect, parents, fnNode);
    const parts = [
      type.replaceAll('\n', '\n' + spaces),
      JSON.stringify(path),
      `'${escapeName(loc)}'`,
      `'${escapeName(name)}'`,
    ];
    if (Object.keys(templates).length) {
      parts.push(JSON.stringify(templates));
    }
    return parts.join(', ');
  }
  /**
   * Whether a check of this arrow reads an argument as it was passed. Arrows
   * have no `arguments` of their own: the name throws in a module and reads
   * the enclosing function's arguments otherwise, so such an arrow needs the
   * wrapper that stores them.
   * @param {import('@babel/types').ArrowFunctionExpression} node - Arrow node.
   * @returns {boolean} True when the arrow needs stored arguments.
   */
  arrowNeedsArguments(node) {
    return node.params.some((_, index) => this.checkedPatternName(node, index) !== undefined);
  }
  /**
   * Counts the dummy parameters an overload arrow wrapper needs.
   * @param {import('@babel/types').ArrowFunctionExpression} node - Arrow node.
   * @returns {number} Required parameter count, else zero.
   */
  overloadArityOf(node) {
    return overloadArity(node, this.parents);
  }
  /**
   * Decides whether a property keeps plain emission.
   * @param {import('@babel/types').ObjectProperty} node - Object property.
   * @param {import('@babel/types').Node|null} value - Property value.
   * @returns {boolean} True when the property stays untouched.
   */
  keepPlainProperty(node, value) {
    if (!node.computed) {
      return true;
    }
    if (!value) {
      return true;
    }
    if (value.type !== 'ArrowFunctionExpression') {
      return true;
    }
    if (arrowInferredName(value, node) !== null) {
      return true;
    }
    return this.overloadArityOf(value) === 0;
  }
  /**
   * Decides whether a class field arrow keeps plain emission.
   * @param {import('@babel/types').Node} node - Class field node.
   * @param {import('@babel/types').Node|null} value - Field value.
   * @returns {boolean} True when the field stays untouched.
   */
  keepPlainClassField(node, value) {
    if (!node.computed) {
      return true;
    }
    if (!value) {
      return true;
    }
    if (value.type !== 'ArrowFunctionExpression') {
      return true;
    }
    if (arrowInferredName(value, node) !== null) {
      return true;
    }
    return !this.hasFieldOverloads(node, value);
  }
  /**
   * Reports whether a class field carries overload documentation. A
   * rest-only or zero-parameter arrow still needs the captured key: its
   * wrapper has arity zero but its name still comes from the capture.
   * Docs live on the field while params live on the arrow, so the field
   * supplies the section lookup with the arrow appended for the walk-up.
   * @param {import('@babel/types').Node} node - Class field node.
   * @param {import('@babel/types').Node} value - Field arrow value.
   * @returns {boolean} True when overload sections exist.
   */
  hasFieldOverloads(node, value) {
    const parents = [...this.parents, value];
    const sections = splitOverloadSections(collectOverloadBlocks(node, parents));
    return sections.overloads.length > 0;
  }
  /**
   * Counts the dummy parameters a class-field overload wrapper needs.
   * Docs live on the field while params live on the arrow, so the field
   * supplies the section lookup and the arrow supplies the parameter list.
   * @param {import('@babel/types').Node} node - Class field node.
   * @param {import('@babel/types').Node} value - Field arrow value.
   * @returns {number} Required parameter count, else zero.
   */
  fieldOverloadArity(node, value) {
    if (!this.hasFieldOverloads(node, value)) {
      return 0;
    }
    return arrowArity(value);
  }
  /**
   * Emits a class field whose computed arrow needs a captured key. The
   * captured key carries the coerced field key into the value, so each
   * instance evaluates the outer expression once and the inner object
   * restores the inferred name on every engine.
   * @param {import('@babel/types').Node} node - Class field node.
   * @param {string} key - Source of the computed field key.
   * @param {string} arrow - Source of the overloaded arrow.
   * @param {string} keyName - Carrier holding the coerced key.
   * @returns {string} Stringification of the field.
   */
  capturedClassField(node, key, arrow, keyName) {
    const prefix = node.static ? 'static ' : '';
    const fieldKey = `overloadPropertyKey((${key}))`;
    const entry = `((${keyName}) => ({`;
    const carrier = `[${keyName}]: ${arrow}`;
    const close = '}))';
    let out = `${this.spaces}${prefix}[${fieldKey}] = ${entry}\n`;
    this.numSpaces++;
    this.numSpaces++;
    out += `${this.spaces}${carrier}\n`;
    this.numSpaces--;
    this.numSpaces--;
    out += `${this.spaces}${close}(` + fieldKey + `)[` + fieldKey + `];`;
    return out;
  }
  /**
   * Emits a class field, capturing the computed key when an overloaded
   * arrow needs it for its inferred name.
   * @override
   * @param {import("@babel/types").Node} node - The Babel AST node.
   * @returns {string} Stringification of the node.
   */
  ClassProperty(node) {
    const {value} = node;
    if (this.keepPlainClassField(node, value)) {
      return super.ClassProperty(node);
    }
    const keyName = freshKeyName(node);
    const key = this.toSource(node.key);
    const arrow = this.toSource(value);
    return this.capturedClassField(node, key, arrow, keyName);
  }
  /**
   * Captures a dynamic object key outside the arrow that uses it. A spread
   * preserves evaluation order and makes the captured key local to this one
   * property, including when object creation is reentrant.
   * @override
   * @param {import('@babel/types').Node} node - Object property.
   * @returns {string} Stringification of the property.
   */
  ObjectProperty(node) {
    const {value} = node;
    if (this.keepPlainProperty(node, value)) {
      return super.ObjectProperty(node);
    }
    const keyName = freshKeyName(node);
    const key = this.toSource(node.key);
    const arrow = this.toSource(value);
    const capturedKey = `overloadPropertyKey((${key}))`;
    const spreadOpen = `...(${keyName} => ({`;
    const carrier = `[${keyName}]: ${arrow}`;
    const spreadClose = '}))';
    let out = `${this.spaces}${spreadOpen}\n`;
    this.numSpaces++;
    this.numSpaces++;
    out += `${this.spaces}${carrier}\n`;
    this.numSpaces--;
    this.numSpaces--;
    out += `${this.spaces}${spreadClose}(${capturedKey})`;
    return out;
  }
  /**
   * @override
   * @param {import("@babel/types").FunctionDeclaration} node - The Babel AST node.
   * @returns {string} Stringification of the node.
   */
  FunctionDeclaration(node) {
    const {async, generator, id} = node;
    const out = super.FunctionDeclaration(node);
    // Every named function is a potential constructor (cannon.js builds its
    // whole hierarchy from `function World()` plus prototype writes): without
    // registration a bundled rename (`World` to `World$1`) breaks every
    // name-based check in modules that never required the class, because the
    // identity fast path (`ref`) only fires when the binding is in scope.
    // Async and generator functions cannot be constructed, so they stay out:
    // their missing `prototype` would throw inside the `instanceof` checks.
    if (id && id.name && !async && !generator) {
      const id_ = this.toSource(id);
      // Own line like the class form: `Stringifier.ClassDeclaration`
      // ends its output with a newline, but the function form ends at
      // the closing brace, so the call needs its own line prefix.
      return `${out}\n${this.spaces}registerClass(${id_}, '${id.name}');`;
    }
    return out;
  }
  /**
   * @override
   * @param {import("@babel/types").ClassDeclaration} node - The Babel AST node.
   * @returns {string} Stringification of the node.
   */
  ClassDeclaration(node) {
    const {id} = node;
    const id_ = this.toSource(id);
    let out = super.ClassDeclaration(node);
    if (id && id.name) {
      // Canonical spelling rides along by value: after minification the
      // binding (and `constructor.name`) may be `e`, but the string here
      // was frozen at instrument time, so registration, tags and the
      // diagnosis path keep the original name.
      out += `${this.spaces}registerClass(${id_}, '${id.name}');`;
    } else {
      out += `${this.spaces}registerClass(${id_});`;
    }
    const harvested = harvestClassShape(node, {
      expandType: this.expandType,
      warn: this.warn.bind(this),
    });
    if (harvested) {
      // Hand-written typedefs win: emitting a second registerTypedef for the
      // same name would be last-wins deterministic but noisy, so the harvest
      // step skips names already present in this.typedefs (populated in File).
      if (this.typedefs[harvested.name]) {
        const {name} = harvested;
        this.warn(`harvestClassShape: skipping '${name}', typedef wins`);
      } else {
        const json = simplifyTypeToSource(harvested.shape);
        out += `\n${this.spaces}registerTypedef('${harvested.name}', ${json});`;
      }
    }
    return out;
  }
  /**
   * Finds the closest ancestor of the given node that matches the specified type.
   *
   * @param {Node} node - The starting node to search from.
   * @param {T} type - Type name of the node to search for.
   * @template {Node['type']} T
   * @returns {Extract<Node, {type: T}>|undefined} First ancestor of the type.
   */
  findParentOfType(node, type) {
    const currentIndex = this.parents.findLastIndex(_ => _ === node);
    return this.parents.findLast((_, i) => {
      if (i > currentIndex) {
        return false;
      }
      return _.type === type;
    });
  }
  /**
   * Alternatively "import * as rti from ..." would also prevent
   * "Unused external imports" warnings.
   * @todo
   * Once we went over every node, we can see if we really require
   * registerTypedef, registerClass etc.
   * @param {import('@babel/types').File|import('@babel/types').Program} [ast] - Optional parsed
   * program: names the file already imports from the runtime are left out of
   * the header import, so bundlers never see the same binding twice. Imports
   * under other specifiers or aliased bindings still get the full header
   * (a loud duplicate beats silently calling the wrong function).
   * @returns {string} The import declaration header for importing RTI.
   * @override
   */
  getHeader(ast) {
    if (!this.addHeader) {
      return '';
    }
    let header = super.getHeader();
    const names = [
      'inspectDefault',
      'inspectIndexedAccess',
      'inspectType',
      'inspectTypeWithTemplates',
      'markFresh',
      'markFreshSpread',
      'youCanAddABreakpointHere',
      'registerVariable',
    ];
    if (this.hasOverloadChecks || ast?.comments?.some((comment) => /@overload\b/.test(comment.value))) {
      names.push('inspectOverloads', 'overloadPropertyKey');
    }
    if (this.validateDivision) {
      names.push('validateDivision');
    }
    names.push('registerTypedef', 'registerClass', 'registerImportNamespaceSpecifier');
    if (this.projectVersion !== undefined && this.projectVersion !== null) {
      names.push('setProjectVersion');
    }
    const skip = ast ? runtimeImportNames(ast) : new Set();
    const wanted = names.filter((name) => !skip.has(name));
    header += `import {${wanted.join(', ')}} from '@runtime-type-inspector/runtime';\n`;
    // Prevent tree-shaking in UMD build so we can always "add a breakpoint here".
    // Multi-entry bundling disables this: every instrumented module
    // re-exporting the runtime turns every entry into a runtime exporter,
    // and Rollup answers the cycle by cloning the runtime per entry.
    if (this.reexportRuntime) {
      header += "export * from '@runtime-type-inspector/runtime';\n";
    }
    if (this.projectVersion !== undefined && this.projectVersion !== null) {
      header += `setProjectVersion(${JSON.stringify(this.projectVersion)});\n`;
    }
    return header;
  }
  /**
   * Node holding the leading comments for an arrow function expression.
   *
   * Travels up the syntax tree from the given node to find a parent node
   * with leading comments. Bounded by function boundaries or a
   * 'CallExpression' node.
   * @param {Node} node - Arrow function expression to find comments for.
   * @returns {Node|undefined} Node with leading comments, or `undefined`.
   */
  getLeadingCommentsNodeForArrowFunctionExpression(node) {
    const {parents} = this;
    let i = parents.findLastIndex(_ => _ === node);
    let parent = parents[i];
    if (parent.leadingComments) {
      return parent;
    }
    // Skip now, if we find another function first,
    // there is no JSDoc for our function anymore.
    // Not interested in our start node if it didn't
    // contain leadingComments.
    i--;
    while (i >= 0) {
      parent = parents[i];
      //if (parent.type === 'CallExpression') {
      //  break;
      //}
      if (nodeIsFunctionLike(parent)) {
        break;
      }
      if (parent.leadingComments) {
        if (parent.type === 'VariableDeclaration') {
          const comments = parent.leadingComments;
          const lastComment = comments[comments.length - 1];
          const endsBefore = lastComment?.loc?.end.line;
          const startsAt = parent.loc?.start.line;
          const isStatementDoc = Boolean(startsAt && endsBefore + 1 === startsAt);
          if (isStatementDoc) {
            const declarator = parents[i + 1];
            const direct = declarator?.type === 'VariableDeclarator' && declarator.init === node;
            if (!direct) {
              break;
            }
          }
        }
        return parent;
      }
      i--;
    }
  }
  /**
   * Emits a warning message to the console, optionally prefixed with the instance's filename.
   * @param {...any} args - A list of arguments to be passed to the console.warn function.
   */
  warn(...args) {
    if (this.filename) {
      console.warn("[WARN]", this.filename);
    }
    console.warn(...args);
  }
  getLeadingCommentsNodeForFunctionExpression(node) {
    const {parents} = this;
    let i = parents.findLastIndex(_ => _ === node);
    let parent = parents[i];
    if (parent.leadingComments) {
      return parent;
    }
    // Skip now, if we find another function first,
    // there is no JSDoc for our function anymore.
    // Not interested in our start node if it didn't
    // contain leadingComments.
    i--;
    while (i >= 0) {
      parent = parents[i];
      //if (parent.type === 'CallExpression') {
      //  break;
      //}
      if (nodeIsFunctionLike(parent)) {
        break;
      }
      if (parent.leadingComments) {
        if (parent.type === 'VariableDeclaration') {
          const comments = parent.leadingComments;
          const lastComment = comments[comments.length - 1];
          const endsBefore = lastComment?.loc?.end.line;
          const startsAt = parent.loc?.start.line;
          const isStatementDoc = Boolean(startsAt && endsBefore + 1 === startsAt);
          if (isStatementDoc) {
            // Docblock directly above the statement: TypeScript-like cascade,
            // only direct declarator initializers inherit it. Functions nested
            // deeper (e.g. inside object literals) do not.
            const declarator = parents[i + 1];
            const direct = declarator?.type === 'VariableDeclarator' && declarator.init === node;
            if (!direct) {
              break;
            }
          }
        }
        return parent;
      }
      i--;
    }
    /** @todo Convert every file in test/typechecking/*.mjs into a unit test. */
    // Old way:
    // if (node.leadingComments) {
    //   return node.leadingComments;
    // }
    // node = this.findParentOfType(node, 'ExpressionStatement');
    // if (!node) {
    //   node = this.parents.findLast(_ => _.type === 'VariableDeclaration');
    //   if (!node) {
    //     return;
    //   }
    // }
  }
  /**
   * @param {Node} node - The Babel AST node.
   * @returns {string|undefined} The JSDoc comment of `node`.
   */
  getLeadingComment(node) {
    if (node.type === 'BlockStatement') {
      node = this.parent;
    }
    let {leadingComments} = node;
    // Receive the leadingComments from the ExpressionStatement, not the FunctionExpression itself.
    if (node.type === 'FunctionExpression') {
      const tmp = this.getLeadingCommentsNodeForFunctionExpression(node);
      leadingComments = tmp?.leadingComments;
    }
    // Receive the leadingComments from the export, if FunctionDeclaration has none
    if (!leadingComments) {
      if (node.type === 'FunctionDeclaration') {
        leadingComments = exportOf(node, this.parents)?.leadingComments;
      }
      if (node.type === 'ArrowFunctionExpression') {
        const tmp = this.getLeadingCommentsNodeForArrowFunctionExpression(node);
        leadingComments = tmp?.leadingComments;
      }
    }
    if (leadingComments && leadingComments.length) {
      const lastComment = leadingComments[leadingComments.length - 1];
      if (lastComment.type === "CommentBlock") {
        return lastComment.value;
      }
    }
  }
  /**
   * @param {Node} node - The Babel AST node.
   * @todo ESLint problem:
   * returns {import('./parseJSDoc.js').ParseJSDocReturnType} The return value of `parseJSDoc`
   * returns {Record<string, import('./parseJSDoc.js').ExpandTypeReturnType> | undefined} The
   * return value of `parseJSDoc`.
   * @returns {Record<string, any>|undefined} asd
   */
  getJSDoc(node) {
    let comment = this.getLeadingComment(node);
    const sections = splitOverloadSections(collectOverloadBlocks(node, this.parents));
    if (sections.overloads.length) {
      comment = sections.impl || '';
    }
    if (sections.overloads.length && !comment) {
      return {
        templates: undefined,
        params: {},
      };
    }
    if (!comment) {
      return;
    }
    if (comment.includes('@event')) {
      return;
    }
    if (ignoredParamsIn(comment) === 'all') {
      return;
    }
    // Live reader probe: runs the injected docReader over every comment
    // at transpile time (e.g. `docReaderBoth` for depfree-vs-TS drift
    // warns in devtools). Fail closed: only a real function probes.
    if (typeof this.docReader === 'function') {
      this.docReader(comment);
    }
    // Need to do same resolving as in: this.getLeadingComment(node)
    if (node.type === 'BlockStatement') {
      node = this.parent;
    }
    if (node.type === 'ClassMethod') {
      if (node.kind === 'get') {
        // JSDoc on a getter is just some documentation.
        return;
      } else if (node.kind === 'set') {
        if (node.params.length !== 1) {
          this.warn("getJSDoc> setters require exactly one argument");
        }
        const {setter} = parseJSDocDocument(comment, this.expandType);
        if (!setter) {
          return;
        }
        const paramName = this.getNameOfParam(node.params[0]);
        const params = {
          [paramName]: setter,
        };
        return {
          templates: undefined,
          params,
        };
      }
    }
    const {templates, params} = parseJSDocDocument(comment, this.expandType);
    if (!templates && !params) {
      return;
    }
    return {templates, params};
  }
  /**
   * Reads `@template` bindings from every lexically enclosing scope, outer
   * to inner: classes (declaration or expression, incl. `export` wrappers)
   * and functions with their own `@template` tags. Class templates scope
   * over the constructor and methods, mirroring TypeScript:
   * `new Asset('x', ...)` infers `K` from the constructor's `@param {K}`
   * occurrences. Inner scopes shadow outer names on conflict.
   * @param {Node} node - The function or block node being checked.
   * @returns {Record<string, any>|undefined} Merged scope templates or undefined.
   */
  getScopeTemplates(node) {
    let fnNode = node;
    if (node.type === 'BlockStatement') {
      fnNode = this.parent;
    }
    const anchorIdx = this.parents.findLastIndex(_ => _ === node);
    if (anchorIdx === -1) {
      return;
    }
    let merged;
    for (let i = 0; i <= anchorIdx; i++) {
      const ancestor = this.parents[i];
      if (!ancestor || ancestor === fnNode) {
        // Never inherit the node's own bindings: they merge separately and win.
        continue;
      }
      let templates;
      const isClass = ancestor.type === 'ClassDeclaration' || ancestor.type === 'ClassExpression';
      if (isClass || nodeIsFunctionLike(ancestor)) {
        templates = this.templatesOf(ancestor);
      }
      if (templates) {
        merged = {
          ...merged,
          ...templates,
        };
      }
    }
    return merged;
  }
  /**
   * Reads the `@template` bindings off one node: classes (declaration or
   * expression, incl. `export` wrappers) and functions with their own
   * `@template` tags, resolving the same wrappers the node's own JSDoc
   * lookup uses.
   * @param {Node} node - The class or function-like node.
   * @returns {Record<string, any>|undefined} Its templates or undefined.
   */
  templatesOf(node) {
    let {leadingComments} = node;
    if (!leadingComments && (node.type === 'ClassDeclaration' || node.type === 'ClassExpression')) {
      leadingComments = exportOf(node, this.parents)?.leadingComments;
      if (!leadingComments && node.type === 'ClassExpression') {
        // `/** @template K */ const Box = class {...}`: the comment lives on
        // the declaration, mirroring function-expression handling.
        const varDecl = this.findParentOfType(node, 'VariableDeclaration');
        if (varDecl) {
          leadingComments = varDecl.leadingComments;
          leadingComments ??= exportOf(varDecl, this.parents)?.leadingComments;
        }
      }
    } else if (!leadingComments && node.type === 'FunctionDeclaration') {
      leadingComments = exportOf(node, this.parents)?.leadingComments;
    } else if (!leadingComments && node.type === 'FunctionExpression') {
      const holder = this.getLeadingCommentsNodeForFunctionExpression(node);
      leadingComments = holder?.leadingComments;
    } else if (!leadingComments && node.type === 'ArrowFunctionExpression') {
      const holder = this.getLeadingCommentsNodeForArrowFunctionExpression(node);
      leadingComments = holder?.leadingComments;
    }
    if (!leadingComments?.length) {
      return;
    }
    const lastComment = leadingComments[leadingComments.length - 1];
    if (lastComment.type !== 'CommentBlock') {
      return;
    }
    return parseJSDocDocument(lastComment.value, this.expandType).templates;
  }
  /**
   * Name of a parameter from a Babel AST node: the identifier directly,
   * or the left side of an AssignmentPattern; otherwise its source text.
   * @param {Node} param - Function parameter node to extract the name from.
   * @returns {string} Parameter name, or source text when extraction fails.
   */
  getNameOfParam(param) {
    if (param.type === 'Identifier') {
      return param.name;
    } else if (param.type === 'AssignmentPattern') {
      if (param.left.type === 'Identifier') {
        return param.left.name;
      }
    }
    this.warn('getNameOfParam> cannot extract a name, emitting source text.');
    return this.toSource(param);
  }
  statsReset() {
    Object.values(this.stats).forEach(statReset);
  }
  statsPrint() {
    console.table(this.stats);
  }
  /**
   * Retrieves statistical information for a given Babel AST node of this instance.
   *
   * @param {Node} node - The Babel AST node for which the statistical data is retrieved.
   * @returns {Stat} An object containing the statistical data for the specified node. If the
   * node type is unhandled, defaults to returning a dummy object with 'checked' and 'unchecked'
   * properties both set to 0.
   */
  getStatsForNode(node) {
    const {stats} = this;
    const type = nodeIsFunctionLike(node) ? node.type : this.parentType;
    if (type === 'ClassMethod') {
      const {kind} = this.parent;
      return stats[`ClassMethod#${kind}`];
    } else if (type === 'ClassPrivateMethod') {
      const {kind} = this.parent;
      return stats[`ClassPrivateMethod#${kind}`];
    }
    const stat = stats[type];
    if (!stat) {
      this.warn("getStatsForNode> dummy, but unhandled... fix for node type", node);
      return {
        checked: 0,
        unchecked: 0,
      };
    }
    return stat;
  }
  /**
   * Whether a Babel AST node declares a parameter with the given name.
   *
   * Looks at the node's parameters (Identifiers and AssignmentPatterns).
   * @param {Node} node - Babel AST node to inspect (BlockStatement: parent).
   * @param {string} name - Parameter name to look for.
   * @returns {boolean} True with a matching parameter, false otherwise.
   */
  nodeHasParamName(node, name) {
    if (node.type === 'BlockStatement') {
      node = this.parent;
    }
    const {params} = node;
    if (!params) {
      this.warn("nodeHasParamName> Expected params for", {node, name});
      return false;
    }
    return params.some(node => {
      const {type} = node;
      if (type === "AssignmentPattern") {
        const {left} = node;
        console.assert(
          left.type === 'Identifier' ||
          left.type === 'ObjectPattern' ||
          left.type === 'ArrayPattern' ||
          left.type === 'AssignmentPattern',
          'Expected Identifier or ObjectPattern',
        );
        return left.name === name;
      } else if (type === 'Identifier') {
        return node.name === name;
      } else if (type === 'ArrayPattern' || type === 'ObjectPattern' || type === 'RestElement') {
        return false;
      }
      const _ = new Stringifier();
      const code = _.toSource(node);
      console.log("Unknown type to test params for", type, code);
      return false;
    });
  }
  /**
   * Emits the runtime check block for one overload group. Defaults still
   * need checking: the impl section documents unlisted params, so it joins
   * the suppression set for the default pass.
   * @param {Node} node - The Babel AST node for which to generate type checks.
   * @param {*} sections - Split overload and implementation doc sections.
   * @param {Set<string>|string|null} ignored - Suppressed parameter names.
   * @returns {string} Overload check block plus default checks.
   */
  emitOverloadChecks(node, sections, ignored) {
    const {parent} = this;
    const fnNode = node.type === 'BlockStatement' ? parent : node;
    const loc = this.getName(node);
    if (this.ignoreLocations.includes(loc)) {
      return '// IGNORE RTI TYPE VALIDATIONS, KNOWN ISSUES\n';
    }
    const scopeTemplates = this.getScopeTemplates(node);
    const signatures = overloadSignatures(sections.overloads, fnNode, {
      expandType: this.expandType,
      scopeTemplates,
      ignored,
      preMarker: sections.preMarker,
    });
    this.hasOverloadChecks = true;
    this.getStatsForNode(node).checked++;
    const args = overloadInspectionArgs(fnNode, fnNode, fnNode.rtiOverloadWrapper || null);
    const dumped = JSON.stringify(signatures, null, 2);
    const source = dumped.replaceAll('\n', '\n' + this.spaces);
    const atLoc = escapeName(loc);
    let guard = '';
    const skipLengthCheck = loc === 'ContactPoint#constructor';
    const skipResultCheck = loc === 'ContactResult#constructor';
    const skipSingle = loc === 'SingleContactResult#constructor';
    if (skipLengthCheck || skipResultCheck || skipSingle) {
      guard = 'arguments.length !== 0 && ';
    }
    const arity = fnNode.rtiOverloadWrapper ? this.overloadArityOf(fnNode) : 0;
    const padded = arity ? `, ${arity}` : '';
    const probe = `!inspectOverloads(${args}, ${source}, '${atLoc}', 'arguments'${padded})`;
    let out = `\n${this.spaces}if (${guard}${probe}) {\n`;
    out += `${this.spaces}  youCanAddABreakpointHere();\n${this.spaces}}\n`;
    const scoped = sections.impl ? parseJSDocDocument(sections.impl, this.expandType) : undefined;
    const implParams = scoped?.params;
    const listed = ignored instanceof Set ? [...ignored] : [];
    const documented = new Set([...Object.keys(implParams || {}), ...listed]);
    out += this.emitDefaultChecks(node, this.collectDefaultChecks(node, documented), false);
    return out;
  }
  /**
   * Type checks for a Babel AST node from its JSDoc annotations.
   *
   * Analyzes the node and its JSDoc to build runtime type check
   * expressions. Returns an empty string for unsupported patterns.
   * @override
   * @param {Node} node - Babel AST node to generate type checks for.
   * @returns {string} Code with type check assertions for the node.
   */
  generateTypeChecks(node) {
    const {parent} = this;
    if (node.type === 'BlockStatement' && !nodeIsFunctionLike(parent)) {
      return '';
    }
    // Scoped suppression lives here (not in `getJSDoc`, which only knows
    // the bare whole-function form): listed params emit no checks while
    // the rest validate normally. Bare `@ignoreRTI` silences everything,
    // including default-inferred checks.
    const leading = this.getLeadingComment(node);
    const ignored = overloadIgnoreSet(leading);
    if (ignored === 'all') {
      return '';
    }
    const sections = splitOverloadSections(collectOverloadBlocks(node, this.parents));
    if (sections.overloads.length) {
      return this.emitOverloadChecks(node, sections, ignored);
    }
    const jsdoc = this.getJSDoc(node);
    // return '// ' + JSON.stringify(jsdoc) + '\n';
    const stat = this.getStatsForNode(node);
    if (!jsdoc) {
      // No JSDoc at all: default-value inference is the only
      // source of types. Emit nothing when nothing is inferable.
      const inferred = this.collectDefaultChecks(node, new Set());
      if (!inferred.length) {
        stat.unchecked++;
        return '';
      }
      const loc = this.getName(node);
      if (this.ignoreLocations.includes(loc)) {
        return '// IGNORE RTI TYPE VALIDATIONS, KNOWN ISSUES\n';
      }
      stat.checked++;
      return this.emitDefaultChecks(node, inferred, true);
    }
    const {
      templates: ownTemplates,
      params,
    } = jsdoc;
    if (!params) {
      console.warn('generateTypeChecks> expected params, got none.', {jsdoc});
      stat.unchecked++;
      return '';
    }
    // Lexically enclosing `@template`s (classes and functions) scope over
    // this node: merge them under method-local templates so `K` in
    // `@param {K}` resolves jointly. Inner scopes shadow outer ones.
    const scopeTemplates = this.getScopeTemplates(node);
    const templates = scopeTemplates ? {
      ...scopeTemplates,
      ...ownTemplates,
    } : ownTemplates;
    stat.checked++;
    const {spaces} = this;
    let out = '';
    let first = true;
    const loc = this.getName(node);
    if (this.ignoreLocations.includes(loc)) {
      return '// IGNORE RTI TYPE VALIDATIONS, KNOWN ISSUES\n';
    }
    if (templates) {
      const tmp = JSON.stringify(templates, null, 2).replaceAll('\n', '\n' + spaces);
      out += `\n${spaces}const rtiTemplates = ${tmp};`;
    }
    function newlineBeforeFirst() {
      if (first) {
        out += '\n';
        first = false;
      }
    }
    // Emits a type literal with a live binding attached (see
    // `typeSourceWithRefs`): the helper owns the JSON-plus-splice, the
    // emitter only reindents for the check block.
    const {parents} = this;
    function typeSource(type) {
      return typeSourceWithRefs(type, parents, node).replaceAll('\n', '\n' + spaces);
    }
    //out += `${spaces}/*${spaces}  node.type=${node.type}\n${spaces}
    //  ${JSON.stringify(jsdoc)}\n${parent}\n${spaces}*/\n`;
    for (let name in params) {
      const type = params[name];
      let absentCheck = '';
      // Copy name for warnings, `name` may become `arguments[${paramIndex}]`.
      const nameFancy = name;
      if (ignored instanceof Set && ignored.has(nameFancy)) {
        continue;
      }
      const hasParam = this.nodeHasParamName(node, name);
      if (!hasParam) {
        let testNode = node;
        if (node.type === 'BlockStatement') {
          testNode = this.parent;
        }
        const paramIndex = Object.keys(params).findIndex(_ => _ === name);
        const param = testNode.params[paramIndex];
        if (param) {
          // There are four kinds of patterns:
          //   ObjectPattern:
          //     function test({x = 123}) {return x;} test({x: 456});
          //   ArrayPattern:
          //     function test([x = 123]) {return x;}; test([456]);
          //   AssignmentPattern made up of ObjectPattern:
          //     function test({x = 123} = {}) {return x;} test();
          //   AssignmentPattern made up of ArrayPattern:
          //     function test([x = 123] = []) {return x;} test();
          if (isPatternParam(param)) {
            // The name doesn't matter any longer, because any pattern inherently
            // drops the identifier from the AST. But we can access the passed
            // argument anyway, arrows read it from their wrapper.
            name = `${testNode.rtiOverloadArguments ?? 'arguments'}[${paramIndex}]`;
            // The default stands in for an absent argument, documented as
            // optional or not.
            if (param.type === 'AssignmentPattern' && !type.optional) {
              absentCheck = `${name} !== undefined && `;
            }
          } else if (param.type === 'AssignmentPattern') {
            const loc = this.getName(node);
            this.warn(
              `generateTypeChecks> ${loc}> todo implement`,
              `AssignmentPattern for parameter ${name}`,
            );
            continue;
          } else {
            // A plain parameter sits at this index but under a different
            // name — unless it is the rest binding itself: `...rest`
            // declares `rest`, so a matching JSDoc name is declared and
            // the check below emits against it. Anything else names
            // nothing declared, so emitting it would reference an
            // undeclared variable at runtime (ReferenceError). Skip it
            // like the missing-param case below; tsc already reports
            // these as TS8024.
            const arg = param.argument;
            const bindsName = arg?.type === 'Identifier' && arg.name === name;
            const isRestBinding = param.type === 'RestElement' && bindsName;
            if (!isRestBinding) {
              const loc = this.getName(node);
              this.warn(`generateTypeChecks> ${loc}> Missing param: ${nameFancy}`);
              continue;
            }
          }
        } else {
          const loc = this.getName(node);
          this.warn(`generateTypeChecks> ${loc}> Missing param: ${name}`);
          continue;
        }
      }
      let t = typeSource(type);
      if (type === 'this') {
        const classDecl = this.findParentOfType(node, 'ClassDeclaration');
        if (!classDecl?.id) {
          this.warn('generateTypeChecks> !classDecl?.id');
        }
        t = '"' + this.toSource(classDecl.id) + '"';
      }
      const loc = this.getName(node);
      let prevCheck = absentCheck;
      // JSDoc doesn't support multiple function signatures yet, but this is
      // exactly what we would need to deal with ObjectPool'ing
      const skipLengthCheck = loc === 'ContactPoint#constructor';
      const skipResultCheck = loc === 'ContactResult#constructor';
      const skipSingleCheck = loc === 'SingleContactResult#constructor';
      if (skipLengthCheck || skipResultCheck || skipSingleCheck) {
        prevCheck = 'arguments.length !== 0 && ';
      }
      newlineBeforeFirst();
      const atLoc = escapeName(loc);
      const atName = escapeName(nameFancy);
      const head = `${name}, ${t}, '${atLoc}', '${atName}'`;
      const probe = `!inspectTypeWithTemplates(${head}, rtiTemplates)`;
      const plain = `!inspectType(${head})`;
      if (templates) {
        out += `${spaces}if (${prevCheck}${probe}) {\n`;
      } else {
        out += `${spaces}if (${prevCheck}${plain}) {\n`;
      }
      out += `${spaces}  youCanAddABreakpointHere();\n${spaces}}\n`;
    }
    // Params without JSDoc but with inferable defaults get synthesized
    // optional checks; JSDoc types always win on conflict. Suppressed
    // params stay out of the synthesis pool like documented ones do.
    const listed = ignored instanceof Set ? [...ignored] : [];
    const seen = new Set([...Object.keys(params), ...listed]);
    out += this.emitDefaultChecks(node, this.collectDefaultChecks(node, seen), out === '');
    return out;
  }
  /**
   * Collects type checks for undocumented params: inline
   * `/** @type *\/` param comments first, default-value inference second.
   * Only `Identifier` targets missing from `documented` are considered.
   * @param {Node} node - The Babel AST node for which to generate type checks.
   * @param {Set<string>} documented - Parameter names covered by JSDoc.
   * @returns {{name: string, type: any}[]} Checks with optional-annotated types.
   */
  collectDefaultChecks(node, documented) {
    let fnNode = node;
    if (fnNode.type === 'BlockStatement') {
      fnNode = this.parent;
    }
    const {params} = fnNode;
    if (!Array.isArray(params)) {
      return [];
    }
    if (fnNode.type === 'ArrowFunctionExpression') {
      const bound = this.findParentOfType(fnNode, 'VariableDeclarator');
      if (!bound) {
        // Bare callbacks (e.g. `.forEach((x = 0) => ...)`) can't be named,
        // synthesizing checks would spam unnameable-callback warnings.
        return [];
      }
    }
    const checks = [];
    for (const param of params) {
      if (!param) {
        continue;
      }
      const isAssignment = param.type === 'AssignmentPattern';
      const target = isAssignment ? param.left : param;
      if (!target || target.type !== 'Identifier' || documented.has(target.name)) {
        continue;
      }
      // Inline `/** @type *\/` wins over default inference;
      // a default still marks the check optional.
      const inline = parseInlineParamType(param.leadingComments, this.expandType) ??
        parseInlineParamType(target.leadingComments, this.expandType);
      if (inline !== undefined) {
        checks.push({
          name: target.name,
          type: annotateOptional(inline, isAssignment),
        });
        continue;
      }
      if (!isAssignment) {
        continue;
      }
      const inferred = inferTypeFromDefault(param.right);
      if (inferred === undefined) {
        continue;
      }
      checks.push({
        name: target.name,
        type: annotateOptional(inferred, true),
      });
    }
    return checks;
  }
  /**
   * Emits code for checks inferred from default values.
   * @param {Node} node - The Babel AST node for which to generate type checks.
   * @param {{name: string, type: any}[]} checks - Checks to emit.
   * @param {boolean} prefixNewline - Separate from preceding code with newline.
   * @returns {string} A string of code with type check assertions.
   */
  emitDefaultChecks(node, checks, prefixNewline) {
    if (!checks.length) {
      return '';
    }
    const {spaces} = this;
    const atLoc = escapeName(this.getName(node));
    let out = prefixNewline ? '\n' : '';
    for (const {name, type} of checks) {
      const t = simplifyTypeToSource(type).replaceAll('\n', '\n' + spaces);
      out += `${spaces}if (!inspectType(${name}, ${t}, '${atLoc}', '${name}')) {\n`;
      out += `${spaces}  youCanAddABreakpointHere();\n${spaces}}\n`;
    }
    return out;
  }
  /**
   * Renders one key of a qualified name: an Identifier joins raw with the
   * given separator, a plain literal joins bracket-quoted, a computed key
   * stays in source-text brackets. The key node type decides the shape, so
   * no classification of the rendered text is ever needed. Plain display
   * text only: quoting for the emitted literal happens in `quoteName.js`.
   * @example
   * keyPart({type: 'Identifier', name: 'set'}, false, '.'); // '.set'
   * @param {Node} key - The property key node.
   * @param {boolean} computed - Whether the key was computed.
   * @param {string} separator - `.` for object chains, `#` for the leaf of
   * instance members.
   * @returns {string} The segment including its separator.
   */
  keyPart(key, computed, separator) {
    if (!computed && key.type === 'Identifier') {
      return separator + key.name;
    }
    if (!computed && (key.type === 'StringLiteral' || key.type === 'NumericLiteral')) {
      return `[${JSON.stringify(String(key.value))}]`;
    }
    return `[${this.toSource(key)}]`;
  }
  /**
   * Detects the `Object.assign(X.prototype, <child>)` mixin pattern: instance
   * members contributed to `X` from an object literal argument.
   * @param {Node} call - The enclosing CallExpression node.
   * @param {Node} child - The node on the path from the method upward.
   * @returns {string|null} The class name `X`, or null when no match.
   */
  assignPrototypeOwner(call, child) {
    const {
      callee,
      arguments: args,
    } = call;
    if (!Array.isArray(args) || args.indexOf(child) < 1) {
      return null;
    }
    if (!callee || callee.type !== 'MemberExpression' || callee.computed) {
      return null;
    }
    const {object, property} = callee;
    const isObject = object.type === 'Identifier' && object.name === 'Object';
    const isAssign = property.type === 'Identifier' && property.name === 'assign';
    if (!isObject || !isAssign) {
      return null;
    }
    const [target] = args;
    if (!target || target.type !== 'MemberExpression' || target.computed) {
      return null;
    }
    if (target.property.type !== 'Identifier' || target.property.name !== 'prototype') {
      return null;
    }
    return this.toSource(target.object);
  }
  /**
   * Checks whether a node sits in a held object literal: an object in the
   * init of a `const o = ...` declarator or the right side of an
   * assignment, or a method or property directly in such a held literal.
   * Everything else fails: returned, passed, array-nested and constructed
   * objects outlive any lexical binding, so naming their methods after one
   * would mislead.
   * @param {Node} node - The ObjectExpression, ObjectProperty or method
   * node to test.
   * @returns {boolean} True for declared bindings.
   */
  bindingHolds(node) {
    const i = this.parents.findLastIndex(_ => _ === node);
    // Ancestors sit below the node in the parents stack (root first).
    const parent = this.parents[i - 1];
    if (!parent) {
      return false;
    }
    if (parent.type === 'ObjectExpression') {
      return this.objectHolds(parent);
    }
    if (parent.type === 'ObjectProperty') {
      return parent.value === node && this.objectHolds(parent);
    }
    if (parent.type === 'VariableDeclarator') {
      return parent.init === node && parent.init.type === 'ObjectExpression';
    }
    if (parent.type === 'AssignmentExpression') {
      return parent.right === node;
    }
    return false;
  }
  /**
   * Checks whether an object literal itself is held: declared in a binding
   * above, or the `Object.assign(X.prototype, {...})` mixin argument whose
   * members resolve to `X#member` one level up.
   * @param {Node} literal - The ObjectExpression node to test.
   * @returns {boolean} True when the literal is a held argument.
   */
  objectHolds(literal) {
    if (this.bindingHolds(literal)) {
      return true;
    }
    const i = this.parents.findLastIndex(_ => _ === literal);
    // Ancestors sit below the node in the parents stack (root first).
    const parent = this.parents[i - 1];
    if (!parent || !Array.isArray(parent.arguments) || !parent.arguments.includes(literal)) {
      return false;
    }
    return parent.type === 'CallExpression' && this.assignPrototypeOwner(parent, literal) !== null;
  }
  /**
   * Walks up from a method, function or class node through pure object
   * composition (`{a: {b() {}}}`) to the owning binding.
   *
   * Scope: the issue asks for two renames (owner-prefixed object methods,
   * dot-joined static members); the walk only keeps those renames honest
   * on hostile input. Returned, passed, array-nested and `new`-constructed
   * literals keep the bare key: the object outlives any lexical binding,
   * so naming it after one would mislead. Likewise only the
   * `Object.assign(X.prototype, ...)` call shape and direct `X.prototype
   * = ...` assignment count as prototype members; every other assignment
   * needs a plain `Identifier` target (`o.x = ...` keeps the chain,
   * `a.b.c = ...` and `this.o.x = ...` stay bare).
   * @param {Node} node - The method, function or class node to qualify.
   * @returns {{owner: string, prefix: string, instance: boolean}|null}
   * Owner plus the already-joined middle path, if any. `instance` marks
   * prototype members, whose leaf joins with `#` instead of `.`.
   */
  locateObjectOwner(node) {
    const idx = this.parents.findLastIndex(_ => _ === node);
    if (idx === -1) {
      return null;
    }
    // Ancestors sit below the node in the parents stack (root first), so
    // the walk descends: the node's own body is above and never visited.
    // Middle segments always join with `.`; only the leaf consults the
    // `instance` flag, so no classification of rendered text is needed.
    // Object literals extend the chain only while a binding holds them
    // (see `bindingHolds`): `const o = {...}` or `o.x = {...}` qualify,
    // `Object.assign(X.prototype, {...})` qualifies as instance members,
    // everything else keeps the bare key.
    let prefix = '';
    let child = node;
    let bound = this.objectHolds(node);
    for (let i = idx - 1; i >= 0; i--) {
      const parent = this.parents[i];
      if (parent.type === 'ObjectExpression') {
        bound = this.objectHolds(parent);
        child = parent;
        continue;
      }
      if (parent.type === 'ObjectProperty') {
        if (parent.value !== child || !bound) {
          return null;
        }
        prefix = this.keyPart(parent.key, parent.computed, '.') + prefix;
        child = parent;
        bound = this.objectHolds(child);
        continue;
      }
      if (parent.type === 'VariableDeclarator') {
        if (parent.init !== child || parent.id.type !== 'Identifier') {
          return null;
        }
        return {
          owner: this.toSource(parent.id),
          prefix,
          instance: false,
        };
      }
      if (parent.type === 'AssignmentExpression') {
        if (parent.right !== child || child.type !== 'ObjectExpression') {
          return null;
        }
        const {left} = parent;
        const isMemberTarget = left.type === 'MemberExpression';
        const isPlainAssign = isMemberTarget && left.computed === false;
        const prop = isPlainAssign ? left.property : undefined;
        const namesPrototype = prop !== undefined && prop.type === 'Identifier' && prop.name === 'prototype';
        if (namesPrototype) {
          return {
            owner: this.toSource(left.object),
            prefix,
            instance: true,
          };
        }
        // `o.x = {m() {}}` keeps the declared chain; other shapes
        // (`this.o.x = ...`, `a.b.c = ...`) stay bare: the method outlives
        // any single lexical binding.
        if (left.type === 'Identifier') {
          return {
            owner: this.toSource(left),
            prefix,
            instance: false,
          };
        }
        return null;
      }
      if (parent.type === 'CallExpression') {
        const owner = this.assignPrototypeOwner(parent, child);
        if (owner) {
          return {
            owner,
            prefix,
            instance: true,
          };
        }
        return null;
      }
      // Anything else (functions, classes, calls, blocks) ends the walk:
      // the method outlives any object composition, so the bare name wins.
      return null;
    }
    return null;
  }
  /**
   * Qualifies a leaf key with its owner chain.
   * @example
   * qualifyLeaf({type: 'Identifier', name: 'set'}, false, 'B', '', false);
   * @param {Node} key - The method or property key node.
   * @param {boolean} computed - Whether the key was computed.
   * @param {string} owner - The owning binding name.
   * @param {string} prefix - The already-joined middle path, if any.
   * @param {boolean} instance - Whether the leaf is an instance member.
   * @returns {string} Owner-qualified name like `BitPacking.set`.
   */
  qualifyLeaf(key, computed, owner, prefix, instance) {
    // Middle segments always join with `.`; only the leaf consults the
    // `instance` flag (`ScopeSpace#resolve`, `BitPacking.set`).
    const separator = instance ? '#' : '.';
    return owner + prefix + this.keyPart(key, computed, separator);
  }
  /**
   * Qualifies an object property with its owner chain.
   * @param {Node} property - The ObjectProperty node holding the function.
   * @returns {string} Owner-qualified name or the bare property key.
   */
  getNameForObjectProperty(property) {
    const found = this.locateObjectOwner(property);
    if (found && found.owner) {
      // Prototype mixins (`Object.assign(X.prototype, ...)`) name real
      // instance members; other properties keep the declared chain.
      const {owner, prefix, instance} = found;
      const {key, computed} = property;
      return this.qualifyLeaf(key, computed, owner, prefix, instance);
    }
    return this.keyPart(property.key, property.computed, '.').slice(1);
  }
  /**
   * @param {Node} node - The Babel AST node.
   * @returns {string} Best possible human-readable name of given node.
   */
  getNameForFunctionExpression(node) {
    // Anonymous `name: function (...)` inside an object: the property key
    // plus the owner chain name it (`object.method`, `ScopeSpace#resolve`).
    const property = this.findParentOfType(node, 'ObjectProperty');
    if (property && property.value === node) {
      return this.getNameForObjectProperty(property);
    }
    // `add = function (...)`: the assignment target names the binding,
    // including `a.b = ...` member paths as written in the source. The
    // statement wrapper may be skipped when comments attach directly to
    // the assignment, so scan for the assignment instead of the statement.
    const assignmentTarget = this.assignmentTargetOf(node);
    if (assignmentTarget) {
      return assignmentTarget;
    }
    const variableDeclarator = this.findParentOfType(node, 'VariableDeclarator');
    if (variableDeclarator && variableDeclarator.id.type === 'Identifier') {
      // e.g. `var ScopeSpace = function (name) {...}` (issue #82)
      return this.toSource(variableDeclarator.id);
    }
    return 'unnamed function expression';
  }
  /**
   * Names the target of `target = function ...`: the source text of the
   * assigned-to side (`add`, `a.b.c`), whatever the statement shape.
   * @param {Node} node - The function node on the assigned path.
   * @returns {string|null} The target name, or null when not assigned.
   */
  assignmentTargetOf(node) {
    const i = this.parents.findLastIndex(_ => _ === node);
    // Ancestors sit below the node in the parents stack (root first), so
    // the assignment sits above the function on the path.
    for (let j = i - 1; j >= 0; j--) {
      const parent = this.parents[j];
      if (parent.type === 'AssignmentExpression' && parent.right === this.parents[j + 1]) {
        return this.toSource(parent.left);
      }
      if (nodeIsFunctionLike(parent)) {
        return null;
      }
    }
    return null;
  }
  /**
   * @param {Node} node - The class method or field node.
   * @returns {string} Class-qualified name: `C#m` for instance members,
   * `C.m` for static ones, bare `m` when the class stays anonymous.
   */
  getNameForClassMethod(node) {
    const toSource = this.toSource.bind(this);
    const isClass = (_) => _.type === 'ClassDeclaration' || _.type === 'ClassExpression';
    const classDecl = this.parents.findLast(isClass);
    if (!classDecl) {
      return toSource(node.key);
    }
    let prefix = '';
    if (classDecl.id) {
      prefix = toSource(classDecl.id);
    } else if (classDecl.type === 'ClassDeclaration') {
      // `export default class {m() {}}`: no name anywhere, stay bare.
    } else {
      // Anonymous class expression: only a direct `const Name = class {}`
      // binding names it; deeper nesting (properties, call args) stays bare
      // because the borrow chain is not the method owner.
      const declarator = this.parents.findLast(_ => _.type === 'VariableDeclarator');
      if (declarator && declarator.init === classDecl && declarator.id.type === 'Identifier') {
        prefix = toSource(declarator.id);
      }
    }
    if (!prefix) {
      return toSource(node.key);
    }
    // Static members join with a dot (`C.make`), instance members and
    // constructors with a hash (`C#run`, `C#constructor`); private names
    // render their own `#`, so static privates read `C.#q`.
    return prefix + (node.static ? '.' : '#') + toSource(node.key);
  }
  /**
   * @param {Node} node - The ObjectMethod node.
   * @returns {string} Owner-qualified name like `BitPacking.set`, or the
   * bare method name when no owning binding is visible.
   */
  getNameForObjectMethod(node) {
    const found = this.locateObjectOwner(node);
    if (found && found.owner) {
      return this.qualifyLeaf(node.key, node.computed, found.owner, found.prefix, found.instance);
    }
    return this.toSource(node.key);
  }
  /**
   * @param {Node} node - The ArrowFunctionExpression node.
   * @returns {string} Owner-qualified name when the arrow sits in an
   * object or declarator, legacy fallback otherwise.
   */
  getNameForArrowFunction(node) {
    const index = this.parents.findLastIndex((parent) => parent === node);
    const field = this.parents[index - 1];
    const isField = field?.type === 'ClassProperty' || field?.type === 'ClassPrivateProperty';
    if (isField && field.value === node) {
      return this.getNameForClassMethod(field);
    }
    // Arrow as object value (`arrow: (y) => y`): the property key plus the
    // owner chain name it, mirroring function expressions. Bare arrows
    // have no key of their own, so the walk result is already complete.
    const property = this.findParentOfType(node, 'ObjectProperty');
    if (property && property.value === node) {
      return this.getNameForObjectProperty(property);
    }
    const found = this.locateObjectOwner(node);
    if (found && found.owner) {
      return found.owner + found.prefix;
    }
    const parent = this.findParentOfType(node, 'VariableDeclarator');
    if (parent && parent.id.type === 'Identifier') {
      return this.toSource(parent.id);
    }
    return 'getName> missing parent for ' + node.type;
  }
  /**
   * @param {Node} node - The Babel AST node.
   * @returns {string} Stringification of the node.
   */
  getName(node) {
    const toSource = this.toSource.bind(this);
    if (node.type === 'BlockStatement') {
      node = this.parent;
    }
    const {type, id} = node;
    switch (type) {
      case 'FunctionDeclaration':
        return toSource(id);
      case 'ClassMethod':
      case 'ClassPrivateMethod':
        return this.getNameForClassMethod(node);
      case 'FunctionExpression':
        if (id) {
          return toSource(id);
        }
        return this.getNameForFunctionExpression(node);
      case 'ArrowFunctionExpression':
        return this.getNameForArrowFunction(node);
      case 'ObjectMethod':
        return this.getNameForObjectMethod(node);
      case 'BinaryExpression':
        const goodNames = ['FunctionDeclaration', 'ClassMethod', 'ClassPrivateMethod'];
        const goodParent = this.parents.findLast(_ => goodNames.includes(_.type));
        if (goodParent) {
          return this.getName(goodParent);
        }
        // top scope
        return `${this.filename}:${node?.loc?.start?.line}`;
      case 'MemberExpression':
        if (node.computed) {
          const memberGoodNames = ['FunctionDeclaration', 'ClassMethod', 'ClassPrivateMethod'];
          const memberGoodParent = this.parents.findLast(_ => memberGoodNames.includes(_.type));
          if (memberGoodParent) {
            return this.getName(memberGoodParent);
          }
        }
        // top scope
        return `${this.filename}:${node?.loc?.start?.line}`;
    }
    this.warn('getName> unhandled type', type, 'for', node, this.path);
    //debugger;
    return `${this.filename}:${node?.loc?.start?.line}`;
  }
  /**
   * @override
   * @param {import("@babel/types").MemberExpression} node - The Babel AST node.
   * @returns {string} Stringification of the node.
   */
  MemberExpression(node) {
    const {computed, object, property} = node;
    if (!this.inspectIndexedAccess) {
      return super.MemberExpression(node);
    }
    if (!computed || object.type === 'Super') {
      return super.MemberExpression(node);
    }
    const {parent} = this;
    if (parent) {
      // `a[i] = ...`, `a[i]++`/`--` and `delete a[i]` are handled by the statement
      // itself, wrapping them here would produce invalid assignment to a call.
      const isWrite = parent.type === 'AssignmentExpression' && parent.left === node;
      const isUpdate = parent.type === 'UpdateExpression' && parent.argument === node;
      const isDelete = parent.type === 'UnaryExpression' && parent.operator === 'delete';
      if (isWrite || isUpdate || (isDelete && parent.argument === node)) {
        return super.MemberExpression(node);
      }
      // Destructuring, rest and loop targets are assigned to, never read.
      const writesTarget = parent.type === 'ArrayPattern';
      const writesRest = parent.type === 'RestElement' && parent.argument === node;
      const writesDefault = parent.type === 'AssignmentPattern' && parent.left === node;
      const writesLoop = parent.type === 'ForOfStatement' || parent.type === 'ForInStatement';
      if (writesTarget || writesRest || writesDefault || (writesLoop && parent.left === node)) {
        return super.MemberExpression(node);
      }
      if (parent.type === 'ObjectProperty' && parent.value === node) {
        // `({p: a[i]})` reads but `({p: a[i]} = ...)` writes: bypass inside patterns only.
        const at = this.parents.findLastIndex((_) => _ === parent) - 1;
        const grandparent = this.parents[at];
        if (grandparent?.type === 'ObjectPattern') {
          return super.MemberExpression(node);
        }
      }
      // Method calls and tags carry their base as `this`; wrapping the callee
      // would silently rebind it to undefined.
      const isCall = parent.type === 'CallExpression';
      const isOptCall = parent.type === 'OptionalCallExpression';
      if ((isCall || isOptCall) && parent.callee === node) {
        return super.MemberExpression(node);
      }
      if (parent.type === 'TaggedTemplateExpression' && parent.tag === node) {
        return super.MemberExpression(node);
      }
      // `new a[i](...)` must stay `new (inspectIndexedAccess(...))(...)`:
      // without parens it parses as `(new inspectIndexedAccess(...))(...)`,
      // constructing the wrapper instead of the accessed value.
      if (parent.type === 'NewExpression' && parent.callee === node) {
        const object_ = this.toSource(object);
        const property_ = this.toSource(property);
        const loc = this.getName(node);
        return `(inspectIndexedAccess(${object_}, ${property_}, ${JSON.stringify(loc)}))`;
      }
    }
    const object_ = this.toSource(object);
    const property_ = this.toSource(property);
    const loc = this.getName(node);
    return `inspectIndexedAccess(${object_}, ${property_}, ${JSON.stringify(loc)})`;
  }
  /**
   * @override
   * @param {import("@babel/types").BinaryExpression} node - The Babel AST node.
   * @returns {string} Stringification of the node.
   */
  BinaryExpression(node) {
    if (!this.validateDivision) {
      return super.BinaryExpression(node);
    }
    const {left, operator, right} = node;
    const left_ = this.toSource(left);
    const right_ = this.toSource(right);
    if (operator === '/') {
      const loc = this.getName(node);
      return `validateDivision(${left_}, ${right_}, ${JSON.stringify(loc)})`;
    }
    return `${left_} ${operator} ${right_}`;
  }
  /** @type {Record<string, object>} */
  typedefs = {};
  /** @type {Record<string, string[]>} */
  typedefTemplates = {};
  /** @type {Record<string, unknown[]>} */
  typedefConstraints = {};
  /**
   * @override
   * @param {import("@babel/types").File} node - The Babel AST node.
   * @returns {string} Stringification of the node.
   */
  File(node) {
    // @todo figure out why errors is in Babel node and not in @babel/types...
    const {/*errors,*/ program, comments} = node;
    if (comments) {
      for (const comment of comments) {
        const warn = this.warn.bind(this);
        parseJSDocTypedef(
          this.typedefs,
          this.typedefTemplates,
          warn,
          comment,
          this.expandType,
          this.typedefConstraints,
        );
        markTypeofRequirements(comment.value ?? '');
      }
      // Type-only imports resolve through their home file: a `.ts` target
      // can never load as a module, so its interfaces are harvested here
      // and registered below like own-file typedefs. Own-file names win:
      // the harvest skips every name already present, keeping hand-written
      // typedefs authoritative. Files without a resolvable filename (the
      // `repl.js` test fixtures) skip this silently.
      if (typeof this.filename === 'string' && this.filename.includes('/')) {
        for (const comment of comments) {
          for (const entry of parseJsdocImports(comment.value ?? '')) {
            const {typedefs, typedefTemplates, typedefConstraints} = harvestTsTypedefs({
              fromFile: this.filename,
              source: entry.source,
              names: entry.names,
            }, this.expandType);
            for (const name of Object.keys(typedefs)) {
              if (!this.typedefs[name]) {
                this.typedefs[name] = typedefs[name];
                if (typedefTemplates[name]) {
                  this.typedefTemplates[name] = typedefTemplates[name];
                }
                if (typedefConstraints[name]) {
                  this.typedefConstraints[name] = typedefConstraints[name];
                }
              }
            }
          }
        }
      }
    }
    //console.log("this.typedefs", this.typedefs);
    // Inline annotations flow through the same expander as typedefs, so a
    // collecting wrapper around it sees every referenced type in one pass:
    // `@param {keyof HTMLElementEventMap}` contributes its names exactly
    // like a `@typedef` would. Restored right after, so only this file's
    // own emission is observed.
    const collected = [];
    const innerExpand = this.expandType;
    this.expandType = (text) => {
      const expanded = innerExpand(text);
      collected.push(expanded);
      return expanded;
    };
    let code;
    try {
      code = this.toSource(program) + '\n';
    } finally {
      this.expandType = innerExpand;
    }
    // Names the file references but never declares come from TypeScript's
    // DOM library when it knows them (`Event`, `keyof Window`, ...): the
    // same lib.dom.d.ts tsc reads, heritage-closed, own-file-wins. Files
    // without DOM references skip the library read entirely.
    // An imported name means the import, even if the DOM has one like it.
    const imported = importedNames(node);
    const wanted = new Set();
    for (const struct of [...Object.values(this.typedefs), ...collected]) {
      for (const name of collectTypeNames(struct)) {
        if (!this.typedefs[name] && !imported.has(name)) {
          wanted.add(name);
        }
      }
    }
    if (wanted.size) {
      const {
        typedefs,
        typedefTemplates,
        typedefConstraints,
      } = harvestLibTypedefs([...wanted], innerExpand);
      for (const name of Object.keys(typedefs)) {
        if (!this.typedefs[name] && !imported.has(name)) {
          this.typedefs[name] = typedefs[name];
          if (typedefTemplates[name]) {
            this.typedefTemplates[name] = typedefTemplates[name];
          }
          if (typedefConstraints[name]) {
            this.typedefConstraints[name] = typedefConstraints[name];
          }
        }
      }
    }
    let out = '';
    for (const name in this.typedefs) {
      const typedef = this.typedefs[name];
      const json = simplifyTypeToSource(typedef);
      const dumped = JSON.stringify(this.typedefTemplates[name]);
      let call = `registerTypedef('${name}', ${json});`;
      if (this.typedefTemplates[name]?.length) {
        call = `registerTypedef('${name}', ${json}, ${dumped});`;
        if (this.typedefConstraints[name]?.length) {
          const dumpedConstraints = JSON.stringify(this.typedefConstraints[name]);
          call = `registerTypedef('${name}', ${json}, ${dumped}, ${dumpedConstraints});`;
        }
      }
      out += `${call}\n`;
    }
    out += code;
    return out;
  }
  /**
   * @override
   * @param {import("@babel/types").VariableDeclaration} node - The Babel AST node.
   * @returns {string} Stringification of the node.
   */
  VariableDeclaration(node) {
    const {declarations, kind} = node;
    let ret = super.VariableDeclaration(node);
    // The head of a loop has no room for another statement.
    const {parent} = this;
    if (/^For/.test(parent?.type) && parent.body !== node) {
      return ret;
    }
    for (const {id} of declarations) {
      const name = this.toSource(id);
      if (requiredTypeofs[name] === 'missing') {
        // The declaration kind travels along: `const` bindings keep tsc
        // literal types (`typeof MOTION_FREE` is `'free'`), `let`/`var`
        // widen (`typeof count` is `number`), and the runtime checks each
        // accordingly. `kind` is parser vocabulary (`const`/`let`/`var`),
        // never user input, so interpolation is safe.
        ret += `\n${this.spaces}registerVariable('${name}', ${name}, '${kind}');\n`;
        requiredTypeofs[name] = 'found';
      } else if (requiredTypeofs[name] === 'found') {
        console.warn(`Already registered variable named ${name} for typeof validation`);
      }
    }
    return ret;
  }
  /** @type {string[]} */
  addLaterImportNamespaceSpecifier = [];
  /**
   * @override
   * @param {import("@babel/types").ImportDeclaration} node - The Babel AST node.
   * @returns {string} Stringification of the node.
   */
  ImportDeclaration(node) {
    let out = super.ImportDeclaration(node);
    for (const name of this.addLaterImportNamespaceSpecifier) {
      out += `\nregisterImportNamespaceSpecifier('${name}', ${name});`;
    }
    // Flushed per statement: without the reset every later import in the
    // same module re-emits every earlier registration.
    this.addLaterImportNamespaceSpecifier = [];
    return out;
  }
  /**
   * @override
   * @param {import("@babel/types").ImportNamespaceSpecifier} node - The Babel AST node.
   * @returns {string} Stringification of the node.
   */
  ImportNamespaceSpecifier(node) {
    const {local} = node;
    const name = this.toSource(local);
    this.addLaterImportNamespaceSpecifier.push(name);
    return super.ImportNamespaceSpecifier(node);
  }
}
export {Asserter};
