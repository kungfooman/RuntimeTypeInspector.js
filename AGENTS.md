# AGENTS.md

## Commits

Never work on main: every fix, feature, or experiment starts on its own
branch (`fix-<issue>-<slug>`, following the existing branch names), created
and checked out before the first change. Main stays exactly at the remote;
it moves only to fast-forward a reviewed merge. If local-only commits already
sit on main, relocate them first: point a new branch at the tip, reset main
to the remote, and check the branch back out. Never push main ahead just to
park work.
Never commit, amend, push, or open pull requests unless the user explicitly
asks for it ("commit", "push", "open a PR", and the like). Do the work,
leave it staged or unstaged in the working tree, and report what changed.
Never amend a commit that has already been pushed: a pushed commit is shared
history, so follow up with a new commit instead. Never push to a remote
without an explicit push request; committing is not pushing.
Never squash, rebase, reorder or otherwise rewrite commits that have already been pushed, and never force-push: all of these replace shared history, exactly like an amend. Check what is pushed with `git ls-remote --heads origin <branch>` instead of assuming it, because the user may have pushed in the meantime.
GitHub's "Squash and merge" button is fine: it adds one new commit to main and leaves the commits of the branch untouched. The user decides how a pull request gets merged.
When a commit is requested, inspect `git status` and `git diff` first, stage
only the intended files, and write the message in the established repo style.

## PR files

When you believe the issue is 100 percent completed, write `tmp/pr-<id>.md`
(where `<id>` is the issue number or branch slug). Put `Fixes #<id>`
on its own line right under the title.
Format: primer, then what is new, then the description of everything fixed, with file references. The primer is for the future reader who lands on the PR without the session context; the what-is-new section tells that reader what the user gets; the description is the changelog. `tmp/` is git-ignored, so the file never leaks into commits.
- Open with the pedagogical pre-text under a `## Primer` heading: teach the construct, why it exists, and what broke. Round the primer off with a worked demonstration in three inline parts: the minimal input source pasted verbatim, the exact command that generates the emission, and the emission copied verbatim from the working tree. Then state runtime behavior call by call (what passes, what warns, which metadata survives and why). Never reference the input by path: `tmp/` scratch files are invisible to the reviewer, so a path without the code is unverifiable. The reader must be able to paste the input into a file, run the stated command, and reproduce the emission. Copy both code blocks from the working tree, not from memory. The demo is the pedagogical pre-text made concrete: a future reader who never runs the branch should still see exactly what the transpiler does.
- Follow the primer with a `## What is new` overview, before any mechanism: one list item per user-visible change, in words the user would recognize. Name the control, the setting, the downloaded file, the behavior the user touches ("a `Log entries` number input in the settings menu caps the downloaded file at N entries, newest wins"), never the mechanism behind it. No file internals, no before/after shapes, no proof or counts here; that evidence lives in the description. A reader who stops after this section knows exactly what changed for them. A sentence that only earns its keep with the file names in place belongs in the description, not here.
- Then the `## Description` of everything fixed, with file references. The description earns its keep with mechanism, not adjectives: every claim names the file, the shape before and after, and the proof (which fixture
  broke, which mutation fails, which counts agree). A sentence that stays
  true when the file names are blanked out is a boring changelog entry:
  delete it and write what actually happened instead. Never restate CI:
  gate status, lint status and test counts re-verify on every push and rot
  the moment the next commit lands; the PR file records what CI cannot see
  (why the shape changed, which hole was tolerated and on what analysis).
- Record latent holes the work exposed as their own section: gaps the old
  code silently tolerated (a pass-through ladder, an erasing guard, a
  tolerated write) that the new structure surfaced. Each hole states the
  mechanism that hid it, the mechanism that exposed it, and the verdict
  (fixed here, tolerated deliberately with the parity analysis, or deferred
  with the reason). A hole section is a decision record: without it, the
  next reader re-litigates what this session already settled.
- Record dead code the work killed with the proof of death: the exact
  condition that can no longer hold (key counts, tag shapes, branch
  reachability) and the output-by-output check that the surviving path
  already handles every live shape. "Unreachable" is a claim, not an
  observation: show the shape that proves it.
- If it reads as a list, write it as a list: a paragraph that is really
  N rules joined by periods is N list items. The reader scans headings
  and bullets, not sentences; a buried third rule is a rule nobody
  follows. Number the items so a later comment can cite them by number.
- Omit sections with nothing to say: no "rules added" section when no rule
  changed, no placeholder, no `(none)`. An empty section is noise that
  trains the reader to skip sections.
