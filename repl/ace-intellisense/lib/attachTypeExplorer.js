import {abstractEntry} from './abstractEntry.js';
import {abstractGenericArgs} from './abstractGenericArgs.js';
import {abstractGenericInfo} from './abstractGenericInfo.js';
import {abstractHeaderTokens} from './abstractHeaderTokens.js';
import {abstractReferenceEntry} from './abstractReferenceEntry.js';
import {aliasMemberInfo} from './aliasMemberInfo.js';
import {aliasWrittenReference} from './aliasWrittenReference.js';
import {annotatedReference} from './annotatedReference.js';
import {argumentIndexAtOffset} from './argumentIndexAtOffset.js';
import {boxPath} from './boxPath.js';
import {boxScopeProbe} from './boxScopeProbe.js';
import {boxTokens} from './boxTokens.js';
import {callExpressionAtCallee} from './callExpressionAtCallee.js';
import {callOverloadRows} from './callOverloadRows.js';
import {callShapeTree} from './callShapeTree.js';
import {deepestNodeAtPosition} from './deepestNodeAtPosition.js';
import {developedAliasTokens} from './developedAliasTokens.js';
import {diagnosticsWithin} from './diagnosticsWithin.js';
import {digDeclaration} from './digDeclaration.js';
import {enclosingCallExpression} from './enclosingCallExpression.js';
import {expandedTypeString} from './expandedTypeString.js';
import {filledGenericArgs} from './filledGenericArgs.js';
import {genericTargetInfo} from './genericTargetInfo.js';
import {headerTokens} from './headerTokens.js';
import {holderSymbolAtPosition} from './holderSymbolAtPosition.js';
import {hoverTypeAtPosition} from './hoverTypeAtPosition.js';
import {isDevelopable} from './isDevelopable.js';
import {isPlainAlias} from './isPlainAlias.js';
import {keyofAliasInfo} from './keyofAliasInfo.js';
import {liveScope} from './liveScope.js';
import {offsetToRowColumn} from './offsetToRowColumn.js';
import {previewSymbol} from './previewSymbol.js';
import {probeAliasText} from './probeAliasText.js';
import {probeTypeNode} from './probeTypeNode.js';
import {propertyDigEntry} from './propertyDigEntry.js';
import {rejectedAnnotation} from './rejectedAnnotation.js';
import {rowColumnToOffset} from './rowColumnToOffset.js';
import {signatureBoxes} from './signatureBoxes.js';
import {syntaxRows} from './syntaxRows.js';
import {typeReferenceAtName} from './typeReferenceAtName.js';
import {typeShapeTree} from './typeShapeTree.js';
import {writtenGenericInfo} from './writtenGenericInfo.js';
import {Button, Div, Input, Pre, Span, genJsx} from '@runtime-type-inspector/runtime';
const TextArea = genJsx('textarea');
/**
 * @typedef {object} TypeExplorerOptions
 * @property {object} ts - The TypeScript compiler API.
 * @property {object} services - The language service that knows the file.
 * @property {string} fileName - The editor's file inside the service.
 * @property {Object<string, string>} files - The live file texts by name.
 * @property {Object<string, string>} versions - The live file versions by name.
 * @property {HTMLElement} trailBox - The element showing the breadcrumb trail.
 * @property {HTMLElement} rowsBox - The element showing the dug rows.
 * @property {Function} [onOpen] - Called whenever the explorer renders a dig.
 */
/**
 * Gives an ACE editor the Type Explorer: Ctrl+click or F12 on a name digs
 * into its type, rendering a breadcrumb trail into one element and the dug
 * rows into another. The returned functions let other views, like the hover
 * card, start a dig too. The panels are the only record of the dig: every
 * crumb carries its entry and the view built for it, the active crumb is
 * where the reader stands, a view's header holds its developed sides and
 * its inputs hold the typed arguments, so going back to a crumb shows the
 * very nodes the reader left.
 * @param {object} editor - The ACE editor.
 * @param {TypeExplorerOptions} options - The service, file and panels.
 * @returns {{startDigAt: Function, digToken: Function}} Dig entry points.
 * @example
 * const {startDigAt} = attachTypeExplorer(editor, {ts, services, fileName, files, versions, trailBox, rowsBox});
 * startDigAt(0, 6); // the panels show the type of the name at row 0, column 6
 */
