/**
* @template T
* @param {T & {id: number}} arg
* @returns {T}
*/
function foo(arg) {
  return arg;
}
// Next line should have two red squiggle underlines for the two errors
const arr = [1n + 1, 2n + 2];
/** @typedef {1 | 2} x */
/** @typedef {x | 3} y */
/** @typedef {y | 4} z */
/** @typedef {string} MyString */
/** @typedef {{prop: number}} MyObject */
/** @type {MyString} */
const test = "hello";
/** @type {MyObject} */
const testObj = {prop: 42};
/**
 * @template {number} N
 * @typedef {Add<10, N>} Add10
 */
/**
 * @template {number} Y
 * @typedef {Eval<`1 + ${Y}`>} evalTest2 - Should be the expression itself
 */
/**
 * @example
 * MathPow<2, 3>; // 8
 * @template {number} X
 * @template {number} Y
 * @typedef {Eval<`Math.pow(${X}, ${Y})`>} MathPow - The result of the expression or the
 * expression itself if it can't be evaluated
 */
/** @typedef {Add10<20>          } asd         - Should be 30                      */
/** @typedef {Add<1|10, 2|20>    } tmpUnionAdd - Unions with four values           */
/** @typedef {Eval<"1 + 2">      } evalTest    - Should be 3                       */
/** @typedef {evalTest2<20>      } evalTest3   - Should be 21                      */
/** @typedef {MathPow<4,5>       } Pow45                                           */
/** @typedef {Eval<123>          } testEvalNumber                                  */
/** @typedef {Eval<3 | "4 + 5">  } testEvalNumber2                                 */
/** @typedef {Eval<Eval<3>>      } testEvalNumber3                                 */
/** @typedef {Eval<1n>           } TestBig                                         */
/** @typedef {Eval<"1 + 2" | 1n> } TestUnionBig                                    */
/** @typedef {Eval<string>       } TestString       - ATM just Eval                */
/** @typedef {Eval<string|number>} TestStringNumber - ATM Eval | Eval<`${number}`> */
/**
 * @template T
 * @typedef {Eval<T> extends number ? Eval<T> : never} SafeEval
 */
/** @typedef {SafeEval<"1+2+3">} SafeEvalTest */ // Outputs 6
/** @typedef {SafeEval<"1+2+3+">} SafeEvalTest2 */ // Outputs never
/** @typedef {Eval<any>} TestAny */  // Any as input (though unusual, can occur in loose inference)
/** @typedef {Eval<"window.location.href">} Location */
/** @typedef {Eval<"document.cookie">} CookieLeak */
/** @typedef {Eval<"Object.keys(window)">} WindowKeys */
/** @typedef {Eval<"({a: 100, b: 200, c: 300})">} EvalObject */
// TODO NEED ACE EDITOR FIX FOR THESE TYPES
// Existing String Mapping (Hits First Branch: TypeFlags.StringMapping)
/**
 * @template {string} T
 * @typedef {Uppercase<T>} Upper
 */
/**
 * Assume Uppercase is another intrinsic
 * @typedef {Eval<Upper<string>>} TestMapped - Eval on an already mapped type
 */
/**
 * Generic Index Type (Hits First Branch: isGenericIndexType(type))
 * @template T
 * @typedef {Eval<keyof T>} TestIndex
 */
/**
 * Eval on a generic index type (e.g., keyof)
 * @typedef {TestIndex<{"typeof window": 1; "10+20": 2}>} TestIndexInst - Instantiated: "object" | 30
 */
/**
 * Pattern Literal Placeholder (Hits Second Branch: isPatternLiteralPlaceholderType(type))
 * Pattern like `${number}` (placeholder for numeric strings)
 * @typedef {Eval<`${number}`>} TestPlaceholder
 */
/**
 * Instantiated Pattern Literal (Hits Second Branch Indirectly)
 * @template X
 * @typedef {Eval<`${X}`>} TestInstPlaceholder
 */
