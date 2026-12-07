type x = 1 | 2;
type y = x | 3;
type z = y | 4;
type MyString = string;
type MyObject = { prop: number };
const test: MyString = "hello";
const testObj: MyObject = { prop: 42 };
function foo<T>(arg: T & {id: number}): T {
  return arg;
}
// todo load lib.d.ts including https://github.com/microsoft/TypeScript/pull/48198/files
type Floor<N extends number> = intrinsic;
type Ceil<N extends number> = intrinsic;
type Round<N extends number> = intrinsic;
type Add<M extends number, N extends number> = intrinsic;
type Subtract<M extends number, N extends number> = intrinsic;
type Multiply<M extends number, N extends number> = intrinsic;
type Divide<M extends number, N extends number> = intrinsic;
type Eval<M extends string> = intrinsic;
type Add10<N> = Add<10, N>;
type asd = Add10<20>; // Should be 30
type yo = Add<1|10, 2|20>;

type evalTest = Eval<"1 + 2">; // Should be 3
type evalTest2<Y> = Eval<\1 + ${Y}\>; // Should be the expression itself
type evalTest3 = evalTest2<20>; // Should be 21
type MathPow<X, Y> = Eval<\Math.pow(${X}, ${Y})\>; // Should be the expression itself
type Pow45 = MathPow<4,5>;
type testEvalNumber = Eval<123>;
type testEvalNumber2 = Eval<3 | "4 + 5">;
type testEvalNumber3 = Eval<Eval<3>>;
type TestBig = Eval<1n>;
type TestUnionBig = Eval<"1 + 2" | 1n>;

// testing
type TestString = Eval<string>; // ATM just Eval
type TestStringNumber = Eval<string|number>; // ATM Eval | Eval<\${number}\>
type SafeEval<T extends string> = Eval<T> extends number ? Eval<T> : never;
type SafeEvalTest = SafeEval<"1+2+3">; // Outputs 6
type SafeEvalTest2 = SafeEval<"1+2+3+">; // Outputs never
type TestAny = Eval<any>;  // Any as input (though unusual, can occur in loose inference)

type Location = Eval<"window.location.href">;
type CookieLeak = Eval<"document.cookie">;
type WindowKeys = Eval<"Object.keys(window)">;
type EvalObject = Eval<"({a: 100, b: 200, c: 300})">;

// TODO NEED ACE EDITOR FIX FOR THESE TYPES
// Existing String Mapping (Hits First Branch: TypeFlags.StringMapping)
type Upper<T extends string> = Uppercase<T>;  // Assume Uppercase is another intrinsic
type TestMapped = Eval<Upper<string>>;  // Eval on an already mapped type

// Generic Index Type (Hits First Branch: isGenericIndexType(type))
type TestIndex<T> = Eval<keyof T>;  // Eval on a generic index type (e.g., keyof)
type TestIndexInst = TestIndex<{ "typeof window": 1; "10+20": 2 }>;  // Instantiated: "object" | 30

// Pattern Literal Placeholder (Hits Second Branch: isPatternLiteralPlaceholderType(type))
type TestPlaceholder = Eval<\${number}\>;  // Pattern like \${number}\ (placeholder for numeric strings)

// Instantiated Pattern Literal (Hits Second Branch Indirectly)
type TestInstPlaceholder<X extends number> = Eval<\${X}\>;
type TestInst = TestInstPlaceholder<42>;  // Should evaluate to Eval<"42"> or 42 if further optimized

// 8. Generic Constraint with Any/String (Hits First Branch)
type ConstrainedEval<T extends string | any> = Eval<T>;
type TestConstrained = ConstrainedEval<"hello" | any>;  // Mixed

// 9. Nested Eval with Generic Index (Hits First Branch)
type NestedEval<T> = Eval<\typeof ${keyof T}\>;
type NestedInst = NestedEval<{ foo: 1, Date: 2 }>; // "undefined" | "function"

// 10. Error Case Without Code (Demonstrates Necessity)
type ShouldMap = Eval<string>;  // Without code: falls to string; with code: Eval<string>
function checkMap<T extends Eval<string>>(arg: T): void {}
checkMap<"test">();  // Should error if without code (as "test" != string), but work if mapped properly

// 11. Unknown Type Necessity: unknown isn't in the flags, so falls to return type. But if we expect preservation,
type TestFallbackUnknown = Eval<unknown>;

// TODO WRITE UNIT TESTS FOR THESE TYPES

type IsNegative<N extends number> = \${N}\ extends \-${string}\ ? true : false;
type Trunc<N extends number> = IsNegative<N> extends true ? Ceil<N> : Floor<N>;
type Mod<A extends number, B extends number> = Subtract<A, Multiply<B, Trunc<Divide<A, B>>>>;

// Helper type to check if a number is zero
type IsZero<N extends number> = N extends 0 ? true : false;


// Sign type to determine the sign of a number: -1, 0, or 1
type Sign<N extends number> = IsZero<N> extends true 
  ? 0 
  : IsNegative<N> extends true 
    ? -1 
    : 1;