- Cover the net change only, never the intra-branch churn: helpers created and deleted mid-branch, reverted experiments, renamed-then-merged files, bite-test counts from intermediate states, stash mishaps, and verification steps are session scaffolding, not changelog. The reader needs the final point of view (what the branch holds versus its base), with each entry naming the surviving files and the proof. A file that never appears in a commit boundary does not appear in the doc. Never narrate the session (no "round one", "round two", "hostile testing found", "re-attacking the seams"): the doc states what the branch does, not the order the author learned it in.
- Reference only what the reviewer can see: `tmp/` scratch files, demo inputs, and local probe paths never appear in the doc, because the reviewer has no access to them. The worked demonstration carries a verbatim emission inline so the reader never needs the file; every other claim stands on committed fixtures, specs, and surviving source files alone.

## Upstream PRs

When an RTI finding becomes a fix in someone else's repo, the PR text leads the reviewer to deduce the fix themselves instead of asking for trust. Draft it in `tmp/<repo>-pr.md` (git-ignored, like the PR files above). Precedent: a two-line JSDoc fix that named the wrong pipeline class, merged within minutes.
- Pin every link to a rev: `https://github.com/<org>/<repo>/blob/<rev>/<path>#L<line>` with `<rev>` from `git rev-parse`. A branch link rots on the next push; a pinned rev stays click-verifiable.
- Name both sides up front: link each confused class to its definition and state the distinguishing fields in one breath, so the reviewer holds the shapes before the argument starts.
- Follow the value as a numbered chain: construction site (`new X(...)`), assignment into the field, then each consumer that touches the value. Number the steps so a reviewer can cite one step in a comment.
- Lead with the strongest evidence: a constructor call plus the assignment on adjacent lines proves the type at creation with no inference needed. Put that step first, not last.
- Close the grep: name every same-name site the fix does not touch and say why it is correct as is. A reviewer who greps the old name and finds an untouched annotation will otherwise file the PR as incomplete.
- Every claim earns its keep only with the links in place: a sentence that stays true when the file names are blanked out is a boring changelog entry. Delete it and write what actually happened instead.
- State the double proof: RTI reported it, `tsc --strict` agrees on a minimal mirror fixture with the same shapes. One checker is a report; two independent checkers are a verdict.

## Scratch files

Always use the repo-local `./tmp/` directory for scratch, repro and
throwaway files — never the system `/tmp` (it triggers permission flow
blockers). `./tmp/` is git-ignored, so nothing there can leak into commits.
Create it on demand (`mkdir -p tmp`); do not store anything permanent there.

Never delete helper scripts in `./tmp/` (e.g. `tmp/collapse-objects.mjs`): a script that performed a mechanical change is the record of how the change was made and the tool for re-running it, so it stays in place after it has run.

## Checking JSDoc types like `tsc`

`node run-jsdoc.js [--emit] <file.mjs>` transpiles `<file>` with the RTI
transpiler (same pipeline as `test.js`), executes it against the
working-tree runtime and prints every reported type error to stdout, like
`tsc --noEmit` (nothing is written; redirect output yourself). With `--emit`,
the transpiled source is additionally kept next to the input as
`<basename>.rti.mjs`. Exits 1 when errors were reported.

`tsc` comparison is possible on the same file: any pure-JSDoc demo
(no RTI imports) can be checked both ways, e.g.

```sh
npx tsc --noEmit --allowJs --checkJs --strict test/typechecking/noinfer-templates-input.mjs
node run-jsdoc.js test/typechecking/noinfer-templates-input.mjs
```

For playground counter-checks, enable `checkJs` plus `Strict` *and*
`strictNullChecks` explicitly (the Strict toggle alone has been observed
not to imply it). The tower fixtures reproduce either way — verified with
`--strict`, without it, and with `--strict --strictNullChecks false`.

## Runnables / demos

- `test/typechecking/noinfer-templates-input.mjs` (+ `-output.mjs`) —
  joint template inference + `NoInfer` fixtures with `// ok` / `// warns:`
  runtime contracts (`K` pins from the bare occurrence, nested occurrences
  contribute candidates unless wrapped in `NoInfer<K>`).

## Making repro tests permanent

When the user hands you tests (repro files, `./tmp` snippets, demo cases), make them permanent instead of leaving them in `./tmp` — plus your own creative variants:

- Fixture: `test/typechecking/<name>-input.mjs` (+ `-output.mjs`,
  generated with the same pipeline as `test.js`) with `// ok` / `// warns:`
  runtime contracts; regenerate `test/typechecking.json` via `gen_tests.js`.
  E.g. `class-templates-input.mjs` for issue #265. Keep fixture base
  classes realistic (non-empty, like the engine's): tsc reads an empty
  `class C {}` structurally, so every member would extend it and
  TypeScript-playground counter-checks would diverge from RTI's nominal
  class checks.
- Spec: `src-transpiler/<name>.spec.js` (or `src-runtime/`) in repo style
  (sync tests returning boolean, `export const tests`), wired into `test_runtime.js`.
  Both assertion styles are fine: bare `return actual === expected` for short
  reads, or `console.warn` diagnostics plus `return false` when the mismatch
  needs both sides inline (the warn carries the meta-info: actual, expected,
  and the label that locates the case). Pick per test, not per file.
  Cover the transpiler output AND creative variants of your own: edge cases
  the repro didn't show (export wrappers, template shadowing, bare
  templates, widening vs warns at runtime).
