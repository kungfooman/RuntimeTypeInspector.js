// Test only harness for the node specs: builds a real program, checker and
// language service over in memory sources using the workspace TypeScript, so
// specs exercise the lib against the same compiler API the browser uses.
import ts from 'typescript';
import {createLanguageServiceHost} from './lib/createLanguageServiceHost.js';
export function specProgram(source, fileName) {
  const name = fileName || 'example.ts';
  const host = ts.createCompilerHost({target: ts.ScriptTarget.ESNext, strict: true, allowJs: true, checkJs: true});
  const originalGetSourceFile = host.getSourceFile.bind(host);
  host.getSourceFile = (requested, languageVersion, ...rest) => {
    if (requested === name) {
      return ts.createSourceFile(requested, source, languageVersion, true);
    }
    return originalGetSourceFile(requested, languageVersion, ...rest);
  };
  host.fileExists = requested => requested === name || ts.sys.fileExists(requested);
  host.readFile = requested => requested === name ? source : ts.sys.readFile(requested);
  const program = ts.createProgram([name], {target: ts.ScriptTarget.ESNext, strict: true, allowJs: true, checkJs: true}, host);
  const sourceFile = program.getSourceFile(name);
  return {ts, program, checker: program.getTypeChecker(), sourceFile};
}
export function specService(source, fileName) {
  const name = fileName || 'example.ts';
  const files = {[name]: source, 'lib.d.ts': ''};
  const host = createLanguageServiceHost(ts, files, {[name]: '0'}, {target: ts.ScriptTarget.ESNext, allowJs: true, checkJs: true}, 'lib.d.ts');
  const services = ts.createLanguageService(host);
  const program = services.getProgram();
  const sourceFile = program.getSourceFile(name);
  const checker = program.getTypeChecker();
  return {ts, services, files, host, program, checker, sourceFile};
}
