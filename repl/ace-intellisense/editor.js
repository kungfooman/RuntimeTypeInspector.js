window.module = {exports: {}};
// Zero build steps: the compiler and its libs load straight from the
// workspace node_modules, same origin, so the browser never asks for
// local-network access. Custom fork without touching code:
//   editor.html?ts=http://127.0.0.1:8000/built/local/typescript.js&code=code-01.js
// Libs always load from the directory the compiler came from.
import {
  annotationInfo,
  clampTooltipPosition,
  completionsAtOffset,
  createLanguageServiceHost,
  editorLanguage,
  expandedTypeString,
  fetchRealLibFiles,
  filePickerEntries,
  hoverDisplayHtml,
  hoverTypeAtPosition,
  offsetToRowColumn,
  resolveCodePath,
  rowColumnToOffset,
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
  'code-01.js',
  'code-02.ts',
  'code-03.ts',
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
const tooltip = document.getElementById('tooltip');
tooltip.style.maxHeight = '200px'; // Set max height for scrollbar
tooltip.style.overflowY = 'auto'; // Enable vertical scrollbar
let hideTimer;
let currentSpanStart = -1;
let currentSpanEnd = -1;
let tooltipRect = null;
let currentType = null; // Store current type for display
let currentChecker = null; // Store checker for the NoTruncation re-render
let currentInfo = null; // Store quick info for the NoTruncation re-render
let flags = 0; // Default to no flags (truncation allowed)
function hideTooltip() {
  tooltip.style.display = 'none';
  currentSpanStart = -1;
  currentSpanEnd = -1;
  tooltipRect = null;
  currentType = null;
  currentChecker = null;
  currentInfo = null;
  flags = 0; // Reset flags
}
// Renders the hover body from the stock string plus both expansions, used by
// the initial hover and by the NoTruncation toggle so they cannot drift apart.
function renderHoverBody(info, type, checker) {
  const fullString = ts.displayPartsToString(info.displayParts);
  const expanded = expandedTypeString(ts, type, checker, false, flags);
  const expandedAliased = expandedTypeString(ts, type, checker, true, flags);
  debug && console.log('Expanded A:', expanded);
  debug && console.log('Expanded B:', expandedAliased);
  let display = hoverDisplayHtml(fullString, expanded, expandedAliased);
  if (type) {
    const buttonColor = flags === ts.TypeFormatFlags.NoTruncation ? 'background-color: green; color: white;' : '';
    display += `<br><button id="noTruncated" style="margin-top: 5px; ${buttonColor}">NoTruncated</button>`;
  }
  return display;
}
function attachTruncationToggle() {
  const noTruncatedButton = document.getElementById('noTruncated');
  if (noTruncatedButton && currentType && currentChecker && currentInfo) {
    noTruncatedButton.onclick = () => {
      flags = flags === ts.TypeFormatFlags.NoTruncation ? 0 : ts.TypeFormatFlags.NoTruncation; // Toggle flags
      tooltip.innerHTML = renderHoverBody(currentInfo, currentType, currentChecker);
      attachTruncationToggle(); // Re-attach after regenerating HTML
    };
  }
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
  const tsPos = rowColumnToOffset(virtualFiles[exampleFile], screenPos.row, screenPos.column);
  const info = services.getQuickInfoAtPosition(exampleFile, tsPos);
  debug && console.log('QuickInfo:', info);
  if (info && info.displayParts && info.textSpan && !tooltipRect) {
    if (tsPos < currentSpanStart || tsPos >= currentSpanEnd) {
      currentSpanStart = info.textSpan.start;
      currentSpanEnd = currentSpanStart + info.textSpan.length;
      const program = services.getProgram();
      const sourceFile = program.getSourceFile(exampleFile);
      const typeChecker = program.getTypeChecker();
      debug && console.log('SourceFile exists:', !!sourceFile);
      if (sourceFile) {
        const type = hoverTypeAtPosition(ts, sourceFile, typeChecker, tsPos, info.displayParts);
        if (type) {
          currentType = type; // Store type for display
          currentChecker = typeChecker;
          currentInfo = info;
          tooltip.innerHTML = renderHoverBody(info, type, typeChecker);
        } else {
          debug && console.log('No type retrieved');
          currentType = null;
          currentChecker = null;
          currentInfo = null;
          tooltip.innerHTML = ts.displayPartsToString(info.displayParts).replace(/\n/g, '<br>');
        }
      } else {
        debug && console.log('No sourceFile');
        currentType = null;
        currentChecker = null;
        currentInfo = null;
        tooltip.innerHTML = ts.displayPartsToString(info.displayParts).replace(/\n/g, '<br>');
      }
      attachTruncationToggle();
      // Anchor above the token so the tooltip never covers the cursor,
      // falling back below when the token sits at the top edge.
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
  } else if (tooltip.style.display === 'block' && tooltipRect) {
    const mouseX = e.clientX;
    const mouseY = e.clientY;
    const deltaX = Math.max(tooltipRect.left - mouseX, 0, mouseX - tooltipRect.right);
    const deltaY = Math.max(tooltipRect.top - mouseY, 0, mouseY - tooltipRect.bottom);
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
    if (distance > 15) {
      hideTooltip();
    }
  }
});
editor.container.addEventListener('mouseout', function(e) {
  // Only start hide timer if mouse is not moving to the tooltip or its children
  const relatedTarget = e.relatedTarget;
  if (relatedTarget !== tooltip && !tooltip.contains(relatedTarget) && !editor.container.contains(relatedTarget)) {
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
  // Create or reuse tooltip div for hover
  let aceTooltip = document.getElementById('ace-tooltip');
  if (!aceTooltip) {
    aceTooltip = document.createElement('div');
    aceTooltip.id = 'ace-tooltip';
    aceTooltip.style.position = 'absolute';
    aceTooltip.style.background = '#fff';
    aceTooltip.style.border = '1px solid #ccc';
    aceTooltip.style.padding = '5px';
    aceTooltip.style.zIndex = '1000';
    aceTooltip.style.display = 'none';
    aceTooltip.style.maxWidth = '300px'; // Limit width
    aceTooltip.style.maxHeight = '300px'; // Set max height for scrollbar
    aceTooltip.style.overflowY = 'auto'; // Enable vertical scrollbar
    aceTooltip.style.wordWrap = 'break-word';
    document.body.append(aceTooltip);
  }
  let aceHideTimer;
  aceTooltip.addEventListener('mouseenter', () => {
    if (aceHideTimer) {
      clearTimeout(aceHideTimer);
    }
  });
  aceTooltip.addEventListener('mouseleave', () => {
    aceHideTimer = setTimeout(() => {
      aceTooltip.style.display = 'none';
    }, 500);
  });
  // Remove existing event listeners to prevent duplicates
  const container = editor.container;
  container.removeEventListener('mousemove', handleMouseMove);
  container.removeEventListener('mouseout', handleMouseOut);
  // Add hover event listener
  function handleMouseMove(e) {
    const position = editor.renderer.screenToTextCoordinates(e.clientX, e.clientY);
    let foundText = null;
    // Check if position is within any diagnostic range
    for (const span of spans) {
      if (span.range.contains(position.row, position.column)) {
        foundText = span.text;
        break; // Show the first matching diagnostic
      }
    }
    if (foundText) {
      aceTooltip.textContent = foundText;
      // Position with distance check to avoid going off screen
      aceTooltip.style.display = 'block'; // Temporarily display to measure
      const tipWidth = aceTooltip.offsetWidth;
      const tipHeight = aceTooltip.offsetHeight;
      const placed = clampTooltipPosition(e.clientX, e.clientY, tipWidth, tipHeight, window.innerWidth, window.innerHeight, 5);
      aceTooltip.style.left = placed.left + 'px';
      aceTooltip.style.top = placed.top + 'px';
      if (aceHideTimer) {
        clearTimeout(aceHideTimer);
      }
    } else if (aceTooltip.style.display === 'block' && (!e.relatedTarget || !aceTooltip.contains(e.relatedTarget))) {
      aceHideTimer = setTimeout(() => {
        aceTooltip.style.display = 'none';
      }, 500);
    }
  }
  function handleMouseOut(e) {
    const relatedTarget = e.relatedTarget;
    if (relatedTarget !== aceTooltip && !aceTooltip.contains(relatedTarget) && !container.contains(relatedTarget)) {
      aceHideTimer = setTimeout(() => {
        aceTooltip.style.display = 'none';
      }, 500);
    }
  }
  container.addEventListener('mousemove', handleMouseMove);
  container.addEventListener('mouseout', handleMouseOut);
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
// Add Escape key listener to close tooltips
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    hideTooltip();
    const aceTooltip = document.getElementById('ace-tooltip');
    if (aceTooltip) {
      aceTooltip.style.display = 'none';
    }
  }
});