- Expectation file: `test/typechecking/<name>-errors.json`
  (`{"throws": [{loc, name[, value]}, ...]}` in call order) pins exactly
  which calls must throw; the optional `value` is the offending argument
  (canonical JSON), so repeated calls to one function stay distinguishable
  by what they threw, not just by order. `test/jsdoc-expect/run.mjs`
  (`npm run test:jsdoc-expect`, part of `npm test`) compares it against
  `run-jsdoc.js` output, failing on any missing or extra error. Fixture inputs stay clean JS with no markers.
  Call lines may additionally carry `// Expected: ...` notes for humans
  (e.g. for TypeScript-playground counter-checks); they are documentation
  only and ignored by the runner. Newer fixtures mark throwing calls with
  `// @ts-expect-error` instead, which doubles as a tsc-strict
  self-check — but a `//` line starting with it is live to tsc, so prose
  must never start a line with that token. Cases that flip with
  `strictNullChecks` live apart in
  `playcanvas-tower-strictnull-input.mjs` with per-setting expectations
  in comments.
- Prove the tests bite: stash the fix and show they fail, pop and show green. Guard the stash first: a push with no changes stashes nothing, so confirm the new entry exists (and pop it by name) instead of blind-popping whatever entry happens to be on top.
- Every unit test gets a comment stating its expectation up front; then
  verify it (mutation: break the code, watch it fail) and fix whatever is
  wrong — test or code — until the expectation holds for the right reason.
- Every unit test carries a plain-English comment saying what it wants to
  test and why the outcome should be the way it is, so the intent is
  readable without reverse-engineering the assertion.
- Full gate before finishing: `npm test` + `npm run lint`.

## Break your own code

The reported repro is the starting line, never the finish: every fix or feature must survive actively hostile testing before it lands. Invent nasty, complicated scenarios around the changed code (deep nesting, unions of edge cases, nullable and optional positions, template interplay and shadowing, recursive types, cross-file imports, every spelling of the construct you touched) and run each one through both RTI (`node run-jsdoc.js`) and `tsc --strict` on the same file. Close every divergence: either fix RTI until it groks the construct, or document it as deliberate in the fixture header (sparse-array precedent) with the tsc verdict noted. Promote every divergence you close into the permanent pipeline above (fixture + spec + errors file), so the suite keeps what you learned. Goal: perfect typing agreement — the only acceptable surprises are the ones tsc also reports.

## Test style

Keep functions short enough to document in one JSDoc block: when a branch
needs its own explanation plus its own edge cases, it is a helper in its own
module (one function per file), with its own `@example` and its own spec.
Always brace control bodies, even single-line ones: a bare `if (cond) return x;` hides the branch from the eye and from diffs, so a second statement lands on the wrong line. Enforced by ESLint (see `## Code style`); the only exempt positions are `else` and `else if` heads, never bare bodies:
```js
if (value[i] === undefined && tupleOptional(element)) {
  return true;
}
```
never `if (value[i] === undefined && tupleOptional(element)) return true;` on one line.
Emitted code always rides the existing indentation flow: every injected statement starts on its own line at `this.spaces` after `numSpaces++`, closes dedent back through `numSpaces--`, and multi-line fragments join with `'\n' + this.spaces`, never with inline `' {'` or `'}'` glue. A single-line emission hides the nesting from the eye and from diffs, so a second statement lands on the wrong depth: split the wrapper into open, store, entry, and close parts and let the emitter place each on its own indented line.
Inline ternaries and `?.`/`??` chains do not scale past one level: a nested
ternary or a line that needs 100+ characters to say what it does is a branch
the reader cannot see, so it becomes two named branches instead. The rule of
thumb is one decision per line: if a line picks between three shapes or
merges three flag sources, split it until each line does one thing a comment
can name. `npm run lint` enforces this via `max-len`; review enforces the rest.

Work with local scripts, never by shuttling file contents through the model: when a job is mechanical (rename every occurrence, reformat JSON, count matches, list files), compute the change with `node`/`python3` in `bash` and read back only the summary (counts, leftover matches, diff stat) — never the full files. Reading a file just to echo it back with a trivial transformation (parse JSON and rewrite indented, rename a token, sort keys) is token burning: the transformation belongs in a script, the model only writes the script and verifies its output. Reach for `read` only when a decision needs human eyes (an exact `oldString` for `edit`, an error message, a shape to name).

Written JSON is always `JSON.stringify(value, null, 2)` plus a trailing newline: two-space indent, no compact one-liners, no missing final newline. New expectation files come out of the generator this way; when one slips through compact, reformat it with a one-line `node` rewrite (`JSON.parse` then `JSON.stringify(..., null, 2)`), not by retyping it. Lock files and vendored JSON are npm-owned: never reformat them.

