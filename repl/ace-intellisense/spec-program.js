// Test only harness for the node specs: builds a real program, checker and
// language service over in memory sources using the workspace TypeScript, so
// specs exercise the lib against the same compiler API the browser uses.
import ts from 'typescript';
import {createLanguageServiceHost} from './lib/createLanguageServiceHost.js';
// Parsed workspace files (the default libs, dom included) keyed by path:
// their text never changes during a run, and parsing them again for every
// spec program was the bulk of the suite's time. Programs share source
// files the same way a language service document registry does.
const diskSourceFiles = new Map();
export function specProgram(source, fileName) {
  const name = fileName || 'example.ts';
  const host = ts.createCompilerHost({target: ts.ScriptTarget.ESNext, strict: true, allowJs: true, checkJs: true});
  const originalGetSourceFile = host.getSourceFile.bind(host);
  host.getSourceFile = (requested, languageVersion, ...rest) => {
    if (requested === name) {
      return ts.createSourceFile(requested, source, languageVersion, true);
    }
    if (!diskSourceFiles.has(requested)) {
      diskSourceFiles.set(requested, originalGetSourceFile(requested, languageVersion, ...rest));
    }
    return diskSourceFiles.get(requested);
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
