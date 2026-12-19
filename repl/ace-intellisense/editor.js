window.module = {exports: {}};
// Zero build steps: the compiler and its libs load straight from the
// workspace node_modules, same origin, so the browser never asks for
// local-network access. Custom fork without touching code:
//   editor.html?ts=http://127.0.0.1:8000/built/local/typescript.js&code=code-01.js
// Libs always load from the directory the compiler came from.
import {
  abstractEntry,
  abstractGenericArgs,
  abstractGenericInfo,
  abstractHeaderTokens,
  abstractReferenceEntry,
  annotatedReference,
  aliasMemberInfo,
  aliasWrittenReference,
  annotationInfo,
  argumentIndexAtOffset,
  boxPath,
  isDevelopable,
  probeAliasText,
  probeTypeNode,
  boxTokens,
  callExpressionAtCallee,
  callOverloadRows,
  callShapeTree,
  completionsAtOffset,
  createLanguageServiceHost,
  deepestNodeAtPosition,
  developedAliasTokens,
  digDeclaration,
  diagnosticsWithin,
  digTrail,
  editorLanguage,
  enclosingCallExpression,
  expandedTypeString,
  foldTokens,
  fetchRealLibFiles,
  filePickerEntries,
  filledGenericArgs,
  genericTargetInfo,
  headerTokens,
  holderSymbolAtPosition,
  hoverCard,
  hoverTypeAtPosition,
  isPlainAlias,
  keyofAliasInfo,
  offsetToRowColumn,
  offsetUnderPointer,
  previewSymbol,
  rejectedAnnotation,
  propertyDigEntry,
  resolveCodePath,
  rowColumnToOffset,
  signatureBoxes,
  spanCovers,
  boxScopeProbe,
  syntaxRows,
  typeReferenceAtName,
  typeShapeTree,
  writtenGenericInfo,
} from './lib/index.js';
const params = new URLSearchParams(location.search);
export const tsUrl = params.get('ts') || new URL('../node_modules/typescript/lib/typescript.js', import.meta.url).href;
export const codeParam = params.get('code') || 'code-02.ts';
export const codeFile = resolveCodePath(codeParam);
export const language = editorLanguage(codeFile);
export const exampleFile = language.exampleFile;
await import(tsUrl);
const debug = false;
export const ts = window.module.exports;
export const code = await (await fetch(codeFile)).text();
export const url = tsUrl.slice(0, tsUrl.lastIndexOf('/') + 1);
export const realFileNames = [
  'lib.es2015.d.ts',
  'lib.es5.d.ts',
  'lib.es2015.core.d.ts',
  'lib.es2015.collection.d.ts',
  'lib.es2015.iterable.d.ts',
  'lib.es2015.generator.d.ts',
  'lib.es2015.promise.d.ts',
  'lib.es2015.proxy.d.ts',
  'lib.es2015.reflect.d.ts',
  'lib.es2015.symbol.d.ts',
  'lib.es2015.symbol.wellknown.d.ts',
];
export const realFiles = await fetchRealLibFiles(fetch, url, realFileNames);
export const virtualFiles = {...realFiles, [exampleFile]: code};
export const versions = {[exampleFile]: '0'};
export const options = {
  target: ts.ScriptTarget.Latest,
  lib: ['lib.es2015.d.ts'],
  allowJs: true,
  checkJs: true,
  strict: true,
};
export const host = createLanguageServiceHost(ts, virtualFiles, versions, options, 'lib.es2015.d.ts');
export const services = ts.createLanguageService(host);
export const editor = ace.edit('editor');
editor.setTheme('ace/theme/monokai');
ace.config.setModuleUrl('ace/mode/javascript', './ace-modes/mode-javascript.js');
// TypeScript demos use the stock ACE mode from the compiler directory while
// JavaScript demos keep the vendored mode registered above.
editor.session.setMode(language.aceMode);
editor.session.setUseWorker(false); // Disables the worker that runs Ace's syntax checking - we use IntelliSense instead
editor.session.setUseWrapMode(false);
editor.setValue(code);
editor.selection.clearSelection();
// Explorer sidebar: one link per demo file, relocating through ?code= so a
// click reloads the editor on that file while keeping a custom ?ts= compiler.
export const codeFiles = [
  'code-00.ts',
  'code-00.js',
  'code-01.js',
  'code-02.ts',
  'code-03.ts',
  'code-errors.ts',
  'ts test type programming.ts',
];
const picker = document.getElementById('filepicker');
filePickerEntries(codeFiles, codeParam, params.get('ts')).forEach((entry) => {
  const link = document.createElement('a');
  link.href = entry.href;
  link.textContent = entry.name;
  if (entry.active) {
    link.classList.add('active');
  }
  picker.append(link);
});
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
let trail = {entries: [], index: -1};
const digTrailBox = document.getElementById('digtrail');
const digRowsBox = document.getElementById('digrows');
let liveInputs = [];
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
  const probeText = prelude + probeAliasText(exampleFile, probeName, reference);
  const original = virtualFiles[exampleFile];
  virtualFiles[exampleFile] = original + probeText;
  versions[exampleFile] = (parseInt(versions[exampleFile]) + 1).toString();
  let probed;
  let probeChecker;
  try {
    const program = services.getProgram();
    probeChecker = program.getTypeChecker();
    const probedFile = program.getSourceFile(exampleFile);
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
    virtualFiles[exampleFile] = original;
    versions[exampleFile] = (parseInt(versions[exampleFile]) + 1).toString();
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
  const area = document.createElement('textarea');
  area.value = text;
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
  const tsPos = rowColumnToOffset(virtualFiles[exampleFile], row, column);
  const info = services.getQuickInfoAtPosition(exampleFile, tsPos);
  if (info === undefined || info.displayParts === undefined) {
    return;
  }
  const program = services.getProgram();
  const sourceFile = program.getSourceFile(exampleFile);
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
        trail = digTrail({entries: [], index: -1}, {direction: 'push', entry: withChecker(entry, checker)});
        renderDig();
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
      trail = digTrail({entries: [], index: -1}, {direction: 'push', entry: withChecker(entry, checker)});
      renderDig();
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
        trail = digTrail(trail, {direction: 'push', entry: withChecker(entry, checker)});
        renderDig();
        return;
      }
      // A bare plain alias is not a specialization: PartialTodo in an
      // annotation names no arguments and declares no parameters, so it
      // digs the resolved shape with its own declaration and no Inputs.
      // Only the reference that spells its arguments (Partial<Todo>) or a
      // genuinely generic name opens inputs.
      if (reference.typeArguments === undefined && isPlainAlias(ts, viewed)) {
        const entry = {label, type: resolved, symbol: viewed};
        trail = digTrail(trail, {direction: 'push', entry: withChecker(entry, checker)});
        renderDig();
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
          trail = digTrail({entries: [], index: -1}, {direction: 'push', entry: withChecker(genericEntry, checker)});
          renderDig();
          return;
        }
        // The checker spreads variadic tuples before the sidebar sees them,
        // so the evaluated shape lost the alias link and the argument count:
        // the written reference still spells both and rebuilds the inputs.
        const fallback = writtenGenericInfo(ts, checker, reference);
        if (fallback !== undefined) {
          const nested = checker.getSymbolAtLocation(reference.typeName);
          const genericEntry = {label, type: resolved, symbol: previewSymbol(ts, nested, fallback.symbol), generic: fallback.generic};
          trail = digTrail({entries: [], index: -1}, {direction: 'push', entry: withChecker(genericEntry, checker)});
          renderDig();
          return;
        }
        const plainEntry = {label, type: resolved, symbol: viewed};
        trail = digTrail({entries: [], index: -1}, {direction: 'push', entry: withChecker(plainEntry, checker)});
        renderDig();
        return;
      }
      const entry = aliasEntry(checker, label, resolved, alias);
      trail = digTrail({entries: [], index: -1}, {direction: 'push', entry: withChecker(entry, checker)});
      renderDig();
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
    trail = digTrail({entries: [], index: -1}, {direction: 'push', entry: withChecker(genericEntry, checker)});
    renderDig();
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
    trail = digTrail({entries: [], index: -1}, {direction: 'push', entry: withChecker(entry, checker)});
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
      trail = digTrail({entries: [], index: -1}, {direction: 'push', entry: withChecker(entry, checker)});
      renderDig();
      return;
    }
    const keys = keyofAliasInfo(ts, checker, named);
    if (keys !== undefined) {
      const entry = aliasEntry(checker, label, type, keys);
      trail = digTrail({entries: [], index: -1}, {direction: 'push', entry: withChecker(entry, checker)});
      renderDig();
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
        trail = digTrail(trail, {direction: 'push', entry: withChecker(entry, checker)});
        renderDig();
        return;
      }
      const resolved = checker.getTypeFromTypeNode(written);
      const spelled = written.typeArguments === undefined ? [] : written.typeArguments.map((arg) => arg.getText());
      const built = abstractReferenceEntry(ts, checker, resolved, spelled, undefined, undefined, written);
      if (built !== undefined) {
        const entry = {label, type: resolved, symbol: previewSymbol(ts, named, built.symbol), generic: built.generic, tokens: built.tokens};
        trail = digTrail({entries: [], index: -1}, {direction: 'push', entry: withChecker(entry, checker)});
        renderDig();
        return;
      }
      const fallback = writtenGenericInfo(ts, checker, written);
      if (fallback !== undefined) {
        const entry = {label, type: resolved, symbol: previewSymbol(ts, named, fallback.symbol), generic: fallback.generic};
        trail = digTrail({entries: [], index: -1}, {direction: 'push', entry: withChecker(entry, checker)});
        renderDig();
        return;
      }
      trail = digTrail({entries: [], index: -1}, {direction: 'push', entry: withChecker({label, type: resolved, symbol: named}, checker)});
      renderDig();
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
      trail = digTrail({entries: [], index: -1}, {direction: 'push', entry: withChecker(entry, checker)});
    } else {
      // Every handle previews its own line: Todo["title"] evaluates to
      // string with no handle of its own, so the fallback keeps the cursor
      // symbol and the clicked type shows the user's own line instead of
      // vanishing. Handles without declarations fall through inside
      // digDeclaration, so keeping the symbol can only add previews, never
      // move an existing one.
      const fallback = {label, type, symbol: named};
      trail = digTrail({entries: [], index: -1}, {direction: 'push', entry: withChecker(fallback, checker)});
    }
  }
  renderDig();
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
  return trail.entries[trail.index].checker;
}
function aliasEntry(checker, label, type, alias) {
  return {
    label,
    type,
    symbol: alias.symbol,
    alias,
    developed: [],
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
function openBoxWhole(token, generic) {
  const current = trail.entries[trail.index];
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
    const shown = current.rendered === undefined ? current.tokens : current.rendered;
    const path = shown === undefined ? undefined : boxPath(shown, token);
    if (path !== undefined) {
      if (token.written !== undefined && isDevelopable(ts, checker, token.written)) {
        const developed = current.developed === undefined ? [] : current.developed.slice();
        developed.push(path);
        current.developed = developed;
        renderDig();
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
    planned = boxScopeProbe(ts, checker, exampleFile, token.written, scopeOf(current));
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
      trail = digTrail(trail, {direction: 'push', entry: withChecker(entry, probed.checker)});
      renderDig();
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
    trail = digTrail(trail, {direction: 'push', entry: withChecker(entry, checker)});
    renderDig();
    return;
  }
  const alias = aliasMemberInfo(ts, whole, checker);
  if (alias !== undefined) {
    const entry = aliasEntry(checker, boxLabel(token), whole, alias);
    trail = digTrail(trail, {direction: 'push', entry: withChecker(entry, checker)});
    renderDig();
    return;
  }
  const entry = abstractEntry(ts, checker, boxLabel(token), whole, generic, token.symbol, token.node);
  if (entry !== undefined) {
    trail = digTrail(trail, {direction: 'push', entry: withChecker(entry, checker)});
    renderDig();
    return;
  }
  const rows = typeShapeTree(ts, whole, checker);
  if (rows.length === 0 && token.parts !== undefined) {
    const built = syntaxRows(token, generic);
    if (built.length > 0) {
      const entry = {
        label: boxLabel(token),
        boxes: [token],
        type: whole,
        symbol: token.symbol,
        rows: built,
        context: generic,
      };
      trail = digTrail(trail, {direction: 'push', entry: withChecker(entry, checker)});
      renderDig();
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
    trail = digTrail(trail, {direction: 'push', entry: withChecker(entry, checker)});
    renderDig();
    return;
  }
  const checker = originChecker(row);
  const alias = aliasMemberInfo(ts, row.type, checker);
  if (alias !== undefined) {
    const entry = aliasEntry(checker, row.label, row.type, alias);
    trail = digTrail(trail, {direction: 'push', entry: withChecker(entry, checker)});
    renderDig();
    return;
  }
  const entry = abstractEntry(ts, checker, row.label, row.type, row.generic, row.symbol);
  if (entry !== undefined) {
    trail = digTrail(trail, {direction: 'push', entry: withChecker(entry, checker)});
    renderDig();
    return;
  }
  if (row.parts !== undefined) {
    const rows = typeShapeTree(ts, row.type, checker);
    if (rows.length === 0) {
      const built = syntaxRows({text: row.label, type: row.type, parts: row.parts}, row.generic);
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
        trail = digTrail(trail, {direction: 'push', entry: withChecker(entry, checker)});
        renderDig();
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
  trail = digTrail(trail, {direction: 'push', entry: withChecker(fallback, checker)});
  renderDig();
}
function focusGenericInput(index) {
  const input = liveInputs[index];
  if (input === undefined) {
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
    focusGenericInput(index);
    return;
  }
  const target = generic.params[index];
  openRow({label: target.name + ' = ' + generic.args[index], type: argType, symbol: target.symbol, kind: 'typeparam'});
}
function appendDigRow(container, row, entry) {
  const button = document.createElement('button');
  button.className = 'dig-row';
  if (row.matches === false) {
    button.className = 'dig-row dig-row-bad';
  }
  const kind = document.createElement('span');
  kind.className = 'dig-kind';
  kind.textContent = row.kind;
  button.append(kind);
  button.append(document.createTextNode(row.label));
  // The toggle develops one alias side in place while the row click keeps
  // drilling into it: the entry owns the expansion list, so crumbs carry
  // it back and forth for free. Collapsing a member also drops the nested
  // expansions beneath it, since they name boxes inside the restored side.
  if (entry !== undefined && row.side !== undefined && row.developable === true) {
    const toggle = document.createElement('span');
    const under = (developed) => {
      return Array.isArray(developed) ? developed[0] === row.side : developed === row.side;
    };
    const open = entry.developed !== undefined && entry.developed.some((developed) => under(developed));
    toggle.className = open ? 'dig-toggle dig-toggle-open' : 'dig-toggle';
    toggle.textContent = open ? '−' : '+';
    toggle.onclick = (event) => {
      event.stopPropagation();
      const developed = entry.developed === undefined ? [] : entry.developed.slice();
      if (developed.some((kept) => under(kept))) {
        entry.developed = developed.filter((kept) => under(kept) === false);
      } else {
        developed.push(row.side);
        entry.developed = developed;
      }
      renderDig();
    };
    button.append(toggle);
  }
  button.onclick = () => {
    openRow(row);
  };
  container.append(button);
  return button;
}
function appendHeaderToken(header, token, current) {
  if (token.param !== undefined) {
    const link = document.createElement('span');
    link.className = 'dig-token dig-token-type';
    link.textContent = token.text;
    link.onclick = () => {
      digBoundTarget(scopeOf(current), token.param);
    };
    header.append(link);
    return;
  }
  if (token.parts !== undefined) {
    const box = document.createElement('span');
    const self = token.type === current.type && current.tokens === undefined;
    if (token.type !== undefined && self === false) {
      box.className = 'dig-token dig-token-type';
      box.onclick = (event) => {
        event.stopPropagation();
        openBoxWhole(token, scopeOf(current));
      };
    }
    const scope = scopeOf(current);
    token.parts.forEach((part) => {
      appendBoxToken(box, part, scope);
    });
    header.append(box);
    return;
  }
  const self = token.type === current.type && current.tokens === undefined;
  if (token.link === undefined || token.type === undefined || self) {
    header.append(document.createTextNode(token.text));
  } else {
    const link = document.createElement('span');
    link.className = 'dig-token dig-token-' + token.link;
    link.textContent = token.text;
    link.onclick = () => {
      openRow({
        label: token.text,
        type: token.type,
        symbol: token.symbol,
        kind: token.link,
        checker: token.checker,
      });
    };
    header.append(link);
  }
}
/**
 * Explains a Final Type that comes from the value instead of its rejected
 * annotation, with the checker's own reason for every problem it reported
 * on the annotation or on the declaration the annotation names.
 * @param {{annotation: string, problems: Array<{code: number, message: string}>}} rejected - The note.
 * @returns {void} Nothing.
 */
function appendRejectedNote(rejected) {
  const note = document.createElement('div');
  note.className = 'dig-rejected';
  note.textContent = 'The checker rejects the annotation ' + rejected.annotation + ', so this declaration is typed any. Shown above is the type its value infers to.';
  rejected.problems.forEach((problem) => {
    const line = document.createElement('div');
    line.className = 'dig-problem';
    line.textContent = 'TS' + problem.code + ': ' + problem.message;
    note.append(line);
  });
  digRowsBox.append(note);
}
function appendHeadline(text) {
  const headline = document.createElement('div');
  headline.className = 'dig-headline';
  headline.textContent = text;
  digRowsBox.append(headline);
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
function appendBoxToken(container, token, generic) {
  if (token.parts === undefined) {
    if (token.param !== undefined) {
      const position = token.param;
      const link = document.createElement('span');
      link.className = 'dig-token dig-token-type';
      link.textContent = token.text;
      link.onclick = (event) => {
        event.stopPropagation();
        digBoundTarget(generic, position);
      };
      container.append(link);
    } else if (token.type !== undefined) {
      const target = token.type;
      const handle = token.symbol;
      const label = boxLabel(token);
      const kind = token.link === undefined ? 'type' : token.link;
      const {checker} = token;
      const link = document.createElement('span');
      link.className = 'dig-token dig-token-' + kind;
      link.textContent = token.text;
      link.onclick = (event) => {
        event.stopPropagation();
        openRow({label, type: target, symbol: handle, kind, checker});
      };
      container.append(link);
    } else {
      container.append(document.createTextNode(token.text));
    }
    return;
  }
  const box = document.createElement('span');
  if (token.type !== undefined) {
    box.className = 'dig-token dig-token-type';
    box.onclick = (event) => {
      event.stopPropagation();
      openBoxWhole(token, generic);
    };
  }
  token.parts.forEach((part) => {
    appendBoxToken(box, part, generic);
  });
  container.append(box);
}
function renderDig() {
  digTrailBox.replaceChildren();
  digRowsBox.replaceChildren();
  liveInputs = [];
  trail.entries.forEach((entry, position) => {
    if (position > 0) {
      const separator = document.createElement('span');
      separator.className = 'crumb-separator';
      separator.textContent = '›';
      digTrailBox.append(separator);
    }
    const crumb = document.createElement('button');
    crumb.className = position === trail.index ? 'crumb active' : 'crumb';
    crumb.textContent = entry.label;
    crumb.onclick = () => {
      while (trail.index > position) {
        trail = digTrail(trail, {direction: 'back'});
      }
      while (trail.index < position) {
        trail = digTrail(trail, {direction: 'forward'});
      }
      renderDig();
    };
    digTrailBox.append(crumb);
  });
  const current = trail.entries[trail.index];
  if (current === undefined || current.type === undefined) {
    return;
  }
  // Each entry renders through the checker its type came from: a probe
  // since then rebuilt the program, and the newest checker no longer knows
  // the entry's types (an array prints as Array<...> instead of (...)[]).
  const {checker} = current;
  const header = document.createElement('div');
  header.className = 'dig-header';
  // The fill is a closure because a failed or blank live probe restores the
  // header it showed first, whichever of the shapes below that was.
  const fillHeader = () => {
    if (current.boxes !== undefined) {
      const scope = scopeOf(current);
      current.boxes.forEach((token) => {
        appendBoxToken(header, token, scope);
      });
    } else if (current.tokens !== undefined) {
      // A developed side splices its evaluated tokens into the written
      // formula, so one member expands in place while its siblings stay put.
      // The empty list keeps the plain tokens, which bite-proves the splice
      // adds nothing when nothing is expanded. The rendered tree is kept on
      // the entry because the next render rebuilds fresh token objects and
      // only the displayed ones match a click by identity.
      let {tokens} = current;
      if (
        current.alias !== undefined &&
        current.developed !== undefined &&
        current.developed.length > 0
      ) {
        tokens = developedAliasTokens(ts, checker, current.alias, current.developed);
      }
      current.rendered = tokens;
      tokens.forEach((token) => {
        appendHeaderToken(header, token, current);
      });
    } else if (current.header === undefined) {
      headerTokens(ts, checker, current.type, true).forEach((token) => {
        appendHeaderToken(header, token, current);
      });
    } else {
      header.textContent = current.header;
    }
  };
  fillHeader();
  // The first section is the final shape: generics open from their template,
  // but the label names what the section evaluates to once inputs resolve.
  appendHeadline('Final Type');
  digRowsBox.append(header);
  if (current.rejected !== undefined) {
    appendRejectedNote(current.rejected);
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
    appendHeadline('Clicked Type');
    const preview = document.createElement('pre');
    preview.className = 'dig-preview';
    const symbols = current.generic === undefined ? [] : current.generic.params.map((param) => param.symbol);
    boxTokens(ts, checker, declaration, symbols, 8).forEach((token) => {
      appendBoxToken(preview, token, current.generic);
    });
    digRowsBox.append(preview);
    const copy = document.createElement('button');
    copy.className = 'dig-copy';
    copy.textContent = 'Copy';
    copy.onclick = () => {
      if (preview.textContent !== null) {
        copyText(preview.textContent, copy);
      }
    };
    digRowsBox.append(copy);
    const declarationFile = declaration.getSourceFile().fileName;
    if (declarationFile === exampleFile) {
      const reveal = document.createElement('button');
      reveal.className = 'dig-reveal';
      reveal.textContent = 'Reveal in editor';
      reveal.onclick = () => {
        const location = offsetToRowColumn(virtualFiles[exampleFile], declaration.getStart());
        editor.gotoLine(location.row + 1, location.column);
        editor.focus();
      };
      digRowsBox.append(reveal);
    } else {
      const origin = document.createElement('div');
      origin.className = 'dig-origin';
      const originFile = declarationFile.split('/').pop();
      const line = declaration.getSourceFile().getLineAndCharacterOfPosition(declaration.getStart()).line + 1;
      origin.textContent = 'Declared in ' + originFile + ':' + line;
      digRowsBox.append(origin);
    }
  }
  if (current.generic !== undefined) {
    const generic = current.generic;
    appendHeadline('Inputs');
    const argsBox = document.createElement('div');
    argsBox.className = 'dig-args';
    const symbols = generic.params.map((param) => param.symbol);
    const inputs = generic.params.map((param, index) => {
      const nameLabel = document.createElement('span');
      nameLabel.className = 'dig-kind';
      const bound = generic.argTypes[index];
      if (bound !== undefined && bound.isTypeParameter() === false) {
        const nameLink = document.createElement('span');
        nameLink.className = 'dig-token dig-token-type';
        nameLink.textContent = param.name;
        nameLink.onclick = () => {
          digBoundTarget(generic, index);
        };
        nameLabel.append(nameLink);
      } else {
        nameLabel.append(document.createTextNode(param.name));
      }
      if (param.constraintNode !== undefined) {
        nameLabel.append(document.createTextNode(' extends '));
        boxTokens(ts, checker, param.constraintNode, symbols).forEach((token) => {
          appendBoxToken(nameLabel, token, generic);
        });
      }
      const input = document.createElement('input');
      input.className = 'dig-input';
      input.spellcheck = false;
      argsBox.append(nameLabel);
      argsBox.append(input);
      return input;
    });
    generic.args.forEach((arg, index) => {
      if (inputs[index] !== undefined) {
        inputs[index].value = arg;
      }
    });
    liveInputs = inputs;
    digRowsBox.append(argsBox);
    appendHeadline('Dig deeper');
    const liveBox = document.createElement('div');
    digRowsBox.append(liveBox);
    let pending;
    const restoreHeader = () => {
      header.replaceChildren();
      fillHeader();
    };
    const refresh = () => {
      const argTexts = inputs.map((input) => input.value);
      // The entry keeps the live values, so digging deeper carries the
      // current specialization instead of the initial prefill.
      generic.args = argTexts;
      // Any blank input waits for its argument, because probing a
      // half-written specialization like DSDF<, number> can only answer
      // with the checker's syntax error instead of a shape.
      if (argTexts.some((text) => text === '')) {
        liveBox.replaceChildren();
        const hint = document.createElement('div');
        hint.className = 'dig-hint';
        hint.textContent = 'Type an argument above to see the specialization.';
        liveBox.append(hint);
        restoreHeader();
        return;
      }
      let probed;
      try {
        probed = probeSpecialization(generic.qualified, argTexts);
      } catch (error) {
        liveBox.replaceChildren();
        const crashed = document.createElement('div');
        crashed.className = 'dig-error';
        const detail = error instanceof Error ? error.message : String(error);
        crashed.textContent = 'The live probe crashed: ' + detail;
        liveBox.append(crashed);
        restoreHeader();
        return;
      }
      liveBox.replaceChildren();
      if (probed.type === undefined || probed.problems.length > 0) {
        const message = document.createElement('div');
        message.className = 'dig-error';
        if (probed.problems.length === 0) {
          message.textContent = 'The specialization did not resolve.';
        } else {
          message.textContent = probed.problems.join(' ');
        }
        liveBox.append(message);
        restoreHeader();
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
      header.replaceChildren();
      headerTokens(ts, liveChecker, probed.type).forEach((token) => {
        tagChecker(token, liveChecker);
        appendHeaderToken(header, token, current);
      });
      // The readout expands the probe alias, because typeToString would
      // print the probe's own name instead of the evaluation.
      const result = document.createElement('div');
      result.className = 'dig-result';
      result.textContent = generic.qualified + '<' + argTexts.join(', ') + '> = ' +
        expandedTypeString(ts, probed.type, liveChecker, false, 0);
      liveBox.append(result);
      typeShapeTree(ts, probed.type, liveChecker).forEach((row) => {
        appendDigRow(liveBox, {...row, checker: liveChecker}, current);
      });
    };
    inputs.forEach((input) => {
      input.oninput = () => {
        if (pending !== undefined) {
          clearTimeout(pending);
        }
        pending = setTimeout(refresh, 250);
      };
    });
    refresh();
    if (generic.abstract === true) {
      appendHeadline('Abstract shape');
      typeShapeTree(ts, current.type, checker).forEach((row) => {
        appendDigRow(digRowsBox, row, current);
      });
    }
    // Generic entries end here: falling through would render the resolved
    // shape a second time under another Dig deeper headline, burying the
    // live readout above it.
    return;
  }
  const rows = current.rows === undefined ? typeShapeTree(ts, current.type, checker) : current.rows;
  if (rows.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'dig-empty';
    empty.textContent = 'Nothing further to dig into.';
    digRowsBox.append(empty);
    return;
  }
  appendHeadline('Dig deeper');
  const buttons = rows.map((row) => appendDigRow(digRowsBox, row, current));
  if (current.focus !== undefined) {
    const focused = buttons[current.focus];
    if (focused !== undefined) {
      focused.classList.add('dig-row-focus');
      focused.scrollIntoView({block: 'nearest'});
    }
  }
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
// The hover shows one card in the words of the dig panel. The same card can
// be pinned as a window that stays open, so every card carries its own
// state: the model it shows, the checker its types came from, the spot it
// digs, how far the reader escalated its budget and which folds they opened.
const tooltip = document.getElementById('tooltip');
let hideTimer;
let currentSpanStart = -1;
let currentSpanEnd = -1;
let tooltipRect = null;
let hoverState = null;
// The card opens only after the mouse rests on one spot this long, so the
// mouse can travel across the code to its target without a card popping up
// on every name it passes and covering the one it was heading for.
const hoverRestTime = 400;
let restTimer;
function cancelRest() {
  clearTimeout(restTimer);
  restTimer = undefined;
}
function hideTooltip() {
  cancelRest();
  tooltip.style.display = 'none';
  currentSpanStart = -1;
  currentSpanEnd = -1;
  tooltipRect = null;
  hoverState = null;
}
/**
 * The space a card's Final Type may take: every escalation step doubles the
 * lines and widens the lines, so a huge type opens up step by step.
 * @param {number} level - The escalation level, 0 when nothing was asked.
 * @returns {{lines: number, width: number}} The fold budget.
 */
function cardBudget(level) {
  return {lines: 8 * 2 ** level, width: 56 + 40 * level};
}
/**
 * Starts a fresh dig at a token of a card, like Ctrl+click starts one in the
 * editor, using the checker the card's types came from.
 * @param {object} token - The clicked header token.
 * @param {import('typescript').TypeChecker} checker - The card's checker.
 * @returns {void} Nothing.
 */
function digCardToken(token, checker) {
  trail = {entries: [], index: -1};
  openRow({
    label: token.text,
    type: token.type,
    symbol: token.symbol,
    kind: token.link,
    checker,
  });
}
function appendCardToken(parent, token, card, onChange) {
  if (token.fold !== undefined) {
    const fold = document.createElement('span');
    fold.className = 'hover-fold';
    fold.textContent = token.text;
    fold.onclick = () => {
      card.opened.add(token.fold);
      onChange();
    };
    parent.append(fold);
    return;
  }
  if (token.parts !== undefined) {
    token.parts.forEach((part) => {
      appendCardToken(parent, part, card, onChange);
    });
    return;
  }
  if (token.link === undefined || token.type === undefined) {
    parent.append(document.createTextNode(token.text));
    return;
  }
  const link = document.createElement('span');
  link.className = 'dig-token dig-token-' + token.link;
  link.textContent = token.text;
  link.onclick = () => {
    digCardToken(token, card.checker);
  };
  parent.append(link);
}
function cardButton(text, title, action) {
  const button = document.createElement('button');
  button.className = 'hover-button';
  button.textContent = text;
  button.title = title;
  button.onclick = action;
  return button;
}
function cardHeadline(box, text) {
  const headline = document.createElement('div');
  headline.className = 'hover-headline';
  headline.textContent = text;
  box.append(headline);
}
/**
 * Lets a pinned card move by its grip, the free space of its title bar,
 * so the heading and the buttons stay clickable.
 * @param {HTMLElement} box - The pinned card.
 * @param {HTMLElement} grip - The drag handle.
 * @returns {void} Nothing.
 */
function dragByGrip(box, grip) {
  grip.onmousedown = (event) => {
    event.preventDefault();
    const startX = event.pageX - parseFloat(box.style.left);
    const startY = event.pageY - parseFloat(box.style.top);
    const move = (moved) => {
      box.style.left = moved.pageX - startX + 'px';
      box.style.top = moved.pageY - startY + 'px';
    };
    const drop = () => {
      document.removeEventListener('mousemove', move);
      document.removeEventListener('mouseup', drop);
    };
    document.addEventListener('mousemove', move);
    document.addEventListener('mouseup', drop);
  };
}
/**
 * Fills a card element from its state: a title bar, the Final Type folded
 * into the budget of its level, the Clicked Type when it reads differently,
 * the documentation and the problems under the mouse. Every name digs, every
 * fold opens in place, and the buttons escalate, pin or close.
 * @param {HTMLElement} box - The card element.
 * @param {object} card - The card state.
 * @param {Function} onChange - Renders the card again after a state change.
 * @returns {void} Nothing.
 */
function renderCard(box, card, onChange) {
  box.replaceChildren();
  const {model} = card;
  const title = document.createElement('div');
  title.className = 'hover-title';
  const heading = document.createElement('span');
  if (model.heading === undefined) {
    heading.className = 'hover-heading';
    heading.textContent = 'problem';
  } else {
    heading.className = 'hover-heading dig-token';
    heading.textContent = model.heading.kind + ' ' + model.heading.name;
    heading.onclick = () => {
      startDigAt(card.row, card.column);
    };
  }
  const grip = document.createElement('span');
  grip.className = 'hover-grip';
  title.append(heading, grip);
  const shown = foldTokens(model.finalTokens, cardBudget(card.level), card.opened);
  const folded = shown.some((token) => token.fold !== undefined);
  if (card.level > 0) {
    title.append(cardButton('-', 'Show less', () => {
      card.level--;
      onChange();
    }));
  }
  if (folded) {
    title.append(cardButton('+', 'Show more of every fold', () => {
      card.level++;
      onChange();
    }));
  }
  if (card.pinned) {
    title.append(cardButton('x', 'Close', () => {
      document.body.removeChild(box);
    }));
    dragByGrip(box, grip);
  } else {
    title.append(cardButton('Pin', 'Keep this card open as a window', () => {
      pinCard(card);
    }));
  }
  box.append(title);
  if (shown.length > 0) {
    cardHeadline(box, 'Final Type');
    const final = document.createElement('pre');
    final.className = 'hover-final';
    shown.forEach((token) => {
      appendCardToken(final, token, card, onChange);
    });
    box.append(final);
  }
  if (model.clicked !== undefined) {
    cardHeadline(box, 'Clicked Type');
    const clicked = document.createElement('pre');
    clicked.className = 'hover-clicked';
    const link = document.createElement('span');
    link.className = 'dig-token dig-token-type';
    link.textContent = model.clicked;
    link.onclick = () => {
      startDigAt(card.row, card.column);
    };
    clicked.append(link);
    box.append(clicked);
  }
  if (model.docs !== '' || model.tags.length > 0) {
    cardHeadline(box, 'Docs');
    const docs = document.createElement('div');
    docs.className = 'hover-docs';
    docs.textContent = model.docs;
    model.tags.forEach((tag) => {
      const line = document.createElement('div');
      line.className = 'hover-tag';
      line.textContent = '@' + tag.name + ' ' + tag.text;
      docs.append(line);
    });
    box.append(docs);
  }
  if (model.problems.length > 0) {
    cardHeadline(box, 'Problem');
    model.problems.forEach((problem) => {
      const line = document.createElement('div');
      line.className = 'hover-problem';
      line.textContent = 'TS' + problem.code + ': ' + problem.message;
      box.append(line);
    });
  }
}
/**
 * Turns the hovered card into a window of its own that stays where the
 * hover was until it is closed, so a type can stay in view as a reminder
 * while the editor moves on. The window keeps its own copy of the state.
 * @param {object} card - The hovered card state.
 * @returns {void} Nothing.
 */
function pinCard(card) {
  const box = document.createElement('div');
  box.className = 'hover-card hover-pinned';
  box.style.left = tooltip.style.left;
  box.style.top = tooltip.style.top;
  box.style.display = 'block';
  const pinned = {...card, opened: new Set(card.opened), pinned: true};
  const render = () => {
    renderCard(box, pinned, render);
  };
  render();
  document.body.append(box);
  hideTooltip();
}
/**
 * Places the hover card above the hovered name, falling back below it when
 * the name sits at the top edge, so the card never covers the cursor.
 * @returns {void} Nothing.
 */
function placeHoverCard() {
  const startLoc = offsetToRowColumn(virtualFiles[exampleFile], currentSpanStart);
  const textPos = editor.renderer.textToScreenCoordinates(startLoc.row, startLoc.column);
  tooltip.style.visibility = 'hidden';
  tooltip.style.display = 'block';
  const height = tooltip.offsetHeight;
  let top = textPos.pageY - height - 5;
  if (top < 0) {
    top = textPos.pageY + editor.renderer.lineHeight + 5;
  }
  tooltip.style.left = textPos.pageX + 'px';
  tooltip.style.top = top + 'px';
  tooltip.style.visibility = 'visible';
  tooltipRect = tooltip.getBoundingClientRect();
}
function renderHoverCard() {
  if (hoverState === null) {
    return;
  }
  renderCard(tooltip, hoverState, renderHoverCard);
  placeHoverCard();
}
/**
 * Opens the hover card for an offset: the quick info names what is hovered,
 * and a squiggle without quick info still opens a card for its problem.
 * @param {number} tsPos - The offset under the mouse.
 * @returns {void} Nothing.
 */
function showHoverAt(tsPos) {
  const program = services.getProgram();
  const sourceFile = program.getSourceFile(exampleFile);
  if (sourceFile === undefined) {
    return;
  }
  const checker = program.getTypeChecker();
  let info = services.getQuickInfoAtPosition(exampleFile, tsPos);
  // The quick info also answers just past a name, over the space or bracket
  // that follows it, so only a name the pointer really covers opens a card.
  if (info !== undefined && !spanCovers(info.textSpan, tsPos)) {
    info = undefined;
  }
  const diagnostics = [
    ...services.getSyntacticDiagnostics(exampleFile),
    ...services.getSemanticDiagnostics(exampleFile),
  ];
  const model = hoverCard(ts, sourceFile, checker, info, tsPos, diagnostics);
  let span;
  if (info !== undefined) {
    span = info.textSpan;
  } else if (model.problems.length > 0) {
    const [problem] = model.problems;
    span = {start: problem.start, length: Math.max(problem.length, 1)};
  } else {
    return;
  }
  currentSpanStart = span.start;
  currentSpanEnd = span.start + span.length;
  const {row, column} = offsetToRowColumn(virtualFiles[exampleFile], span.start);
  hoverState = {model, checker, row, column, level: 0, opened: new Set(), pinned: false};
  renderHoverCard();
}
tooltip.addEventListener('mouseenter', () => {
  if (hideTimer) {
    clearTimeout(hideTimer);
  }
});
tooltip.addEventListener('mouseleave', () => {
  hideTimer = setTimeout(hideTooltip, 500);
});
editor.container.addEventListener('mousemove', function(e) {
  const screenPos = editor.renderer.pixelToScreenCoordinates(e.pageX, e.pageY);
  if (screenPos.row < 0 || screenPos.column < 0) {
    hideTooltip();
    return;
  }
  if (tooltip.style.display === 'block' && tooltipRect) {
    const mouseX = e.clientX;
    const mouseY = e.clientY;
    const deltaX = Math.max(tooltipRect.left - mouseX, 0, mouseX - tooltipRect.right);
    const deltaY = Math.max(tooltipRect.top - mouseY, 0, mouseY - tooltipRect.bottom);
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
    if (distance > 15) {
      hideTooltip();
    }
    return;
  }
  // The rounded screen column names the caret gap nearest the pointer, which
  // is already the next character on the right half of a glyph: the floored
  // column names the character the pointer actually covers.
  const {session, renderer} = editor;
  const screenColumn = Math.floor(screenPos.offsetX / renderer.characterWidth);
  let tsPos;
  if (screenPos.row < session.getScreenLength()) {
    const docPos = session.screenToDocumentPosition(screenPos.row, screenColumn);
    tsPos = offsetUnderPointer(virtualFiles[exampleFile], docPos.row, docPos.column);
  }
  if (tsPos === undefined) {
    // Empty space right of a line or below the code covers no token.
    cancelRest();
    return;
  }
  if (tsPos >= currentSpanStart && tsPos < currentSpanEnd) {
    return;
  }
  // Every move restarts the rest, so only a resting mouse opens a card.
  cancelRest();
  restTimer = setTimeout(() => {
    restTimer = undefined;
    showHoverAt(tsPos);
  }, hoverRestTime);
});
editor.container.addEventListener('mouseout', function(e) {
  // Only start hide timer if mouse is not moving to the tooltip or its children
  const relatedTarget = e.relatedTarget;
  if (relatedTarget !== tooltip && !tooltip.contains(relatedTarget) && !editor.container.contains(relatedTarget)) {
    cancelRest();
    hideTimer = setTimeout(hideTooltip, 500);
  }
});
editor.on('change', function() {
  virtualFiles[exampleFile] = editor.getValue();
  versions[exampleFile] = (parseInt(versions[exampleFile]) + 1).toString();
});
// Assuming ace is globally available and ace.Range is accessible
function updateDiagnostics() {
  // Clear previous markers to avoid overlap
  const session = editor.session;
  Object.keys(session.getMarkers()).forEach(markerId => {
    session.removeMarker(markerId);
  });
  // Get diagnostics from TypeScript language service
  const diagnostics = [
    ...services.getSemanticDiagnostics(exampleFile),
    ...services.getSyntacticDiagnostics(exampleFile),
  ];
  const {annotations, spans} = annotationInfo(ts, diagnostics, (offset) => session.getDocument().indexToPosition(offset, 0));
  spans.forEach(span => {
    // Create range for marker and hover check
    const range = new ace.Range(span.startRow, span.startColumn, span.endRow, span.endColumn);
    span.range = range;
    // Create marker for red squiggle
    session.addMarker(range, 'ace_error-squiggle', 'text');
  });
  // Set annotations for gutter indicators
  session.setAnnotations(annotations);
}
editor.on('change', updateDiagnostics);
updateDiagnostics();
editor.setOptions({
  enableBasicAutocompletion: true, // Enable ctrl+space autocompletion
  enableLiveAutocompletion: true,
});
function getCompletions(aceEditor, session, pos, prefix, callback) {
  try {
    const tsPos = rowColumnToOffset(virtualFiles[exampleFile], pos.row, pos.column);
    callback(null, completionsAtOffset(services, ts, exampleFile, tsPos));
  } catch (error) {
    console.error(error);
    callback(null, []);
  }
}
editor.completers = [{getCompletions}];
// Escape closes the hover card; pinned cards stay until closed.
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    hideTooltip();
  }
});