Test helpers carry meaningful names, never numbered placeholders: a parity fixture case is named after what it checks (`checkUppercase`, `addFrozenAnchor`), a unit test after the behavior it pins (`testUtilityNameCollisionBailsOut`). Numbers in names are ordering without meaning: they force the next reader to open every definition to learn what runs, they collide silently on reorder, and they make failure lines useless (`FAIL case07` tells nobody what broke). The parity harness keys counts by function name, so a rename there must move the definition, every call line, and the runner's name pattern together — verify with the runner itself (`65/65`), not by eyeballing.

Never assert exact human-readable prose (diagnosis sentences, detail
messages, log hints, one-line descriptions). Prose is presentation: pinning
it turns every reword into a failing suite without any behavioral
regression. Assert machine-readable structure instead: finding
kind/path/expected/actual/children, node kinds/marks/paths, DOM
classes and presence — not sentences.

If the semantic you need is only visible in prose, add a structured field
first and test the field (e.g. a union finding carries `container:
'Set<string | number>'`; the sentence is then free to change). Locating a
row by its text to check *which* row highlights is fine — that tests
behavior, not wording.

Wrap multi-condition boolean returns in parens with one condition per line, so diffs stay per condition and long chains stay scannable:

```js
return (
  someLongCheck() === true &&
  someOtherCheck() === true
);
```

Untangle nested calls into named steps: when an assertion (or any line) nests a call inside a call (`f(g(x).prop)`), binds an intermediate and names it, so each line does one thing and failures point at the step that broke:

```js
const parsed = expandType('{a?: K}');
const input = parsed.properties.a;
const unwrapped = atomUnwrap(input);
return JSON.stringify(unwrapped) ===
  JSON.stringify({type: 'K', optional: true});
```

never `atomUnwrap(expandType('{a?: K}').properties.a)` inline. The names double as documentation: `parsed` is the producer output, `input` is the helper argument, and a debugger can stop between them.

Write JavaScript sources in specs as readable code in template literals, never as `\n`-joined fragments or `+`-concatenated lines. A snippet is production code the reader must review, so format it like production code: real newlines, indentation following the surrounding spec, and JSDoc continuation stars aligned under the opening `/**`. The indentation becomes part of the source, which every feeder (`runChecks`, `shapeFor`, plain `parse`) accepts without complaint. Bind the snippet to its own `const src` before passing it on, so the construction and the call are separate steps a debugger can stop between. Only escape when the snippet itself needs a backtick or `${`. Short one-liners (`'class A { x; }'`) stay single-quoted; anything spanning lines gets the template treatment:

```js
// Inline Object.assign literals contribute their keys.
function testObjectAssignInline() {
  const src = `class A {
    constructor() {
      Object.assign(this, {w: 1});
    }
  }`;
  const {out} = shapeFor(src);
  return out.includes('"w": "number"');
}
```

Import each shared typedef once per file with `@import` at the top and use the bare name everywhere else, so `@type` casts stay short and diffs stay local:

```js
/** @import {ExpandedType, ExpandAnnotatedAtomNode} from './expandedType.js' */
/** @type {ExpandAnnotatedAtomNode} */ ({type: 'atom', atomType, optional})
```

never `@type {import('./expandedType.js').ExpandAnnotatedAtomNode}` inline. The `@import` line must never directly precede a function (an ESM `import` goes between): with no blank lines allowed, `eslint-plugin-jsdoc` reads the `@import` block as that function's JSDoc and demands a `@returns` tag that prose-comment test functions must not carry.

See `JSDOC.md` for the full set of JSDoc typing tricks. The default
pattern is `node is T` predicates: when a check must narrow a typedef
union for later use, write a predicate instead of a cast or a bare
boolean helper. Which casts are redundant (declared `@returns` checks
literals for free), which are load-bearing (declaration casts on
built-up objects, one documented in-predicate read), how to turn a
silencing cast into a real fix (delete it, read the `TS2322`, guard the
hole or default the miss to `any`), and the empirical
`ts.NodeArray.map` leniency with its repro.

## Comment style

Do not add issue-number references (e.g. `(issue #123)`) to code comments,
JSDoc blocks, or specs. Describe the why in plain words instead; the commit
message / PR is the place for issue links. Pre-existing references stay
untouched — just don't introduce new ones.

Write comments, commit messages and prose in plain proper English with plain
ASCII punctuation only: no unicode decorations (em dashes, curly quotes,
arrows), and do not sprinkle hyphens and dashes everywhere; use normal
sentences with regular word spacing instead.

## Templates

