import {commitLabel} from './commitLabel.js';
// Full stamps render like `git log --oneline`: short hash plus subject.
/**
 * Stamped builds name the exact commit behind the panel.
 * @returns {boolean} True when the label reads as short hash plus subject.
 */
function testCommitLabelRendersOneline() {
  const label = commitLabel({
    version: '6.0.0',
    commit: 'db8de31dc1fb78e75b59af8f4515917c2d432b5a',
    subject: 'Merge main into fix (#332)',
  });
  return label === 'db8de31 Merge main into fix (#332)';
}
// Null stamps (source never published) fall back to the version, never "null".
/**
 * Unstamped builds still label themselves instead of rendering null.
 * @returns {boolean} True when a null commit falls back to the version.
 */
function testCommitLabelFallsBackToVersion() {
  const label = commitLabel({
    version: '6.0.0',
    commit: null,
    subject: null,
  });
  return label === 'v6.0.0';
}
// A missing subject still names the build: hash alone beats nothing.
/**
 * A null subject renders the hash alone without a trailing space.
 * @returns {boolean} True when the hash stands alone.
 */
function testCommitLabelHashAloneWithoutSubject() {
  const missing = commitLabel({
    version: '6.0.0',
    commit: 'abc1234def',
    subject: null,
  });
  const empty = commitLabel({
    version: '6.0.0',
    commit: 'abc1234def',
    subject: '',
  });
  return missing === 'abc1234' && empty === 'abc1234';
}
const tests = [
  testCommitLabelRendersOneline,
  testCommitLabelFallsBackToVersion,
  testCommitLabelHashAloneWithoutSubject,
];
export {tests};
