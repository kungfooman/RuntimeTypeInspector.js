import {specService} from '../spec-program.js';
import {withFileText} from './withFileText.js';
// We want: the service to see the swapped text inside the callback, because
// that is the whole point of asking about a text the editor lacks.
function testServiceSeesSwappedText() {
  const {services, files, host} = specService('const before = 1;', 'code.ts');
  const seen = withFileText(files, host.versions, 'code.ts', 'const after = 2;', () => {
    return services.getProgram().getSourceFile('code.ts').text;
  });
  return seen === 'const after = 2;';
}
// We want: the editor text and its version back after the callback, so the
// next question reads the editor and not the swapped text.
function testRestoresTextAndVersion() {
  const {services, files, host} = specService('const before = 1;', 'code.ts');
  withFileText(files, host.versions, 'code.ts', 'const after = 2;', () => {
    return services.getProgram();
  });
  const {text} = services.getProgram().getSourceFile('code.ts');
  return (
    files['code.ts'] === 'const before = 1;' &&
    host.versions['code.ts'] === '0' &&
    text === 'const before = 1;'
  );
}
// We want: the restore to happen when the callback throws too, because a
// failed question must not leave the service reading a ghost text.
function testRestoresAfterThrow() {
  const {files, host} = specService('const before = 1;', 'code.ts');
  try {
    withFileText(files, host.versions, 'code.ts', 'const after = 2;', () => {
      throw new Error('boom');
    });
  } catch (error) {
    // The error is expected, only the restore is under test.
  }
  return files['code.ts'] === 'const before = 1;';
}
// We want: two swaps of equal length to give two different answers, because
// reusing a version would hand back the first swap's stale parse.
function testSwapsNeverShareVersions() {
  const {services, files, host} = specService('', 'code.ts');
  const read = () => {
    return services.getProgram().getSourceFile('code.ts').text;
  };
  const first = withFileText(files, host.versions, 'code.ts', 'let a = 1;', read);
  const second = withFileText(files, host.versions, 'code.ts', 'let b = 2;', read);
  return first === 'let a = 1;' && second === 'let b = 2;';
}
const tests = [
  testServiceSeesSwappedText,
  testRestoresTextAndVersion,
  testRestoresAfterThrow,
  testSwapsNeverShareVersions,
];
export {tests};
