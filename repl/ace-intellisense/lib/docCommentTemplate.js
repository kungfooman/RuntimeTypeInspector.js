import {functionAfterOffset} from './functionAfterOffset.js';
import {usageTypeOfParameter} from './usageTypeOfParameter.js';
import {withFileText} from './withFileText.js';
/**
 * Writes the doc comment for the function at the offset: TypeScript's own
 * template, with every parameter typed by what the checker knows (a
 * default value, an annotation) or else by what its uses tell, defaulted
 * parameters in brackets, and a returns line typed after the parameter
 * types are in place, so `a + b` returns number once `b` is a number.
 * @param {object} ts - The TypeScript compiler API.
 * @param {object} services - The language service that knows the file.
 * @param {Object<string, string>} files - The live file texts by name.
 * @param {Object<string, string>} versions - The live file versions by name.
 * @param {string} fileName - The file to document in.
 * @param {number} offset - The start of the code the comment goes above.
 * @returns {{newText: string, caretOffset: number}|undefined} The comment and where the caret goes in it, or undefined when no function starts there.
 * @example
 * // input: function add(a = 0, b) { return a + b; }
 * docCommentTemplate(ts, services, files, versions, 'input.js', 0).newText;
 * // returns '/**\n * \n * @param {number} [a] - The a.\n' +
 * //   ' * @param {number} b - The b.\n * @returns {number} The result.\n *' + '/\n'
 */
export function docCommentTemplate(ts, services, files, versions, fileName, offset) {
  const template = services.getDocCommentTemplateAtPosition(fileName, offset, {}, {});
  if (template === undefined) {
    return undefined;
  }
  const program = services.getProgram();
  const sourceFile = program.getSourceFile(fileName);
  const fn = functionAfterOffset(ts, sourceFile, offset);
  if (fn === undefined) {
    return undefined;
  }
  const checker = program.getTypeChecker();
  const lines = template.newText.split('\n');
  let parameterIndex = 0;
  const typedLines = lines.map((line) => {
    const match = /^(\s*\* @param )\{any\} (\S+)$/.exec(line);
    if (match === null) {
      return line;
    }
    const parameter = fn.parameters[parameterIndex];
    parameterIndex++;
    const type = checker.getTypeAtLocation(parameter);
    let typeText = checker.typeToString(type);
    if ((type.flags & ts.TypeFlags.Any) !== 0) {
      typeText = usageTypeOfParameter(services, fileName, parameter) ?? 'any';
    }
    let name = match[2];
    if (parameter.initializer !== undefined || parameter.questionToken !== undefined) {
      name = '[' + name + ']';
    }
    return match[1] + '{' + typeText + '} ' + name + ' - The ' + match[2] + '.';
  });
  const typedText = typedLines.join('\n');
  const returnsText = withFileText(
    files,
    versions,
    fileName,
    files[fileName].slice(0, offset) + typedText + files[fileName].slice(offset),
    () => {
      const typedProgram = services.getProgram();
      const typedSource = typedProgram.getSourceFile(fileName);
      // The search skips trivia, so it steps over the inserted comment.
      const typedFn = functionAfterOffset(ts, typedSource, offset);
      if (typedFn === undefined || ts.isConstructorDeclaration(typedFn)) {
        return undefined;
      }
      const typedChecker = typedProgram.getTypeChecker();
      const signature = typedChecker.getSignatureFromDeclaration(typedFn);
      const returnType = typedChecker.getReturnTypeOfSignature(signature);
      if ((returnType.flags & ts.TypeFlags.Void) !== 0) {
        return undefined;
      }
      return typedChecker.typeToString(returnType);
    },
  );
  if (returnsText !== undefined) {
    const closeIndex = typedLines.findIndex((line) => {
      return line.trim() === '*/';
    });
    const starPrefix = typedLines[closeIndex].replace('*/', '* ');
    typedLines.splice(closeIndex, 0, starPrefix + '@returns {' + returnsText + '} The result.');
  }
  return {newText: typedLines.join('\n'), caretOffset: template.caretOffset};
}