/** @typedef {TestInstPlaceholder<42>} TestInst - Should evaluate to Eval<"42"> or 42 if further optimized */
/**
 * 8. Generic Constraint with Any/String (Hits First Branch)
 * @template T
 * @typedef {Eval<T>} ConstrainedEval
 */
/** @typedef {ConstrainedEval<"hello" | any>} TestConstrained - Mixed */
/**
 * 9. Nested Eval with Generic Index (Hits First Branch)
 * @template T
 * @typedef {Eval<`typeof ${keyof T}`>} NestedEval
 */
/** @typedef {NestedEval<{ foo: 1, Date: 2 }>} NestedInst - Outputs: "undefined" | "function" */
/**
 * 10. Error Case Without Code (Demonstrates Necessity)
 * @typedef {Eval<string>} ShouldMap - Without code: falls to string; with code: Eval<string> */
/**
 * @template T
 * @param {T} arg
 * @returns {void}
 */
function checkMap(arg) {}
checkMap("test");  // Should error if without code (as "test" != string), but work if mapped properly
/**
 * 11. Unknown Type Necessity: unknown isn't in the flags, so falls to return type. But if we expect preservation,
 * @typedef {Eval<unknown>} TestFallbackUnknown
 * */
// TODO WRITE UNIT TESTS FOR THESE TYPES
/**
 * @template {number} N
 * @typedef {`${N}` extends `-${string}` ? true : false} IsNegative
 */
/**
 * @template {number} N
 * @typedef {IsNegative<N> extends true ? Ceil<N> : Floor<N>} Trunc
 */
/**
 * @template {number} A
 * @template {number} B
 * @typedef {Subtract<A, Multiply<B, Trunc<Divide<A, B>>>>} Mod
 */
/**
 * @template {number} N
 * @typedef {N extends 0 ? true : false} IsZero
 */
/**
 * @template {number} N
 * @typedef {IsZero<N> extends true ? 0 : IsNegative<N> extends true ? -1 : 1} Sign
 */
/**
 * @template T
 * @template U
 * @typedef {[T] extends [U] ? [U] extends [T] ? true : false : false} Equal
 */
/**
 * @template T
 * @typedef {[T] extends [never] ? true : false} ExpectNever
 */
