// The suggestion TypeScript attaches to a JavaScript parameter that is any
// only because nothing declares it, while its uses tell more.
const inferableFromUsage = 7044;
/**
 * Asks TypeScript what a parameter's uses say about its type, the way the
 * "Infer parameter types from usage" quick fix does, and reads the type
 * out of the comment that fix would write.
 * @param {object} services - The language service that knows the file.
 * @param {string} fileName - The file holding the parameter.
 * @param {object} parameter - The parameter declaration node.
 * @returns {string|undefined} The inferred type text, or undefined when the uses tell nothing.
 * @example
 * // input: function add(a = 0, b) { return a + b; }
 * usageTypeOfParameter(services, 'input.js', bParameter);
 * // returns 'number'
 */
export function usageTypeOfParameter(services, fileName, parameter) {
  const start = parameter.name.getStart();
  const diagnostic = services.getSuggestionDiagnostics(fileName).find((candidate) => {
    return candidate.code === inferableFromUsage && candidate.start === start;
  });
  if (diagnostic === undefined) {
    return undefined;
  }
  const fixes = services.getCodeFixesAtPosition(
    fileName,
    diagnostic.start,
    diagnostic.start + diagnostic.length,
    [inferableFromUsage],
    {},
    {},
  );
  const name = parameter.name.getText();
  for (const fix of fixes) {
    for (const change of fix.changes) {
      for (const textChange of change.textChanges) {
        const {newText} = textChange;
        const paramMatch = /@param \{(.*)\} (\S+)/.exec(newText);
        if (paramMatch !== null && paramMatch[2] === name) {
          return paramMatch[1];
        }
        const typeMatch = /^\/\*\* @type \{(.*)\} \*\/ $/.exec(newText);
        if (typeMatch !== null) {
          return typeMatch[1];
        }
      }
    }
  }
  return undefined;
}
