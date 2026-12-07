import {digTrail} from './digTrail.js';
// We want: the documented example to hold, because the JSDoc promises it.
function testDocumentedExample() {
  const crumb = {label: 'A', type: undefined};
  const actual = digTrail({entries: [], index: -1}, {direction: 'push', entry: crumb});
  return actual.entries.length === 1 && actual.entries[0] === crumb && actual.index === 0;
}
// We want: stepping back and forward to move the visible crumb, because the
// breadcrumb trail is the dig history.
function testBackAndForwardMoveIndex() {
  const first = {label: 'A', type: undefined};
  const second = {label: 'B', type: undefined};
  const empty = {entries: [], index: -1};
  const pushed = digTrail(digTrail(empty, {direction: 'push', entry: first}), {direction: 'push', entry: second});
  const back = digTrail(pushed, {direction: 'back'});
  const forward = digTrail(back, {direction: 'forward'});
  return pushed.index === 1 && back.index === 0 && back.entries.length === 2 && forward.index === 1;
}
// We want: pushing after going back to drop the forward path, because a
// diverged dig must not keep the abandoned future around.
function testPushAfterBackTruncatesForward() {
  const first = {label: 'A', type: undefined};
  const second = {label: 'B', type: undefined};
  const third = {label: 'C', type: undefined};
  const empty = {entries: [], index: -1};
  const full = digTrail(digTrail(empty, {direction: 'push', entry: first}), {direction: 'push', entry: second});
  const rewound = digTrail(full, {direction: 'back'});
  const actual = digTrail(rewound, {direction: 'push', entry: third});
  return actual.entries.length === 2 && actual.entries[1] === third && actual.index === 1;
}
// We want: stepping past either end to clamp, because falling off the trail
// would show a crumb that does not exist.
function testStepsClampAtBothEnds() {
  const only = {label: 'A', type: undefined};
  const trail = digTrail({entries: [], index: -1}, {direction: 'push', entry: only});
  const beforeStart = digTrail(trail, {direction: 'back'});
  const pastEnd = digTrail(trail, {direction: 'forward'});
  return beforeStart.index === 0 && pastEnd.index === 0 && pastEnd.entries.length === 1;
}
// We want: a push without an entry to change nothing, because a missing
// crumb must never widen the trail with an empty visit.
function testPushWithoutEntryIsNoop() {
  const only = {label: 'A', type: undefined};
  const trail = digTrail({entries: [], index: -1}, {direction: 'push', entry: only});
  return digTrail(trail, {direction: 'push'}) === trail;
}
const tests = [
  testDocumentedExample,
  testBackAndForwardMoveIndex,
  testPushAfterBackTruncatesForward,
  testStepsClampAtBothEnds,
  testPushWithoutEntryIsNoop,
];
export {tests};