/** @typedef {[
  Equal<IsNegative<0>, false>,
  Equal<IsNegative<1>, false>,
  Equal<IsNegative<-1>, true>,
  Equal<IsNegative<100>, false>,
  Equal<IsNegative<-100>, true>,
  Equal<IsNegative<0.5>, false>,
  Equal<IsNegative<-0.5>, true>
]} IsNegativeTests */
/** @typedef {[
  Equal<IsZero<0>, true>,
  Equal<IsZero<1>, false>,
  Equal<IsZero<-1>, false>,
  Equal<IsZero<0.0>, true>,
  Equal<IsZero<100>, false>
]} IsZeroTests */
/** @typedef {[
  Equal<Sign<0>, 0>,
  Equal<Sign<1>, 1>,
  Equal<Sign<-1>, -1>,
  Equal<Sign<100>, 1>,
  Equal<Sign<-100>, -1>,
  Equal<Sign<0.5>, 1>,
  Equal<Sign<-0.5>, -1>
]} SignTests */
/** @typedef {[
  Equal<Trunc<0>, 0>,
  Equal<Trunc<1.7>, 1>,
  Equal<Trunc<-1.7>, -2>,
  Equal<Trunc<0.2>, 0>,
  Equal<Trunc<-0.2>, -1>,
  Equal<Trunc<100>, 100>,
  Equal<Trunc<-100>, -100>
]} TruncTests */
/** @typedef {[
  Equal<Mod<10, 3>, 1>,
  Equal<Mod<10, 4>, 2>,
  Equal<Mod<0, 5>, 0>,
  Equal<Mod<-10, 3>, -1>,
  Equal<Mod<7, 7>, 0>,
  Equal<Mod<8, 3>, 2>,
  Equal<Mod<-8, 3>, -2>,
  ExpectNever<Mod<10, 0>>
]} ModTests */
/** @typedef {[
  Equal<Add10<20>, 30>,
  Equal<Add10<0>, 10>,
  Equal<Add10<-5>, 5>,
  Equal<Add10<100>, 110>
]} Add10Tests */
/** @typedef {[
  Equal<Add<1 | 10, 2 | 20>, 3 | 12 | 21 | 30>
]} AddUnionTests */
/** @typedef {[...IsNegativeTests, ...IsZeroTests, ...SignTests, ...TruncTests, ...ModTests, ...Add10Tests, ...AddUnionTests]} AllTests */
/** @typedef {AllTests[number] extends true ? true : false} TestsPass */
/** @type {TestsPass} */
const assertTests = true;
/** @typedef {IsNegative<0>   } tmp01 - Should be false      */
/** @typedef {IsNegative<1>   } tmp02 - Should be false      */
/** @typedef {IsNegative<-1>  } tmp03 - Should be true       */
/** @typedef {IsNegative<100> } tmp04 - Should be false      */
/** @typedef {IsNegative<-100>} tmp05 - Should be true       */
/** @typedef {IsNegative<0.5> } tmp06 - Should be false      */
/** @typedef {IsNegative<-0.5>} tmp07 - Should be true       */
/** @typedef {IsZero<0>       } tmp08 - Should be true       */
/** @typedef {IsZero<1>       } tmp09 - Should be false      */
/** @typedef {IsZero<-1>      } tmp10 - Should be false      */
/** @typedef {IsZero<0.0>     } tmp11 - Should be true       */
/** @typedef {IsZero<100>     } tmp12 - Should be false      */
/** @typedef {Sign<0>         } tmp13 - Should be 0          */
/** @typedef {Sign<1>         } tmp14 - Should be 1          */
/** @typedef {Sign<-1>        } tmp15 - Should be -1         */
/** @typedef {Sign<100>       } tmp16 - Should be 1          */
/** @typedef {Sign<-100>      } tmp17 - Should be -1         */
/** @typedef {Sign<0.5>       } tmp18 - Should be 1          */
/** @typedef {Sign<-0.5>      } tmp19 - Should be -1         */
/** @typedef {Trunc<0>        } tmp20 - Should be 0          */
/** @typedef {Trunc<1.7>      } tmp21 - Should be 1          */
/** @typedef {Trunc<-1.7>     } tmp22 - Should be -2         */
/** @typedef {Trunc<0.2>      } tmp23 - Should be 0          */
/** @typedef {Trunc<-0.2>     } tmp24 - Should be -1         */
/** @typedef {Trunc<100>      } tmp25 - Should be 100        */
/** @typedef {Trunc<-100>     } tmp26 - Should be -100       */
/** @typedef {Mod<10, 3>      } tmp27 - Should be 1          */
/** @typedef {Mod<10, 4>      } tmp28 - Should be 2          */
/** @typedef {Mod<0, 5>       } tmp29 - Should be 0          */
/** @typedef {Mod<-10, 3>     } tmp30 - Should be -1         */
/** @typedef {Mod<7, 7>       } tmp31 - Should be 0          */
/** @typedef {Mod<8, 3>       } tmp32 - Should be 2          */
/** @typedef {Mod<-8, 3>      } tmp33 - Should be -2         */
/** @typedef {Mod<10, 0>      } tmp34 - Should be never      */
/** @typedef {Add10<20>       } tmp35 - Should be 30         */
/** @typedef {Add10<0>        } tmp36 - Should be 10         */
/** @typedef {Add10<-5>       } tmp37 - Should be 5          */
/** @typedef {Add10<100>      } tmp38 - Should be 110        */
/** @typedef {Add<1|10, 2|20> } tmp39 - Should be 3|12|21|30 */
