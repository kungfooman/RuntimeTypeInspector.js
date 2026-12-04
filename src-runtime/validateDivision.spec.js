import {options         } from './options.js';
import {validateDivision} from './validateDivision.js';
// No spec covered validateDivision yet: the matter.js solver shares
// (`1/contactCount`, `positionDampen/totalContacts`) overflow to Infinity
// on contact-free passes, and the division guard warned even with
// `checkInfinity: false` — while validateNumber stayed silent on the same
// values. The guard must honor the same opt-out. Warnings post through the
// message host (not a warn callback), so intercept `parent.postMessage`.
function runWithPostCapture(fn) {
  const posted = [];
  const prevParent = globalThis.parent;
  globalThis.parent = {
    postMessage: (msg) => {
      posted.push(msg);
    },
  };
  let ret;
  try {
    ret = fn();
  } finally {
    globalThis.parent = prevParent;
  }
  return {ret, posted};
}
function testInfinityHonorsOptOut() {
  // With `checkInfinity: false`, an overflowing division stays silent and
  // still returns the value, like validateNumber passing Infinity through.
  const prev = options.checkInfinity;
  options.checkInfinity = false;
  let ret;
  let posted;
  try {
    ({ret, posted} = runWithPostCapture(() => validateDivision(1, 0, 'loc')));
  } finally {
    options.checkInfinity = prev;
  }
  return ret === Infinity && posted.length === 0;
}
function testInfinityWarnsByDefault() {
  // Default (`true`) keeps warning: overflow is still suspicious unless
  // the user opted out.
  const prev = options.checkInfinity;
  options.checkInfinity = true;
  let ret;
  let posted;
  try {
    ({ret, posted} = runWithPostCapture(() => validateDivision(1, 0, 'loc')));
  } finally {
    options.checkInfinity = prev;
  }
  return ret === Infinity && posted.length === 1;
}
function testNaNAlwaysWarns() {
  // NaN is never silenced by the opt-out: it means a broken computation
  // (0/0), not a large one.
  const prev = options.checkInfinity;
  options.checkInfinity = false;
  let ret;
  let posted;
  try {
    ({ret, posted} = runWithPostCapture(() => validateDivision(0, 0, 'loc')));
  } finally {
    options.checkInfinity = prev;
  }
  return Number.isNaN(ret) && posted.length >= 1;
}
export const tests = [
  testInfinityHonorsOptOut,
  testInfinityWarnsByDefault,
  testNaNAlwaysWarns,
];