Every `@template` tag carries a description after the name, separated by ` - ` like `@param` descriptions (`@template {string} EventName - The name of the subscribed event, one key of the event map`). Documented type parameters are JSDoc's super power: TypeScript cannot attach prose to a type parameter at all, so this is where the most readable type code possible lives. A template without a description is an incomplete declaration, no matter how obvious the name feels today. No lint rule checks this in the pinned plugin version, so the eye enforces it on every block you write or touch; leave untouched machinery alone instead of renaming across it.
- Name every template like a variable, never like an alphabet slot: `EventName`, `EventMap`, `EventTarget`, never `K`, `E`, `T`. Single letters collide and the reader cannot tell which is which (see `## Code style`, never abbreviate identifiers). Demos, fixtures, public typedefs and PR primer inputs always use full names, because they are what the user reads first.
- Break long bodies across lines instead of compressing them into one unreadable line: the type expression may span lines, but the first token stays on the `@typedef {` line, because `tsc` rejects a break immediately after a bare opening brace. Object bodies open with `{{` and break after the second brace instead, function bodies with `{(` and break after the paren, which both checkers accept, and indent every deeper level by two spaces like code.
- Always extend objects across lines: an object literal never sits on one line, every member gets its own line, and the closing brace stands on its own line at the parent indent. No `;` or `,` separators: the newline is the separator, and separators only earn their keep on single-line shapes, which do not exist. Inline objects hide members the same way inline bodies hide branches, so a reader scans shapes vertically instead of counting commas. Index signatures and single-member bags split the same way: three lines minimum, no exception for being small.

## Threat model

Runtime Type Inspector operates against trusted application code and is intended to catch accidental runtime type violations, not defend against deliberate attempts to deceive the inspector. Accidental cross-realm incompatibility (rejecting legitimate foreign values) and accidental misclassification (accepting values that do not satisfy the intended type contract) are both in scope. Deliberate spoofing through mechanisms such as Symbol.toStringTag or fabricated constructor names is explicitly out of scope. Cross-realm brand and constructor checks are pragmatic compatibility heuristics, not security boundaries.

## Fail closed

Safety relevant flags (option switches, validation verdicts, capability checks) must fail closed: a missing, undefined or garbage value disables the behavior, never enables it. Read a flag with plain truthiness (`if (options.checkStats)`) when it flows straight into a branch, or compare `=== true` with a short comment when the verdict is stored in a local first. Never write `options.<flag> !== false`: that reads every non-`false` value, including `undefined` from a typo or a deleted key, as on, so a broken flag silently widens validation instead of narrowing it.

## Code style

- Document every exported function with JSDoc including `@param` and `@returns` tags. Enforced by ESLint (`jsdoc/require-param`, `jsdoc/require-returns`).
- Keep `src/` free of type errors: verify with `npx tsc --noEmit` (`jsconfig.json` already sets `checkJs` and `strict`).
- Write modern ESM: destructure instead of repeated property reads (`const {centerX, centerY, centerZ} = leaf;`, no spaces inside the braces, no renaming). Enforced by ESLint (`object-curly-spacing: never`, `array-bracket-spacing: never`, `prefer-destructuring`, `no-var`, `prefer-const`).
- Always use shorthand properties (`{centerX}` never `{centerX: centerX}`) with trailing commas in multiline literals. Enforced by ESLint (`object-shorthand: always`, `comma-dangle: always-multiline`, fix with `npm run lint:fix`).
- Never abbreviate identifiers (`texture` never `tex`, `vertices` never `verts`, `message` never `msg`): abbreviations collide (`tex` is text or texture?) and the reader cannot tell.
- Never inline single-statement bodies (`if (x) return y;`): always use braces on their own lines. Enforced by ESLint (`curly` + `brace-style 1tbs allowSingleLine:false` + `nonblock-statement-body-position: below` + `indent`, fix with `npm run lint:fix`).
- Never add long custom shell commands: add an `npm run ...` script entry instead (`npm test`, `npm run lint`).
- One file = one class (`ByteReader.js` + `ByteReader.spec.js`, ESM) is equally fine. Nothing is private: every helper lives in its own module with its own spec. Every runtime module has a matching spec file (`expandedType.js` exempt: zero-runtime typedefs only).
- HTML viewers stay dumb: every function a page needs lives in `src/` with its own spec; pages only wire DOM and canvases to those imports.
- Never leave blank lines: `\n\n` always collapses to `\n`. Enforced by ESLint (`no-multiple-empty-lines: max 0`, fix with `npm run lint:fix`).
- Max line width is 100 (`max-len: 100`, comments ignored via `ignoreComments`, break long code lines by hand). Spec files are exempt, fixture sources stay intact. Human-readable strings (diagnosis sentences, log hints, titles, one-line descriptions) never get reworded to fit: `max-len` ignores them via `ignoreStrings` + `ignoreTemplateLiterals`, so long prose stays on its own line untouched.
- Long inline types become a typedef: when a `@type` no longer fits on one line (an object literal with several fields, a map of records, a union that needs wrapping), name it once with `@typedef {object} Name` plus one `@property` line per field at the point of first use, and reference the bare name everywhere else. Never wrap a type across lines inside `@type` braces: a wrapped literal is unreadable and ungreppable, while a typedef documents the shape and keeps every use site short.
- Objects stay single-line while they fit, or split fully: `{expect: key, value: k}` is fine, but a line break after `{` forces every property onto its own line. Enforced by ESLint (`object-curly-newline: multiline + consistent`, `object-property-newline: allowAllPropertiesOnSameLine`, fix with `npm run lint:fix`).
- Broken expressions put every operand on its own line, operators trailing, parens on their own lines: `if (` / `!inst ||` / `!x ||` / `!y` / `) {`. Enforced by ESLint for calls, arrays and objects (`function-call-argument-newline` + `function-paren-newline` + `array-element-newline` + `object-property-newline`, `operator-linebreak: after`); conditions and `+` chains shaped by hand.
- Hanging first arguments are forbidden: when a call spans lines, the opening paren stands alone and every argument gets its own line. `return buildActualBranch(\n  header,\n  items,\n);` never `return buildActualBranch(header,\n  items,\n);`. ESLint `consistent` accepts both shapes, so the eye enforces this and `tmp/find-hanging-calls.mjs` lists every violation.
- Never destructure-assign without a declaration: `findings = result.findings;` never `({findings} = result);`. The paren form hides the target from the eye and from diffs. Enforced by ESLint (`prefer-destructuring` with `AssignmentExpression: {object: false}` and `VariableDeclarator: {array: false, object: true}`: array index reads like `prev[0]` keep their index because the index carries meaning deeper in the loop, object declarations still destructure; fix with `npm run lint:fix` — but fix only reports, it never rewrites into the paren form).
- Specs come after you 100 percent know it is right: everything else is an unverified helper function.
- Never use subagents: do the work yourself in this session.