// Helper type to assert type equality
type Equal<T, U> = [T] extends [U] ? [U] extends [T] ? true : false : false;

// Helper type to assert that a type is never (for invalid cases)
type ExpectNever<T> = [T] extends [never] ? true : false;

// Unit tests for IsNegative
type IsNegativeTests = [
  Equal<IsNegative<0>, false>,
  Equal<IsNegative<1>, false>,
  Equal<IsNegative<-1>, true>,
  Equal<IsNegative<100>, false>,
  Equal<IsNegative<-100>, true>,
  Equal<IsNegative<0.5>, false>,
  Equal<IsNegative<-0.5>, true>
];

// Unit tests for IsZero
type IsZeroTests = [
  Equal<IsZero<0>, true>,
  Equal<IsZero<1>, false>,
  Equal<IsZero<-1>, false>,
  Equal<IsZero<0.0>, true>,
  Equal<IsZero<100>, false>
];

// Unit tests for Sign
type SignTests = [
  Equal<Sign<0>, 0>,
  Equal<Sign<1>, 1>,
  Equal<Sign<-1>, -1>,
  Equal<Sign<100>, 1>,
  Equal<Sign<-100>, -1>,
  Equal<Sign<0.5>, 1>,
  Equal<Sign<-0.5>, -1>
];

// Unit tests for Trunc
type TruncTests = [
  Equal<Trunc<0>, 0>,
  Equal<Trunc<1.7>, 1>,
  Equal<Trunc<-1.7>, -2>,
  Equal<Trunc<0.2>, 0>,
  Equal<Trunc<-0.2>, -1>,
  Equal<Trunc<100>, 100>,
  Equal<Trunc<-100>, -100>
];

// Unit tests for Mod
type ModTests = [
  Equal<Mod<10, 3>, 1>,
  Equal<Mod<10, 4>, 2>,
  Equal<Mod<0, 5>, 0>,
  Equal<Mod<-10, 3>, -1>,
  Equal<Mod<7, 7>, 0>,
  Equal<Mod<8, 3>, 2>,
  Equal<Mod<-8, 3>, -2>,
  // Edge case: Division by zero should be invalid
  ExpectNever<Mod<10, 0>>
];

// Unit tests for Add10
type Add10Tests = [
  Equal<Add10<20>, 30>,
  Equal<Add10<0>, 10>,
  Equal<Add10<-5>, 5>,
  Equal<Add10<100>, 110>
];

// Unit tests for Add with union types
type AddUnionTests = [
  Equal<Add<1 | 10, 2 | 20>, 3 | 12 | 21 | 30>
];

// Combine all tests
type AllTests = [
  ...IsNegativeTests,
  ...IsZeroTests,
  ...SignTests,
  ...TruncTests,
  ...ModTests,
  ...Add10Tests,
  ...AddUnionTests
];

// Assert all tests pass (all elements should be true)
type TestsPass = AllTests[number] extends true ? true : false;

// Static assertion to verify all tests pass
// This will cause a type error if any test fails
const assertTests: TestsPass = true;



// Helper type to assert type equality
type Equal<T, U> = [T] extends [U] ? [U] extends [T] ? true : false : false;

// Helper type to assert that a type is never (for invalid cases)
type ExpectNever<T> = [T] extends [never] ? true : false;

// Unit tests for IsNegative
type tmp1 = Equal<IsNegative<0>, false>; // Should be 'true'
type tmp2 = Equal<IsNegative<1>, false>; // Should be 'true'
type tmp3 = Equal<IsNegative<-1>, true>; // Should be 'true'
type tmp4 = Equal<IsNegative<100>, false>; // Should be 'true'
type tmp5 = Equal<IsNegative<-100>, true>; // Should be 'true'
type tmp6 = Equal<IsNegative<0.5>, false>; // Should be 'true'
type tmp7 = Equal<IsNegative<-0.5>, true>; // Should be 'true'

// Unit tests for IsZero
type tmp8 = Equal<IsZero<0>, true>; // Should be 'true'
type tmp9 = Equal<IsZero<1>, false>; // Should be 'true'
type tmp10 = Equal<IsZero<-1>, false>; // Should be 'true'
type tmp11 = Equal<IsZero<0.0>, true>; // Should be 'true'
type tmp12 = Equal<IsZero<100>, false>; // Should be 'true'

// Unit tests for Sign
type tmp13 = Equal<Sign<0>, 0>; // Should be 'true'
type tmp14 = Equal<Sign<1>, 1>; // Should be 'true'
type tmp15 = Equal<Sign<-1>, -1>; // Should be 'true'
type tmp16 = Equal<Sign<100>, 1>; // Should be 'true'
type tmp17 = Equal<Sign<-100>, -1>; // Should be 'true'
type tmp18 = Equal<Sign<0.5>, 1>; // Should be 'true'
type tmp19 = Equal<Sign<-0.5>, -1>; // Should be 'true'

