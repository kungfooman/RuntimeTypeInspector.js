/**
 * One-line commit identity like `git log --oneline -1`: short hash plus
 * subject, so a screenshot names the exact build behind the rows. Stamps
 * come from `sync-version.js` and stay null on unstamped source, so a
 * missing commit falls back to the bare version instead of rendering
 * "null"; a missing subject renders the hash alone.
 * @param {{version: string, commit: (string|null), subject: (string|null)}} info - Build stamps from `RTI_INFO`.
 * @returns {string} Short hash plus subject, or the version fallback.
 * @example
 * commitLabel({version: '6.0.0', commit: 'db8de31dc1fb78e75b59af8f4515917c2d432b5a', subject: 'Merge main into fix (#332)'});
 * // 'db8de31 Merge main into fix (#332)'
 */
function commitLabel(info) {
  const hash = typeof info?.commit === 'string' ? info.commit.slice(0, 7) : '';
  if (hash === '') {
    return `v${info?.version ?? '?'}`;
  }
  if (typeof info?.subject === 'string' && info.subject !== '') {
    return `${hash} ${info.subject}`;
  }
  return hash;
}
export {commitLabel};