## One function per file

Each helper module in `src-runtime/` and `src-transpiler/` holds exactly one function, named after its file (e.g. `stripKey` lives in `src-runtime/stripKey.js`), plus only the module-local constants that function directly needs (e.g. its memoization cache). Spec files (`*.spec.js`) are exempt: they hold one test function per behavior under test.
- A helper file must capture a meaning that can fail on its own: a branch, an edge case, a second caller. Never extract a single-expression forwarder with a single caller (an object literal builder, a string concatenation, a null guard around a forward): inline it at the call site and delete the file, its spec, and its barrel line. Precedent for deletion: `overloadSignature.js` held only `return {tuple, templates}` with one caller, and its spec merely asserted the record holds its parts, so stubbing it broke nothing the suite could name and the literal went inline at the call site. Precedent for keeping: `dummyArityHead.js` owns collision renaming across the dummy, rest, and store carriers with five specs that fail when the renaming breaks, and `overloadNameKey.js` owns the quoted-versus-captured key branch with one spec per side. The spec bite test below adjudicates every new extraction the same way: if the spec can only pin construction, the extraction captured no meaning and goes.
- Every extracted helper carries a JSDoc block with a runnable `@example` showing a representative call and its result, so each module documents itself. The first example is the happy path a future reader will copy: representative input, real call, actual result. Never replace it with an edge-case example — add edge cases as second or third `@example` blocks instead, so the doc keeps both the usage and the boundary. Verify every example by executing it (a `@example` that was never run is a lie waiting to happen: the `isTagToken` cursor-index example once pointed at the wrong token until execution proved it). When the example needs a complex type, build it through a real helper call (e.g. `expandType("number[]")`), never hand-write the internal object literal: hand-built literals rot when the shape changes and teach a construction path real code never uses. Plain literals stay literal: `deepEqualType({b: 1, a: 2}, {a: 2, b: 1})` needs no helper. `@example` blocks need no import for the builder: they document in barrel-global scope where every barrel export is available, so a runtime example calls `expandType(...)` directly with no `src-transpiler/` import (runtime code never imports the transpiler; the layer boundary stays one-way). Keep the hand-written shape as a `// input:` comment above the builder call, so the literal and its construction stay mentally connected:
```js
* // input: {type: 'atom', atomType: 'K', optional: true}
* atomUnwrap(expandType('{a?: K}').properties.a);
```
- Spec inputs follow the same split: build complex types through the parser (`expandType`), hand-write only trivial literals, and keep comparator specs decoupled from the parser (hand-built inputs fail for the right reason when the comparator regresses, not when the parser does). Spec lines follow the untangle rule above: `const parsed = ...; const input = parsed...;` with one step per line, never a nested `f(expandType(...).properties.x)` inline.
- Compare structures with `deepEqualType`, never `JSON.stringify`: string comparison is key-order sensitive, so a spread that appends a key (`{...base, extra: 1}`) fails a hand-ordered literal for no behavioral reason. `deepEqualType` sorts keys via `canonicalize` and treats `false` and absent flags as equal, so the assertion tests shape, not serialization. Bind the expectation first (`const expected = {...}; return deepEqualType(actual, expected);`) to keep the assertion line short.
- Family names beat directory grouping: when a helper belongs to a named family whose names mirror a dispatch table or a call convention (the 25 `substitute*` helpers registered by shorthand key in `substituteType.js`), it keeps the family name even when a noun-first grouping would read nicer in the listing. Majority wins (25 vs 3): renaming one member out of the family makes the table lie, while the grouping was aesthetic only. Precedent: `substituteAtom` stayed verb-first despite the `atom*` helpers next to it.
- When extracting: move the function as-is (no behavior changes), point the old module's import at the new file, add an `export * from './<name>.js';` line to the package index (`src-runtime/index.js` or `src-transpiler/index.js`), update any specs importing from the old path, and finish with the full gate (`npm test` + `npm run lint`).
- Every helper module ships with a `<name>.spec.js` next to it (same style: sync tests returning boolean, `export const tests`, wired into `test_runtime.js`): a function lands only with a spec that fails when the function is stubbed out. Pre-existing spec-less modules are backlog, not precedent. The stub test is the extraction test: if stubbing the helper breaks nothing the suite can name, the file captured no meaning and the code belongs inline at the call site instead.
- Exception: `src-runtime/jsx.js` stays whole (`genJsx`, `appendChildren` and the tag factories live together) because the factories call `appendChildren` and splitting them only trades a working module for a circular import.

