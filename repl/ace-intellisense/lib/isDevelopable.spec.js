import {isDevelopable} from './isDevelopable.js';
import {aliasMemberInfo} from './aliasMemberInfo.js';
import {specService} from '../spec-program.js';
/**
 * Reads the verdict for every side of one union alias, keyed by the side's
 * written text, so each spec names the sides it cares about.
 * @param {string} src - The demo source, declaring a union alias.
 * @param {string} fileName - The service file, deciding the language.
 * @param {string} aliasName - The union alias to read.
 * @returns {Object<string, boolean>} The verdict per written side.
 */
function verdicts(src, fileName, aliasName) {
  const {ts, checker, sourceFile} = specService(src, fileName);
  const aliases = checker.getSymbolsInScope(sourceFile, ts.SymbolFlags.TypeAlias);
  const alias = aliases.find((symbol) => symbol.name === aliasName);
  const declared = alias === undefined ? undefined : checker.getDeclaredTypeOfSymbol(alias);
  const info = aliasMemberInfo(ts, declared, checker);
  const members = info === undefined ? [] : info.members;
  return Object.fromEntries(members.map((member) => {
    return [member.text, isDevelopable(ts, checker, member.node)];
  }));
}
// We want: a written object literal to develop to itself, because the old
// text comparison saw \`{ completed: boolean; }\` differ from the written
// \`{completed: boolean}\` only in spacing and offered a toggle that changed
// nothing, while an object holding an alias does have something to show.
function testObjectLiteralDevelopsOnlyThroughAliases() {
  const src = `type Title = string;
  type Side = {completed: boolean} | {title: Title} | 1;`;
  const actual = verdicts(src, 'example.ts', 'Side');
  return (
    actual['{completed: boolean}'] === false &&
    actual['{title: Title}'] === true
  );
}
// We want: alias references to develop, including an alias of a primitive
// and a still generic instantiation, because each spells a different shape
// once evaluated, while interfaces, enums and type parameters stay named.
function testReferencesDevelopOnlyForAliases() {
  const src = `interface Todo {
    title: string;
  }
  enum Color {
    Red,
  }
  type Title = string;
  type Double<Value> = [Value, Value];
  type Side<Value> = Title | Double<Value> | Double<1> | Todo | Color | Value;`;
  const actual = verdicts(src, 'example.ts', 'Side');
  const expected = {
    'Title': true,
    'Double<Value>': true,
    'Double<1>': true,
    'Todo': false,
    'Color': false,
    'Value': false,
  };
  return JSON.stringify(actual) === JSON.stringify(expected);
}
// We want: type computations to develop unless the checker keeps them
// deferred, because a conditional over an unbound parameter evaluates to
// itself (the old text check offered a toggle only because the parens
// vanished), while keyof, indexed access and mapped types over a concrete
// type all spell their result.
function testComputationsDevelopUnlessDeferred() {
  const src = `interface Todo {
    title: string;
    done: boolean;
  }
  type Side<Value> =
    | keyof Todo
    | Todo["title"]
    | {[Key in keyof Todo]: Key}
    | (Value extends string ? 1 : 2)
    | (Todo extends object ? 1 : 2);`;
  const actual = verdicts(src, 'example.ts', 'Side');
  const expected = {
    'keyof Todo': true,
    'Todo["title"]': true,
    '{[Key in keyof Todo]: Key}': true,
    '(Value extends string ? 1 : 2)': false,
    '(Todo extends object ? 1 : 2)': true,
  };
  return JSON.stringify(actual) === JSON.stringify(expected);
}
// We want: containers and templates to follow what they hold, because
// \`[Title, 1]\` and \`hello \${Title}\` show the evaluated Title while a
// template without substitutions is just a literal.
function testContainersFollowTheirContents() {
  const src = `type Title = string;
  type Side = [Title, 1] | [1, 2] | \`hello \${Title}\` | \`plain\`;`;
  const actual = verdicts(src, 'example.ts', 'Side');
  const expected = {
    '[Title, 1]': true,
    '[1, 2]': false,
    [`\`hello \${Title}\``]: true,
    '`plain`': false,
  };
  return JSON.stringify(actual) === JSON.stringify(expected);
}
// We want: a JSDoc typedef reference to develop like a TypeScript alias,
// because a typedef symbol is a type alias to the checker too.
function testJsdocTypedefReferenceDevelops() {
  const src = `/** @typedef {{title: string}} Todo */
  /** @typedef {Todo | {done: boolean}} Side */
  const keep = 1;`;
  const actual = verdicts(src, 'example.js', 'Side');
  return actual.Todo === true && actual['{done: boolean}'] === false;
}
export const tests = [
  testObjectLiteralDevelopsOnlyThroughAliases,
  testReferencesDevelopOnlyForAliases,
  testComputationsDevelopUnlessDeferred,
  testContainersFollowTheirContents,
  testJsdocTypedefReferenceDevelops,
];