// Unit tests for Trunc
type tmp20 = Equal<Trunc<0>, 0>; // Should be 'true'
type tmp21 = Equal<Trunc<1.7>, 1>; // Should be 'true'
type tmp22 = Equal<Trunc<-1.7>, -2>; // Should be 'true'
type tmp23 = Equal<Trunc<0.2>, 0>; // Should be 'true'
type tmp24 = Equal<Trunc<-0.2>, -1>; // Should be 'true'
type tmp25 = Equal<Trunc<100>, 100>; // Should be 'true'
type tmp26 = Equal<Trunc<-100>, -100>; // Should be 'true'

// Unit tests for Mod
type tmp27 = Equal<Mod<10, 3>, 1>; // Should be 'true'
type tmp28 = Equal<Mod<10, 4>, 2>; // Should be 'true'
type tmp29 = Equal<Mod<0, 5>, 0>; // Should be 'true'
type tmp30 = Equal<Mod<-10, 3>, -1>; // Should be 'true'
type tmp31 = Equal<Mod<7, 7>, 0>; // Should be 'true'
type tmp32 = Equal<Mod<8, 3>, 2>; // Should be 'true'
type tmp33 = Equal<Mod<-8, 3>, -2>; // Should be 'true'
type tmp34 = ExpectNever<Mod<10, 0>>; // Should be 'true'

// Unit tests for Add10
type tmp35 = Equal<Add10<20>, 30>; // Should be 'true'
type tmp36 = Equal<Add10<0>, 10>; // Should be 'true'
type tmp37 = Equal<Add10<-5>, 5>; // Should be 'true'
type tmp38 = Equal<Add10<100>, 110>; // Should be 'true'

// Unit tests for Add with union types
type tmp39 = Equal<Add<1 | 10, 2 | 20>, 3 | 12 | 21 | 30>; // Should be 'true'

// Combine all tests
type AllTests = [
  tmp1, tmp2, tmp3, tmp4, tmp5, tmp6, tmp7,
  tmp8, tmp9, tmp10, tmp11, tmp12,
  tmp13, tmp14, tmp15, tmp16, tmp17, tmp18, tmp19,
  tmp20, tmp21, tmp22, tmp23, tmp24, tmp25, tmp26,
  tmp27, tmp28, tmp29, tmp30, tmp31, tmp32, tmp33, tmp34,
  tmp35, tmp36, tmp37, tmp38,
  tmp39
];

// Assert all tests pass
type TestsPass2 = AllTests[number] extends true ? true : false;
const assertTests2: TestsPass = true;



// Unit tests for IsNegative
type tmp1 = IsNegative<0>; // Should be false
type tmp2 = IsNegative<1>; // Should be false
type tmp3 = IsNegative<-1>; // Should be true
type tmp4 = IsNegative<100>; // Should be false
type tmp5 = IsNegative<-100>; // Should be true
type tmp6 = IsNegative<0.5>; // Should be false
type tmp7 = IsNegative<-0.5>; // Should be true

// Unit tests for IsZero
type tmp8 = IsZero<0>; // Should be true
type tmp9 = IsZero<1>; // Should be false
type tmp10 = IsZero<-1>; // Should be false
type tmp11 = IsZero<0.0>; // Should be true
type tmp12 = IsZero<100>; // Should be false

// Unit tests for Sign
type tmp13 = Sign<0>; // Should be 0
type tmp14 = Sign<1>; // Should be 1
type tmp15 = Sign<-1>; // Should be -1
type tmp16 = Sign<100>; // Should be 1
type tmp17 = Sign<-100>; // Should be -1
type tmp18 = Sign<0.5>; // Should be 1
type tmp19 = Sign<-0.5>; // Should be -1

// Unit tests for Trunc
type tmp20 = Trunc<0>; // Should be 0
type tmp21 = Trunc<1.7>; // Should be 1
type tmp22 = Trunc<-1.7>; // Should be -2
type tmp23 = Trunc<0.2>; // Should be 0
type tmp24 = Trunc<-0.2>; // Should be -1
type tmp25 = Trunc<100>; // Should be 100
type tmp26 = Trunc<-100>; // Should be -100

// Unit tests for Mod
type tmp27 = Mod<10, 3>; // Should be 1
type tmp28 = Mod<10, 4>; // Should be 2
type tmp29 = Mod<0, 5>; // Should be 0
type tmp30 = Mod<-10, 3>; // Should be -1
type tmp31 = Mod<7, 7>; // Should be 0
type tmp32 = Mod<8, 3>; // Should be 2
type tmp33 = Mod<-8, 3>; // Should be -2
type tmp34 = Mod<10, 0>; // Should be never

// Unit tests for Add10
type tmp35 = Add10<20>; // Should be 30
type tmp36 = Add10<0>; // Should be 10
type tmp37 = Add10<-5>; // Should be 5
type tmp38 = Add10<100>; // Should be 110

// Unit tests for Add with union types
type tmp39 = Add<1 | 10, 2 | 20>; // Should be 3 | 12 | 21 | 30