## Essential complexity

Keep only essential complexity: every part of the solution must be demanded by the problem itself, not by the shape of the implementation. Cut anything accidental in favor of the simplest structure that does the job.

Finding the simplest shape is hard because the first working version hides it. Restate the problem in plain terms without naming any implementation piece, then question every piece of the solution against that statement and remove what changes no required behavior. The essential core is what is left when nothing further can be removed without breaking the problem itself.

## Plugins

Optional runtime behavior ships as plugins, one folder per plugin at `src-runtime/plugin-<name>/` (e.g. `plugin-windowed/`, `plugin-walk-timers/`). A plugin folder holds the plugin entry, its private helpers, and each module's `<name>.spec.js` next to it; only genuinely shared infrastructure (`options.js`, `checkStats.js`, `validators.js`, the core validators) stays in the root. A plugin owns the option keys it introduces: it exports them as one plain data object that the root `options.js` splices into the shared object with `Object.assign`, so panels, workers and `setOptions` keep reading and writing the same `options` object with no changes on their side.
- Each plugin folder carries an `index.js` barrel of pure `export *` lines (same pattern as the package index), and the package index re-exports the barrel instead of the individual modules. Barrels hold no behavior.
- Plugin barrel exports must never collide: `export *` resolves a name clash by silently dropping the name from the namespace, so a collision is a quiet API loss with no error anywhere. When a plugin export would share a name with any other barrel export, rename it with the plugin prefix first (a windowing hook is `mapCheckWindowRecord`, never bare `record`). Re-run the namespace check below whenever a plugin barrel gains an export, so the rule stays verified instead of trusted.

```sh
node --input-type=module -e "import fs from 'node:fs'; const root = await import('./src-runtime/index.js'); const missing = []; for (const d of fs.readdirSync('src-runtime', {withFileTypes: true})) { if (!d.isDirectory() || !d.name.startsWith('plugin-')) { continue; } const barrel = await import('./src-runtime/' + d.name + '/index.js'); for (const k of Object.keys(barrel)) { if (!(k in root)) { missing.push(d.name + ': ' + k); } } } if (missing.length > 0) { console.error('shadowed barrel exports: ' + missing.join(', ')); process.exit(1); } console.log('no barrel collisions'); }"
```

## JSX