export function attachTypeExplorer(editor, options) {
  const {ts, services, fileName, files, versions, trailBox, rowsBox, onOpen} = options;
// Type Explorer sidebar: Ctrl+click or F12 starts a fresh dig trail from the
// token under the cursor, every row click pushes a deeper crumb, and the
// breadcrumb walk rewinds it. Clicking a call's name opens the call itself:
// bound type arguments, one checked row per argument, and the return type.
// Clicking an argument opens the same dig with that argument's check row
// highlighted. Clicking a type's name opens the instantiation with its
// inputs tracked and prefilled from the alias when the reference writes
// none, plus editable inputs that specialize it live. Clicking a generic
// holder name opens its abstract form with one input per parameter, blank
// or prefilled from its constraint, so typing specializes the live view.
// Clicking a
// property opens the property itself, name plus clickable type with one type
// row, so the value members stay a click deeper. Clicking a union alias
// opens its written members instead of the flattened shape, and clicking a
// box whose type shows nothing opens its written parts instead, with the
// TYPE header itself rendering those boxes so every part stays clickable,
// while every other token digs the hovered type as before.
// Resolves a handwritten specialization like Pick<Todo, "title"> without
// touching the editor: a probe alias is appended to the language service
// copy of the file, resolved, then removed, so typing an unknown name shows
// the checker's diagnostic instead of guessing.
  const probeName = '__DigProbe__';
  function probeSpecialization(qualified, argTexts, spelled, prelude = '') {
    const problems = [];
    const reference = spelled === undefined ? qualified + '<' + argTexts.join(', ') + '>' : spelled;
  // The prelude declares a scratch alias the reference applies, so its
  // problems (a violated constraint) count as the probe's own.
    const probeText = prelude + probeAliasText(fileName, probeName, reference);
    const original = files[fileName];
    files[fileName] = original + probeText;
    versions[fileName] = (parseInt(versions[fileName]) + 1).toString();
    let probed;
    let probeChecker;
    try {
      const program = services.getProgram();
      probeChecker = program.getTypeChecker();
      const probedFile = program.getSourceFile(fileName);
      if (probedFile !== undefined) {
        const probeNode = probeTypeNode(ts, probedFile, probeName);
        if (probeNode !== undefined) {
          probed = probeChecker.getTypeFromTypeNode(probeNode);
          const semantic = program.getSemanticDiagnostics(probedFile);
          const syntactic = program.getSyntacticDiagnostics(probedFile);
          const diagnostics = semantic.concat(syntactic);
          diagnostics.forEach((diagnostic) => {
            if (diagnostic.start !== undefined && diagnostic.start >= original.length) {
              problems.push(ts.flattenDiagnosticMessageText(diagnostic.messageText, ' '));
            }
          });
        } else {
          problems.push('The probe alias did not parse.');
        }
      }
    } finally {
      files[fileName] = original;
      versions[fileName] = (parseInt(versions[fileName]) + 1).toString();
    }
  // The reference resolves its arguments only through its own program's
  // checker: a later checker falls back to the target's outer parameters,
  // so the checker travels with the type.
    return {type: probed, problems, checker: probeChecker};
  }
  function copyText(text, button) {
    const done = () => {
      button.textContent = 'Copied';
      setTimeout(() => {
        button.textContent = 'Copy';
      }, 1200);
    };
    if (navigator.clipboard !== undefined && navigator.clipboard.writeText !== undefined) {
      navigator.clipboard.writeText(text).then(done, () => fallbackCopy(text, done));
    } else {
      fallbackCopy(text, done);
    }
  }
  function fallbackCopy(text, done) {
    const area = TextArea({value: text});
    document.body.append(area);
    area.select();
    try {
      document.execCommand('copy');
    } finally {
      area.remove();
    }
    done();
  }
  function startDigAt(row, column) {
    const tsPos = rowColumnToOffset(files[fileName], row, column);
    const info = services.getQuickInfoAtPosition(fileName, tsPos);
    if (info === undefined || info.displayParts === undefined) {
      return;
    }
    const program = services.getProgram();
    const sourceFile = program.getSourceFile(fileName);
    if (sourceFile === undefined) {
      return;
    }
    const checker = program.getTypeChecker();
    const callee = callExpressionAtCallee(ts, sourceFile, tsPos);
    const enclosing = callee === undefined ? enclosingCallExpression(ts, sourceFile, tsPos) : callee;
    const call = enclosing;
    if (call !== undefined) {
      const candidates = [];
      const signature = checker.getResolvedSignature(call, candidates);
    // A call previews its callee for the same reason every other entry
    // keeps its cursor handle: the return type alone names no declaration,
    // so without the callee the clicked type has nothing to show.
      const target = checker.getSymbolAtLocation(call.expression);
      if (signature !== undefined) {
        const label = call.getText().split('\n')[0];
        if (candidates.length > 1) {
          const header = label + ': ' + candidates.length + ' overloads';
          const type = checker.getReturnTypeOfSignature(signature);
          const rows = callOverloadRows(ts, checker, call, candidates);
          const entry = {label, type, symbol: target, rows, header};
          freshEntry(withChecker(entry, checker));
          return;
        }
        const header = checker.signatureToString(signature, call);
        const type = checker.getReturnTypeOfSignature(signature);
        const rows = callShapeTree(ts, checker, call);
        const boxes = signatureBoxes(ts, checker, signature);
        const argument = callee === undefined ? argumentIndexAtOffset(call, tsPos) : undefined;
        let focus;
        if (argument !== undefined) {
          const typeParamCount = rows.filter((row) => row.kind === 'typeparam').length;
          focus = typeParamCount + argument;
        }
        const entry = {label, type, symbol: target, rows, header, boxes, focus};
        freshEntry(withChecker(entry, checker));
        return;
      }
    }
  // A variable digs as its annotation while it still has the annotated
  // type: partial: PartialTodo opens PartialTodo, direct: Partial<Todo>
  // opens Partial with Todo filled in, instead of the evaluated type alone,
  // which names only the generic lib alias and lost the written arguments.
    const cursorNode = deepestNodeAtPosition(ts, sourceFile, tsPos);
    let cursorSymbol;
    if (cursorNode !== undefined) {
      cursorSymbol = checker.getSymbolAtLocation(cursorNode);
    }
    const shown = hoverTypeAtPosition(ts, sourceFile, checker, tsPos);
    let reference = typeReferenceAtName(ts, sourceFile, tsPos);
    if (reference === undefined) {
      reference = annotatedReference(ts, checker, cursorSymbol, shown);
    }
    if (reference !== undefined) {
      const label = reference.getText().split('\n')[0];
      const resolved = checker.getTypeFromTypeNode(reference);
      const info = genericTargetInfo(ts, resolved, checker);
      if (info === undefined) {
        const alias = aliasMemberInfo(ts, resolved, checker);
        if (alias === undefined) {
          const viewed = checker.getSymbolAtLocation(reference.typeName);
          const keys = keyofAliasInfo(ts, checker, viewed);
          if (keys !== undefined) {
            const entry = aliasEntry(checker, label, resolved, keys);
            pushEntry(withChecker(entry, checker));
            return;
          }
      // A bare plain alias is not a specialization: PartialTodo in an
      // annotation names no arguments and declares no parameters, so it
      // digs the resolved shape with its own declaration and no Inputs.
      // Only the reference that spells its arguments (Partial<Todo>) or a
      // genuinely generic name opens inputs.
          if (reference.typeArguments === undefined && isPlainAlias(ts, viewed)) {
            const entry = {label, type: resolved, symbol: viewed};
            pushEntry(withChecker(entry, checker));
            return;
          }
          const written = reference.typeArguments === undefined ? [] : reference.typeArguments.map((arg) => arg.getText());
          const built = abstractReferenceEntry(ts, checker, resolved, written, undefined, undefined, reference);
          if (built !== undefined) {
        // The preview shows the alias the user clicked for the same reason
        // as the generic path below: a look-through alias like PartialTodo
        // specializes the holder's inputs behind its own line.
            const nested = checker.getSymbolAtLocation(reference.typeName);
            const genericEntry = {label, type: resolved, symbol: previewSymbol(ts, nested, built.symbol), generic: built.generic, tokens: built.tokens};
            freshEntry(withChecker(genericEntry, checker));
            return;
          }
        // The checker spreads variadic tuples before the sidebar sees them,
        // so the evaluated shape lost the alias link and the argument count:
        // the written reference still spells both and rebuilds the inputs.
          const fallback = writtenGenericInfo(ts, checker, reference);
          if (fallback !== undefined) {
            const nested = checker.getSymbolAtLocation(reference.typeName);
            const genericEntry = {label, type: resolved, symbol: previewSymbol(ts, nested, fallback.symbol), generic: fallback.generic};
            freshEntry(withChecker(genericEntry, checker));
            return;
          }
          const plainEntry = {label, type: resolved, symbol: viewed};
          freshEntry(withChecker(plainEntry, checker));
          return;
        }
        const entry = aliasEntry(checker, label, resolved, alias);
        freshEntry(withChecker(entry, checker));
        return;
      }
      let written = info.aliasArgs.slice();
      if (reference.typeArguments !== undefined) {
        written = reference.typeArguments.map((arg) => arg.getText());
      }
      const generic = {
        qualified: reference.typeName.getText(),
        params: info.params.map((param) => {
          return {name: param.name, symbol: param.symbol, constraintNode: param.constraintNode};
        }),
        args: filledGenericArgs(ts, checker, written, info.argTypes),
        argTypes: info.argTypes,
      };
    // The preview shows the alias the user clicked, because a look-through
    // alias like PartialTodo specializes the holder's inputs behind its own
    // line, and the lib declaration explains nothing about that line.
      const viewed = checker.getSymbolAtLocation(reference.typeName);
      const genericEntry = {label, type: resolved, symbol: previewSymbol(ts, viewed, info.symbol), generic};
      freshEntry(withChecker(genericEntry, checker));
      return;
    }
    const type = hoverTypeAtPosition(ts, sourceFile, checker, tsPos);
    if (type === undefined) {
      return;
    }
    const label = ts.displayPartsToString(info.displayParts).split('\n')[0];
    const alias = aliasMemberInfo(ts, type, checker);
    if (alias !== undefined) {
      const entry = aliasEntry(checker, label, type, alias);
      freshEntry(withChecker(entry, checker));
    } else {
      const cursor = deepestNodeAtPosition(ts, sourceFile, tsPos);
      const named = cursor === undefined ? undefined : checker.getSymbolAtLocation(cursor);
    // A rejected annotation leaves the checker's error any, which names
    // nothing to dig: the value's own inferred type takes the Final Type,
    // the annotation's target takes the preview like an accepted alias
    // would, and the checker's reason travels along for the note.
      const rejected = rejectedAnnotation(ts, checker, named);
      if (rejected !== undefined) {
        const {annotation, inferred, target} = rejected;
        const blamed = [annotation];
        if (target !== undefined) {
          blamed.push(...(target.getDeclarations() ?? []));
        }
        const diagnostics = program.getSemanticDiagnostics(sourceFile);
        const problems = diagnosticsWithin(ts, diagnostics, blamed);
        const symbol = target === undefined ? named : target;
        const note = {annotation: annotation.getText(), problems};
        const entry = {label, type: inferred, symbol, rejected: note};
        freshEntry(withChecker(entry, checker));
        return;
      }
      const keys = keyofAliasInfo(ts, checker, named);
      if (keys !== undefined) {
        const entry = aliasEntry(checker, label, type, keys);
        freshEntry(withChecker(entry, checker));
        return;
      }
    // A declaration name resolves the alias away: the evaluated type names
    // Partial while the alias symbol still spells Partial<Todo>, so the
    // written reference rebuilds the filled inputs the plain view drops.
    // The holder stays undefined like the reference path above: the alias
    // itself declares no parameters, while the type alone names its target.
      const written = aliasWrittenReference(ts, named);
      if (written !== undefined) {
      // A bare plain alias is not a specialization either: clicking the
      // PartialTodo name digs the resolved shape with its own declaration
      // and no Inputs, and the Partial<Todo> box in the preview is the way
      // to the T input.
        if (isPlainAlias(ts, named)) {
          const resolved = checker.getTypeFromTypeNode(written);
          const entry = {label, type: resolved, symbol: named};
          pushEntry(withChecker(entry, checker));
          return;
        }
        const resolved = checker.getTypeFromTypeNode(written);
        const spelled = written.typeArguments === undefined ? [] : written.typeArguments.map((arg) => arg.getText());
        const built = abstractReferenceEntry(ts, checker, resolved, spelled, undefined, undefined, written);
        if (built !== undefined) {
          const entry = {label, type: resolved, symbol: previewSymbol(ts, named, built.symbol), generic: built.generic, tokens: built.tokens};
          freshEntry(withChecker(entry, checker));
          return;
        }
        const fallback = writtenGenericInfo(ts, checker, written);
        if (fallback !== undefined) {
          const entry = {label, type: resolved, symbol: previewSymbol(ts, named, fallback.symbol), generic: fallback.generic};
          freshEntry(withChecker(entry, checker));
          return;
        }
        freshEntry(withChecker({label, type: resolved, symbol: named}, checker));
        return;
      }
      let abstract = abstractGenericInfo(ts, type, checker);
      if (abstract === undefined) {
        const holder = holderSymbolAtPosition(ts, sourceFile, tsPos, checker);
        if (holder !== undefined) {
          abstract = abstractGenericInfo(ts, undefined, checker, holder);
        }
      }
      if (abstract !== undefined && abstract.params.length > 0) {
        const generic = {
          qualified: abstract.targetName,
          params: abstract.params.map((param) => {
            return {name: param.name, symbol: param.symbol, constraintNode: param.constraintNode};
          }),
          args: abstractGenericArgs(abstract.params),
          argTypes: abstract.argTypes,
          abstract: true,
        };
      // The preview shows the alias the user clicked for the same reason
      // as the reference path above: the hovered type may resolve through
      // a look-through alias to the holder it specializes.
        const deepest = deepestNodeAtPosition(ts, sourceFile, tsPos);
        const atCursor = deepest === undefined ? undefined : checker.getSymbolAtLocation(deepest);
        const entry = {
          label,
          type,
          symbol: previewSymbol(ts, atCursor, abstract.symbol),
          generic,
          tokens: abstractHeaderTokens(abstract.targetName, abstract.params),
        };
        freshEntry(withChecker(entry, checker));
      } else {
      // Every handle previews its own line: Todo["title"] evaluates to
      // string with no handle of its own, so the fallback keeps the cursor
      // symbol and the clicked type shows the user's own line instead of
      // vanishing. Handles without declarations fall through inside
      // digDeclaration, so keeping the symbol can only add previews, never
      // move an existing one.
        const fallback = {label, type, symbol: named};
        freshEntry(withChecker(fallback, checker));
      }
    }
  }
/**
 * Stamps a dig entry with the checker its type came from, because a probe
 * rebuilds the program and only the producing checker still knows the
 * entry's types when a crumb brings it back.
 * @param {object} entry - The entry about to be pushed.
 * @param {import('typescript').TypeChecker} checker - The producing checker.
 * @returns {object} The same entry, stamped.
 */
  function withChecker(entry, checker) {
    entry.checker = checker;
    return entry;
  }
/**
 * Marks a rendered token and its parts with the checker that produced
 * them, for content that does not come from the shown entry's own checker:
 * the live probe readout, whose types exist only in the probe's program.
 * @param {object} token - The header or box token.
 * @param {import('typescript').TypeChecker} checker - The producing checker.
 * @returns {void} Nothing.
 */
  function tagChecker(token, checker) {
    token.checker = checker;
    if (token.parts !== undefined) {
      token.parts.forEach((part) => {
        tagChecker(part, checker);
      });
    }
  }
/**
 * Picks the checker a clicked token or row belongs to: its own tag when the
 * content came from a probe, otherwise the checker of the shown entry it
 * was rendered from.
 * @param {{checker?: import('typescript').TypeChecker}} item - The clicked token or row.
 * @returns {import('typescript').TypeChecker} The checker that knows the item's types.
 */
  function originChecker(item) {
    if (item.checker !== undefined) {
      return item.checker;
    }
    return currentEntry().checker;
  }
  function aliasEntry(checker, label, type, alias) {
    return {
      label,
      type,
      symbol: alias.symbol,
      alias,
      tokens: developedAliasTokens(ts, checker, alias, []),
      rows: alias.members.map((member, index) => {
      // A side earns its toggle only when developing shows something new,
      // which the written syntax decides: alias references and type
      // computations evaluate, keywords, literals and named interfaces do
      // not, and containers follow what they hold.
        const developable = isDevelopable(ts, checker, member.node);
        return {label: member.text, kind: 'member', symbol: undefined, type: member.type, side: index, developable};
      }),
    };
  }
/**
 * Opens a clicked box: develops it in place inside the formula header when
 * that shows something new, evaluates it under the view's inputs, or digs
 * into it as a new crumb.
 * @param {object} token - The clicked box token.
 * @param {object} [generic] - The inputs scope the box was rendered under.
 * @param {Array<object>} [shown] - The header tokens the box was rendered from, absent outside the formula header.
 * @returns {void} Nothing.
 */
  function openBoxWhole(token, generic, shown) {
    const current = currentEntry();
    if (current !== undefined && current.boxes !== undefined && current.boxes.indexOf(token) !== -1) {
      return;
    }
    const checker = originChecker(token);
  // A formula box develops in place when development shows something new:
  // DoubleValue<"title"> becomes ["title", "title"] while its siblings
  // stay written, because drilling away destroys the view the click came
  // from. Boxes that develop to themselves (an interface like Todo, a
  // keyword, a literal object) keep drilling, and so do evaluated tokens
  // with no written node behind them. Preview and probe boxes live outside
  // the rendered formula tree and never reach this branch.
    if (current !== undefined && current.alias !== undefined && token.type !== undefined) {
      const path = shown === undefined ? undefined : boxPath(shown, token);
      if (path !== undefined) {
        if (token.written !== undefined && isDevelopable(ts, checker, token.written)) {
          develop([...developedPaths(), path]);
          return;
        }
      }
    }
  // A box that mentions the enclosing inputs evaluates under their values:
  // clicking `hello ${Name}` in the Greet preview reads "hello Bob" and
  // `[B, A]` in the Flip preview reads the swapped pair, because the
  // checker applies a scratch alias around the box's written body. A box
  // whose inputs are blank, or whose values the checker rejects, keeps its
  // old drill instead of showing something half-bound.
    let planned;
    if (current !== undefined && token.written !== undefined) {
      planned = boxScopeProbe(ts, checker, fileName, token.written, liveScope(scopeOf(current)));
    }
    if (current !== undefined && planned !== undefined) {
      let probed;
      try {
        probed = probeSpecialization('', [], planned.reference, planned.prelude);
      } catch {
        probed = undefined;
      }
      if (probed !== undefined && probed.type !== undefined && probed.problems.length === 0) {
        const rows = typeShapeTree(ts, probed.type, probed.checker);
        const entry = {label: boxLabel(token), type: probed.type, symbol: current.symbol, rows, probed: true};
        pushEntry(withChecker(entry, probed.checker));
        return;
      }
    }
    const whole = token.type;
    if (whole === undefined) {
      return;
    }
    const info = genericTargetInfo(ts, whole, checker);
    if (info !== undefined) {
      const args = filledGenericArgs(ts, checker, info.aliasArgs.slice(), info.argTypes);
      const params = info.params.map((param) => {
        return {name: param.name, symbol: param.symbol, constraintNode: param.constraintNode};
      });
      const label = boxLabel(token);
      const inputs = {qualified: info.targetName, params, args, argTypes: info.argTypes};
      const entry = {label, type: whole, symbol: info.symbol, generic: inputs};
      pushEntry(withChecker(entry, checker));
      return;
    }
    const alias = aliasMemberInfo(ts, whole, checker);
    if (alias !== undefined) {
      const entry = aliasEntry(checker, boxLabel(token), whole, alias);
      pushEntry(withChecker(entry, checker));
      return;
    }
    const outer = liveScope(generic);
    const label = boxLabel(token);
    const entry = abstractEntry(ts, checker, label, whole, outer, token.symbol, token.node);
    if (entry !== undefined) {
      pushEntry(withChecker(entry, checker));
      return;
    }
    const rows = typeShapeTree(ts, whole, checker);
    if (rows.length === 0 && token.parts !== undefined) {
      const built = syntaxRows(token, liveScope(generic));
      if (built.length > 0) {
        const entry = {
          label: boxLabel(token),
          boxes: [token],
          type: whole,
          symbol: token.symbol,
          rows: built,
          context: generic,
        };
        pushEntry(withChecker(entry, checker));
        return;
      }
    }
    openRow({label: boxLabel(token), type: whole, symbol: token.symbol, kind: 'type'});
  }
  function openRow(row) {
    if (row.type === undefined) {
      return;
    }
    if (row.kind === 'property') {
      const checker = originChecker(row);
      const entry = propertyDigEntry(ts, checker, row);
      if (entry === undefined) {
        return;
      }
      pushEntry(withChecker(entry, checker));
      return;
    }
    const checker = originChecker(row);
    const alias = aliasMemberInfo(ts, row.type, checker);
    if (alias !== undefined) {
      const entry = aliasEntry(checker, row.label, row.type, alias);
      pushEntry(withChecker(entry, checker));
      return;
    }
    const outer = liveScope(row.generic);
    const entry = abstractEntry(ts, checker, row.label, row.type, outer, row.symbol);
    if (entry !== undefined) {
      pushEntry(withChecker(entry, checker));
      return;
    }
    if (row.parts !== undefined) {
      const rows = typeShapeTree(ts, row.type, checker);
      if (rows.length === 0) {
        const built = syntaxRows({text: row.label, type: row.type, parts: row.parts}, outer);
        if (built.length > 0) {
          const box = {text: row.label, type: row.type, symbol: row.symbol, parts: row.parts};
          const entry = {
            label: row.label,
            boxes: [box],
            type: row.type,
            symbol: row.symbol,
            rows: built,
            context: row.generic,
          };
          pushEntry(withChecker(entry, checker));
          return;
        }
      }
    }
    const fallback = {label: row.label, type: row.type, symbol: row.symbol};
    if (row.rows !== undefined) {
      fallback.rows = row.rows;
    }
    if (row.header !== undefined) {
      fallback.header = row.header;
    }
    if (row.boxes !== undefined) {
      fallback.boxes = row.boxes;
    }
    pushEntry(withChecker(fallback, checker));
  }
/**
 * Focuses the input of one generic parameter, but only while that input is
 * on screen: a parameter link in a deeper crumb names the input of a view
 * that is not shown, and focusing a hidden input would move nothing.
 * @param {object} generic - The inputs scope whose input to focus.
 * @param {number} index - The parameter position.
 * @returns {void} Nothing.
 */
  function focusGenericInput(generic, index) {
    if (generic.inputs === undefined) {
      return;
    }
    const input = generic.inputs[index];
    if (input === undefined || !rowsBox.contains(input)) {
      return;
    }
    if (typeof input.focus === 'function') {
      input.focus();
    }
  }
  function digBoundTarget(generic, index) {
    if (generic === undefined) {
      return;
    }
    const argType = generic.argTypes[index];
    if (argType === undefined || argType.isTypeParameter()) {
      focusGenericInput(generic, index);
      return;
    }
    const target = generic.params[index];
    const {args} = liveScope(generic);
    openRow({label: target.name + ' = ' + args[index], type: argType, symbol: target.symbol, kind: 'typeparam'});
  }
/**
 * Tells whether a developed path lies under one alias side: a side index
 * develops the side itself, a nested path starts with its side.
 * @param {number|Array<number>} path - The developed side or nested path.
 * @param {number} side - The alias side index.
 * @returns {boolean} True when the path develops inside the side.
 */
  function underSide(path, side) {
    if (Array.isArray(path)) {
      return path[0] === side;
    }
    return path === side;
  }
/**
 * Reads the developed paths of the shown view from its header, the one
 * place they live.
 * @returns {Array<number|Array<number>>} The developed sides and nested paths.
 */
  function developedPaths() {
    const header = rowsBox.querySelector('.dig-header');
    return JSON.parse(header.dataset.developed ?? '[]');
  }
/**
 * Develops the shown view to exactly the given paths: the header stores
 * them, splices the developed boxes into its formula in place, and every
 * side toggle of the view shows whether its side is open.
 * @param {Array<number|Array<number>>} paths - The sides and nested paths to develop.
 * @returns {void} Nothing.
 */
  function develop(paths) {
    const header = rowsBox.querySelector('.dig-header');
    header.dataset.developed = JSON.stringify(paths);
    fillHeader(header, currentEntry());
    rowsBox.querySelectorAll('.dig-toggle').forEach((toggle) => {
      const side = Number(toggle.dataset.side);
      const open = paths.some((path) => underSide(path, side));
      toggle.className = open ? 'dig-toggle dig-toggle-open' : 'dig-toggle';
      toggle.textContent = open ? '−' : '+';
    });
  }
  function digRow(row, entry) {
    const className = row.matches === false ? 'dig-row dig-row-bad' : 'dig-row';
    const button = Button(
      {
        className,
        onclick: () => openRow(row),
      },
      Span({className: 'dig-kind'}, row.kind),
      row.label,
    );
  // The toggle develops one alias side in place while the row click keeps
  // drilling into it: the header owns the expansion list, so a crumb keeps
  // it with its view. Collapsing a member also drops the nested expansions
  // beneath it, since they name boxes inside the restored side.
    if (entry !== undefined && row.side !== undefined && row.developable === true) {
      const toggle = Span(
        {
          className: 'dig-toggle',
          dataset: {side: String(row.side)},
          onclick: (event) => {
            event.stopPropagation();
            const developed = developedPaths();
            const kept = developed.filter((path) => !underSide(path, row.side));
            if (kept.length === developed.length) {
              kept.push(row.side);
            }
            develop(kept);
          },
        },
        '+',
      );
      button.append(toggle);
    }
    return button;
  }
/**
 * Builds one token of a view's header: a parameter links to its input, a
 * box groups its parts and opens whole, and a name links to its type unless
 * it names the viewed type itself.
 * @param {object} token - The header token.
 * @param {object} current - The entry the header shows.
 * @param {Array<object>} [shown] - The rendered formula tokens, so a box click can find its path.
 * @returns {string|HTMLElement} The text or node.
 */
  function headerToken(token, current, shown) {
    if (token.param !== undefined) {
      return Span(
        {
          className: 'dig-token dig-token-type',
          onclick: () => digBoundTarget(scopeOf(current), token.param),
        },
        token.text,
      );
    }
    const self = token.type === current.type && current.tokens === undefined;
    if (token.parts !== undefined) {
      const scope = scopeOf(current);
      const parts = token.parts.map((part) => boxToken(part, scope, shown));
      if (token.type === undefined || self) {
        return Span({}, parts);
      }
      return Span(
        {
          className: 'dig-token dig-token-type',
          onclick: (event) => {
            event.stopPropagation();
            openBoxWhole(token, scope, shown);
          },
        },
        parts,
      );
    }
    if (token.link === undefined || token.type === undefined || self) {
      return token.text;
    }
    return Span(
      {
        className: 'dig-token dig-token-' + token.link,
        onclick: () => {
          openRow({
            label: token.text,
            type: token.type,
            symbol: token.symbol,
            kind: token.link,
            checker: token.checker,
          });
        },
      },
      token.text,
    );
  }
/**
 * Explains a Final Type that comes from the value instead of its rejected
 * annotation, with the checker's own reason for every problem it reported
 * on the annotation or on the declaration the annotation names.
 * @param {{annotation: string, problems: Array<{code: number, message: string}>}} rejected - The note.
 * @returns {HTMLElement} The note.
 */
  function rejectedNote(rejected) {
    const problems = rejected.problems.map((problem) => {
      return Div({className: 'dig-problem'}, 'TS' + problem.code + ': ' + problem.message);
    });
    return Div(
      {className: 'dig-rejected'},
      'The checker rejects the annotation ' + rejected.annotation + ', so this declaration is typed any. Shown above is the type its value infers to.',
      problems,
    );
  }
  function headline(text) {
    return Div({className: 'dig-headline'}, text);
  }
  function scopeOf(entry) {
    if (entry.context !== undefined) {
      return entry.context;
    }
    return entry.generic;
  }
  function boxLabel(token) {
    const firstLine = token.text.split('\n')[0];
    if (firstLine === token.text) {
      return token.text;
    }
    return firstLine + '...';
  }
/**
 * Builds one box token: a parameter links to its input, a typed leaf digs
 * its type, plain text stays text, and a box with parts groups them and
 * opens whole.
 * @param {object} token - The box token.
 * @param {object} [generic] - The inputs scope the box renders under.
 * @param {Array<object>} [shown] - The rendered formula tokens when the box sits in the header.
 * @returns {string|HTMLElement} The text or node.
 */
  function boxToken(token, generic, shown) {
    if (token.parts === undefined) {
      if (token.param !== undefined) {
        const position = token.param;
        return Span(
          {
            className: 'dig-token dig-token-type',
            onclick: (event) => {
              event.stopPropagation();
              digBoundTarget(generic, position);
            },
          },
          token.text,
        );
      }
      if (token.type === undefined) {
        return token.text;
      }
      const target = token.type;
      const handle = token.symbol;
      const label = boxLabel(token);
      const kind = token.link === undefined ? 'type' : token.link;
      const {checker} = token;
      return Span(
        {
          className: 'dig-token dig-token-' + kind,
          onclick: (event) => {
            event.stopPropagation();
            openRow({label, type: target, symbol: handle, kind, checker});
          },
        },
        token.text,
      );
    }
    const parts = token.parts.map((part) => boxToken(part, generic, shown));
    if (token.type === undefined) {
      return Span({}, parts);
    }
    return Span(
      {
        className: 'dig-token dig-token-type',
        onclick: (event) => {
          event.stopPropagation();
          openBoxWhole(token, generic, shown);
        },
      },
      parts,
    );
  }
/**
 * Fills a view's header with the formula of its entry. The header element
 * is where the view's expansion lives: `data-developed` holds the JSON list
 * of developed alias sides and nested box paths, and an alias header
 * splices exactly those into its written formula. A failed or blank live
 * probe calls this again to restore the header it showed first.
 * @param {HTMLElement} header - The header element.
 * @param {object} current - The entry the header shows.
 * @returns {void} Nothing.
 */
  function fillHeader(header, current) {
    const {checker} = current;
    if (current.boxes !== undefined) {
      const scope = scopeOf(current);
      header.replaceChildren(...current.boxes.map((token) => boxToken(token, scope)));
      return;
    }
    if (current.tokens !== undefined) {
    // A developed side splices its evaluated tokens into the written
    // formula, so one member expands in place while its siblings stay put.
    // The empty list keeps the plain tokens, which bite-proves the splice
    // adds nothing when nothing is expanded. Each box closes over the token
    // tree it was rendered from, because only the displayed tokens match a
    // click by identity.
      let {tokens} = current;
      const developed = JSON.parse(header.dataset.developed ?? '[]');
      if (current.alias !== undefined && developed.length > 0) {
        tokens = developedAliasTokens(ts, checker, current.alias, developed);
      }
      const shown = tokens;
      header.replaceChildren(...tokens.map((token) => headerToken(token, current, shown)));
      return;
    }
    if (current.header === undefined) {
      const tokens = headerTokens(ts, checker, current.type, true);
      header.replaceChildren(...tokens.map((token) => headerToken(token, current)));
      return;
    }
    header.textContent = current.header;
  }
/**
 * Builds the inputs section of a generic view and its live readout: one
 * input per parameter, prefilled from the entry, whose typed values are the
 * only copy of the specialization. The scope records its input nodes, so
 * everything that digs deeper reads the values straight from them.
 * @param {object} current - The generic entry.
 * @param {HTMLElement} header - The view's header, which follows the probe.
 * @returns {Array<HTMLElement>} The section nodes, in order.
 */
  function genericSection(current, header) {
    const {generic, checker} = current;
    const symbols = generic.params.map((param) => param.symbol);
    const liveBox = Div({});
    let pending;
    const refresh = () => {
      const argTexts = generic.inputs.map((input) => input.value);
    // Any blank input waits for its argument, because probing a
    // half-written specialization like DSDF<, number> can only answer
    // with the checker's syntax error instead of a shape.
      if (argTexts.some((text) => text === '')) {
        liveBox.replaceChildren(Div({className: 'dig-hint'}, 'Type an argument above to see the specialization.'));
        fillHeader(header, current);
        return;
      }
      let probed;
      try {
        probed = probeSpecialization(generic.qualified, argTexts);
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        liveBox.replaceChildren(Div({className: 'dig-error'}, 'The live probe crashed: ' + detail));
        fillHeader(header, current);
        return;
      }
      if (probed.type === undefined || probed.problems.length > 0) {
        let message = 'The specialization did not resolve.';
        if (probed.problems.length > 0) {
          message = probed.problems.join(' ');
        }
        liveBox.replaceChildren(Div({className: 'dig-error'}, message));
        fillHeader(header, current);
        return;
      }
    // The rows, the readout and the header must read through the probe's
    // own checker, because only it sees the reference's arguments: a
    // later checker falls back to the target's outer parameters and every
    // member would show the bare parameter again.
      const liveChecker = probed.checker;
    // The header follows the input with the resolved shape, because the
    // user tests the alias by typing and the viewed line must evaluate
    // instead of staying abstract. Every generic entry follows, also one
    // whose header opened as an evaluated type: IsTitle<string> opens as
    // true and must turn false when the input becomes 123.
      const tokens = headerTokens(ts, liveChecker, probed.type);
      tokens.forEach((token) => {
        tagChecker(token, liveChecker);
      });
      header.replaceChildren(...tokens.map((token) => headerToken(token, current)));
    // The readout expands the probe alias, because typeToString would
    // print the probe's own name instead of the evaluation.
      const evaluated = expandedTypeString(ts, probed.type, liveChecker, false, 0);
      const readout = generic.qualified + '<' + argTexts.join(', ') + '> = ' + evaluated;
      const rows = typeShapeTree(ts, probed.type, liveChecker).map((row) => {
        return digRow({...row, checker: liveChecker}, current);
      });
      liveBox.replaceChildren(Div({className: 'dig-result'}, readout), ...rows);
    };
    const schedule = () => {
      if (pending !== undefined) {
        clearTimeout(pending);
      }
      pending = setTimeout(refresh, 250);
    };
    const labelled = [];
    generic.inputs = generic.params.map((param, index) => {
      const bound = generic.argTypes[index];
      let {name} = param;
      if (bound !== undefined && bound.isTypeParameter() === false) {
        name = Span(
          {
            className: 'dig-token dig-token-type',
            onclick: () => digBoundTarget(generic, index),
          },
          param.name,
        );
      }
      const constraint = [];
      if (param.constraintNode !== undefined) {
        const tokens = boxTokens(ts, checker, param.constraintNode, symbols);
        constraint.push(' extends ', ...tokens.map((token) => boxToken(token, generic)));
      }
      const input = Input({
        className: 'dig-input',
        spellcheck: false,
        value: generic.args[index],
        oninput: schedule,
      });
      labelled.push(Span({className: 'dig-kind'}, name, constraint), input);
      return input;
    });
    refresh();
    const section = [
      headline('Inputs'),
      Div({className: 'dig-args'}, labelled),
      headline('Dig deeper'),
      liveBox,
    ];
    if (generic.abstract === true) {
      const rows = typeShapeTree(ts, current.type, checker).map((row) => digRow(row, current));
      section.push(headline('Abstract shape'), ...rows);
    }
    return section;
  }
/**
 * Builds the preview section of a view: the clicked type's own declaration
 * with a copy button, plus a reveal button for a declaration in the edited
 * file or the file and line it comes from otherwise.
 * @param {object} current - The entry the view shows.
 * @param {object} declaration - The declaration node to preview.
 * @returns {Array<HTMLElement>} The section nodes, in order.
 */
  function previewSection(current, declaration) {
    const {checker} = current;
    let symbols = [];
    if (current.generic !== undefined) {
      symbols = current.generic.params.map((param) => param.symbol);
    }
    const tokens = boxTokens(ts, checker, declaration, symbols, 8);
    const preview = Pre(
      {className: 'dig-preview'},
      tokens.map((token) => boxToken(token, current.generic)),
    );
    const copy = Button(
      {
        className: 'dig-copy',
        onclick: () => copyText(preview.textContent, copy),
      },
      'Copy',
    );
    const section = [headline('Clicked Type'), preview, copy];
    const declarationFile = declaration.getSourceFile().fileName;
    if (declarationFile === fileName) {
      const reveal = () => {
        const location = offsetToRowColumn(files[fileName], declaration.getStart());
        editor.gotoLine(location.row + 1, location.column);
        editor.focus();
      };
      section.push(Button({className: 'dig-reveal', onclick: reveal}, 'Reveal in editor'));
      return section;
    }
    const originFile = declarationFile.split('/').pop();
    const start = declaration.getSourceFile().getLineAndCharacterOfPosition(declaration.getStart());
    const line = start.line + 1;
    section.push(Div({className: 'dig-origin'}, 'Declared in ' + originFile + ':' + line));
    return section;
  }
/**
 * Builds the whole view of one entry once: its header, the preview, the
 * inputs or the rows. The view stays attached to its crumb, so returning to
 * a crumb shows the very same nodes with every typed input and every
 * developed side as the reader left them.
 * @param {object} current - The entry to show.
 * @returns {HTMLElement} The view.
 */
  function buildView(current) {
    const view = Div({className: 'dig-view'});
    if (current.type === undefined) {
      return view;
    }
  // Each entry renders through the checker its type came from: a probe
  // since then rebuilt the program, and the newest checker no longer knows
  // the entry's types (an array prints as Array<...> instead of (...)[]).
    const {checker} = current;
    const header = Div({className: 'dig-header'});
    fillHeader(header, current);
  // The first section is the final shape: generics open from their template,
  // but the label names what the section evaluates to once inputs resolve.
    view.append(headline('Final Type'), header);
    if (current.rejected !== undefined) {
      view.append(rejectedNote(current.rejected));
    }
    let declaration;
    if (current.probed === true) {
    // A probed box evaluates through a scratch alias that is gone again, so
    // the preview names the declaration the box came from instead.
      declaration = digDeclaration(ts, undefined, current.symbol);
    } else if (current.generic === undefined) {
      declaration = digDeclaration(ts, current.type, current.symbol);
    } else {
      declaration = digDeclaration(ts, undefined, current.symbol);
    }
    if (declaration !== undefined) {
    // The preview is the clicked type's own declaration: provenance for the
    // shape above, not a second type.
      view.append(...previewSection(current, declaration));
    }
    if (current.generic !== undefined) {
    // Generic entries end here: falling through would render the resolved
    // shape a second time under another Dig deeper headline, burying the
    // live readout above it.
      view.append(...genericSection(current, header));
      return view;
    }
    let {rows} = current;
    if (rows === undefined) {
      rows = typeShapeTree(ts, current.type, checker);
    }
    if (rows.length === 0) {
      view.append(Div({className: 'dig-empty'}, 'Nothing further to dig into.'));
      return view;
    }
    const buttons = rows.map((row) => digRow(row, current));
    if (current.focus !== undefined && buttons[current.focus] !== undefined) {
      buttons[current.focus].classList.add('dig-row-focus');
    }
    view.append(headline('Dig deeper'), ...buttons);
    return view;
  }
/**
 * Reads the entry of the active crumb: the trail element is the only record
 * of where the reader stands.
 * @returns {object|undefined} The shown entry, none before the first dig.
 */
  function currentEntry() {
    const active = trailBox.querySelector('.crumb.active');
    if (active === null) {
      return undefined;
    }
    return active.entry;
  }
/**
 * Shows the view of a crumb and marks the crumb active.
 * @param {HTMLElement} crumb - The crumb, carrying its entry and view.
 * @returns {void} Nothing.
 */
  function showCrumb(crumb) {
    if (onOpen !== undefined) {
      onOpen();
    }
    trailBox.querySelectorAll('.crumb').forEach((other) => {
      other.classList.toggle('active', other === crumb);
    });
    rowsBox.replaceChildren(crumb.view);
    const focused = crumb.view.querySelector('.dig-row-focus');
    if (focused !== null) {
      focused.scrollIntoView({block: 'nearest'});
    }
  }
/**
 * Digs one level deeper: the crumbs right of the active one are cut, since
 * a new dig replaces the way forward, and a new crumb with the entry and
 * its freshly built view becomes active. Without an active crumb the trail
 * starts over, dropping the hint or the crumbs of an earlier dig.
 * @param {object} entry - The entry to show.
 * @returns {void} Nothing.
 */
  function pushEntry(entry) {
    const active = trailBox.querySelector('.crumb.active');
    if (active === null) {
      trailBox.replaceChildren();
    } else {
      const nodes = Array.from(trailBox.children);
      nodes.slice(nodes.indexOf(active) + 1).forEach((node) => {
        node.remove();
      });
      trailBox.append(Span({className: 'crumb-separator'}, '›'));
    }
    const view = buildView(entry);
    const crumb = Button(
      {
        className: 'crumb',
        entry,
        view,
        onclick: () => showCrumb(crumb),
      },
      entry.label,
    );
    trailBox.append(crumb);
    showCrumb(crumb);
  }
  function freshEntry(entry) {
    trailBox.replaceChildren();
    pushEntry(entry);
  }
  editor.commands.addCommand({
    name: 'digType',
    bindKey: {win: 'F12', mac: 'F12'},
    exec: () => {
      const cursor = editor.selection.getCursor();
      startDigAt(cursor.row, cursor.column);
    },
  });
  editor.container.addEventListener('click', (event) => {
    if (event.ctrlKey !== true && event.metaKey !== true) {
      return;
    }
    const position = editor.renderer.screenToTextCoordinates(event.clientX, event.clientY);
    startDigAt(position.row, position.column);
  });
  // Starts a fresh dig at a token another view rendered, like a name in a
  // hover card, using the checker that view's types came from. Releasing the
  // active crumb makes the next push start a new trail; a token that digs
  // into nothing hands the crumb back, so the trail stays as it was.
  const digToken = (token, checker) => {
    const active = trailBox.querySelector('.crumb.active');
    if (active !== null) {
      active.classList.remove('active');
    }
    openRow({
      label: token.text,
      type: token.type,
      symbol: token.symbol,
      kind: token.link,
      checker,
    });
    if (active !== null && trailBox.querySelector('.crumb.active') === null) {
      active.classList.add('active');
    }
  };
  return {startDigAt, digToken};
}
