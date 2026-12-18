/**
 * @import {AliasMemberInfo} from './aliasMemberInfo.js'
 * @import {BoxToken} from './boxTokens.js'
 * @import {HeaderToken} from './headerTokens.js'
 */
/**
 * Splices developed sides into a union or intersection alias header, because
 * digging `both` should show `{ title: string; } & {completed: boolean}`
 * when the Pick side is expanded in place, and digging `flipped` should
 * show `Flip<Todo, ["title", "title"]>` when the nested DoubleValue box is
 * expanded: developed members render from their evaluated types while
 * untouched siblings keep their written boxes, so one box develops without
 * the others vanishing. Developed entries name a member index alone or a
 * member index plus part indexes down to a nested box. The renderer already
 * accepts the mixed stream, so the splice only interleaves the two token
 * dialects with plain separators. Every written side box carries its member
 * index, so a click on the formula develops instead of drilling away, while
 * inner parts keep no index and still drill. Unknown indexes are ignored,
 * so a stale expansion list degrades to the written formula instead of
 * crashing. A developed nested box keeps its origin handle but drops its
 * side, so clicking it drills where the undeveloped box would have gone
 * instead of matching the formula tree a second time.
 * @param {typeof import('typescript')} ts - The TypeScript compiler API.
 * @param {import('typescript').TypeChecker} checker - The program checker.
 * @param {AliasMemberInfo} alias - The union or intersection alias members.
 * @param {Array<number|Array<number>>} developed - The member indexes or nested paths to develop.
 * @returns {Array<BoxToken|HeaderToken>} The header tokens with developed boxes spliced in.
 * @example
 * developedAliasTokens(ts, checker, bothAlias, [0]); // develops the Pick side, keeps the object side written
 * @example
 * developedAliasTokens(ts, checker, bothAlias, []); // matches boxing the whole alias node
 */
import {boxTokens} from './boxTokens.js';
import {headerTokens} from './headerTokens.js';
export function developedAliasTokens(ts, checker, alias, developed) {
  // Only a real union or intersection splices: a keyof alias shares one
  // operand node across all its members, so splicing it would repeat the
  // operand instead of spelling the operator.
  if (ts.isUnionTypeNode(alias.node) === false && ts.isIntersectionTypeNode(alias.node) === false) {
    return boxTokens(ts, checker, alias.node, []);
  }
  const separator = ts.isUnionTypeNode(alias.node) ? ' | ' : ' & ';
  const developParts = (parts, rest) => {
    return parts.flatMap((part, index) => {
      if (index !== rest[0]) {
        return [part];
      }
      if (rest.length === 1) {
        return part.type === undefined ? [part] : headerTokens(ts, checker, part.type);
      }
      if (part.parts === undefined) {
        return [part];
      }
      // The text stays the join of the parts, the way the box cap keeps
      // every parent text consistent with what it renders.
      const inner = developParts(part.parts, rest.slice(1));
      const joined = inner.map((kid) => kid.text).join('');
      return [{...part, text: joined, parts: inner}];
    });
  };
  // Walks a nested path down to its box, because the developed wrapper
  // keeps the origin handle for the drill back.
  const navigate = (token, rest) => {
    if (token === undefined || rest.length === 0) {
      return token;
    }
    if (token.parts === undefined) {
      return undefined;
    }
    return navigate(token.parts[rest[0]], rest.slice(1));
  };
  const paths = developed.map((entry) => {
    return Array.isArray(entry) ? entry : [entry];
  });
  const spans = alias.members.map((member, index) => {
    return boxTokens(ts, checker, member.node, []).map((token) => {
      return {...token, side: index};
    });
  });
  paths.forEach((path) => {
    const member = alias.members[path[0]];
    const span = spans[path[0]];
    if (member === undefined || span === undefined) {
      return;
    }
    if (path.length === 1) {
      spans[path[0]] = headerTokens(ts, checker, member.type);
      return;
    }
    if (span.length !== 1 || span[0].parts === undefined) {
      return;
    }
    const developed = developParts(span[0].parts, path.slice(1));
    const joined = developed.map((part) => part.text).join('');
    // The wrapper keeps the nested origin handle for the drill back but
    // drops the side: it names evaluated text now, so the formula tree
    // must not claim it again.
    const origin = navigate(span[0], path.slice(1));
    if (origin === undefined) {
      return;
    }
    spans[path[0]] = [{text: joined, type: origin.type, symbol: origin.symbol, node: origin.node, parts: developed}];
  });
  /** @type {Array<BoxToken|HeaderToken>} */
  const tokens = [];
  spans.forEach((span, index) => {
    if (index > 0) {
      tokens.push({text: separator});
    }
    span.forEach((token) => {
      tokens.push(token);
    });
  });
  return tokens;
}