Pure ESM JSX style! UI built with `genJsx` follows this reference snippet:

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Pizza App - Pure DOM Truth</title>
  <style>
    body { font-family: sans-serif; padding: 20px; max-width: 500px; }
    div { margin-bottom: 10px; }
    .pizza-item { padding: 8px; border: 1px solid #ccc; background: #f9f9f9; display: flex; justify-content: space-between; align-items: center; }
    .checkout-section { margin-top: 20px; border-top: 2px solid #000; padding-top: 10px; }
    dialog { border: 1px solid #ccc; border-radius: 8px; padding: 20px; width: 320px; }
    dialog::backdrop { background: rgba(0, 0, 0, 0.5); }
    pre { background: #eee; padding: 10px; overflow-x: auto; font-size: 12px; }
  </style>
</head>
<body>
<script>
// UI IS ALWAYS THE SOURCE-OF-TRUTH. 
// Do NOT store UI state in JS variables or state arrays. 
// Read directly from the DOM when gathering state/sending data, 
// and append/modify elements directly on DOM nodes.
const Div = genJsx("div");
const TextArea = genJsx("textarea");
const Button = genJsx("button");
const Input = genJsx("input");
const Dialog = genJsx("dialog");
const Pre = genJsx("pre");
/**
 * Zero-fluff genJsx
 */
function genJsx(tagname) {
  return (props = {}, ...children) => {
    const ret = document.createElement(tagname);
    for (const [key, value] of Object.entries(props)) {
      if (key === "dataset" && typeof value === "object") {
        Object.assign(ret.dataset, value);
      } else if (key.startsWith("data-")) {
        ret.setAttribute(key, value);
      } else {
        ret[key] = value;
      }
    }
    ret.append(...children);
    return ret;
  };
}
function PizzaApp() {
  const pizzaList = Div({ className: "pizza-list" });
  const crustSelect = genJsx("select")(
    { className: "crust-select" },
    genJsx("option")({ value: "thin" }, "Thin Crust"),
    genJsx("option")({ value: "stuffed" }, "Stuffed Crust")
  );
  const instructionsInput = TextArea({
    placeholder: "Special delivery instructions...",
    rows: 2
  });
  const modalOutput = Pre();
  const orderModal = Dialog(
    {},
    genJsx("h3")({}, "Order Confirmation Payload"),
    modalOutput,
    Button({ onclick: () => orderModal.close() }, "Close")
  );
  return Div(
    { className: "app-container" },
    orderModal,
    
    // Configurator
    Div(
      { className: "pizza-builder" },
      CrustSelector({ crustSelect }),
      ToppingsSelector({ 
        onAddTopping: (toppingName) => {
          // Direct DOM append: UI is updated, no JS state kept
          pizzaList.append(PizzaItemDiv({ toppingName, crustSelect }));
        }
      })
    ),
    // Active Pizza List (DOM IS TRUTH)
    pizzaList,
    // Checkout
    Div(
      { className: "checkout-section" },
      instructionsInput,
      Button(
        {
          onclick: () => {
            if (pizzaList.children.length === 0) {
              alert("Add at least one pizza first!");
              return;
            }
            // READ TRUTH FROM UI: Extract payload directly from live DOM nodes
            const orderPayload = {
              instructions: instructionsInput.value,
              pizzas: Array.from(pizzaList.children).map(pizzaNode => ({
                topping: pizzaNode.dataset.topping,
                crust: pizzaNode.dataset.crust,
                extraCheese: pizzaNode.querySelector('.extra-cheese-chk')?.checked || false
              }))
            };
            modalOutput.textContent = JSON.stringify(orderPayload, null, 2);
            orderModal.showModal();
          }
        },
        "Place Order"
      )
    )
  );
}
function CrustSelector({ crustSelect }) {
  return Div({ className: "field" }, "Select Crust: ", crustSelect);
}
function ToppingsSelector({ onAddTopping }) {
  const customInput = Input({ placeholder: "Add custom topping..." });
  return Div(
    { className: "topping-buttons" },
    Button({ onclick: () => onAddTopping("Pepperoni") }, "+ Pepperoni"),
    Button({ onclick: () => onAddTopping("Pineapple") }, "+ Pineapple"),
    customInput,
    Button(
      {
        onclick: () => {
          if (customInput.value.trim()) {
            onAddTopping(customInput.value.trim());
            customInput.value = "";
          }
        }
      },
      "+ Custom"
    )
  );
}
function PizzaItemDiv({ toppingName, crustSelect }) {
  const currentCrust = crustSelect.value;
  // Clean declarative declaration with fixed genJsx supporting dataset!
  const itemNode = Div(
    { 
      className: "pizza-item",
      dataset: {
        topping: toppingName,
        crust: currentCrust
      }
    },
    `1x ${currentCrust.toUpperCase()} crust pizza with ${toppingName} `,
    genJsx("label")(
      {},
      Input({ type: "checkbox", className: "extra-cheese-chk" }),
      " Extra Cheese "
    ),
    Button(
      {
        onclick: () => itemNode.remove() // Direct DOM removal
      },
      "❌ Remove"
    )
  );
  return itemNode;
}
// Mount app
document.body.append(PizzaApp());
</script>
</body>
</html>
```

## Markdown style

In every Markdown file you write, never hard-wrap prose with `\n`: each paragraph is a single line and each list item is a single line — text-wrapping is the reader's job (soft-wrap), not the file's. Hard-wrapped lines force manual re-wrapping on every edit and noise up diffs. Code blocks keep their line breaks; nothing else gets any.

## Test suite

```sh
npm test  # test:update (gen_tests.js) + test.js + test_runtime.js + jsdoc-expect + jsdoc/ts2js/wat suites
npm run lint  # eslint over src-transpiler and src-runtime
```

Note: `test.js` proves transpile parity only — a quiet `// warns` comment
passes it. Runtime behavior of fixtures is covered by `test_runtime.js`
specs (e.g. `src-runtime/templateNarrowing.spec.js`,
`src-runtime/collectCandidates.spec.js`) and by `test/jsdoc-expect/run.mjs`:
a `<stem>-input.mjs` fixture with a sibling `<stem>-errors.json` states
exactly which calls must throw (`[{loc, name}, ...]` in execution order —
never message prose), and the runner fails on any missing or extra error.
