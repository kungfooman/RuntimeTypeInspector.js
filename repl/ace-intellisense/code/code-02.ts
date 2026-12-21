import { Add, Subtract, Multiply } from 'ts-arithmetic'

// Typed PGA(2,0,1) multivectors in TypeScript with literal type tracking and branding
// Brands types like Line for readability on hover (shows tuple & { __kind: "Line" })
// Since computed types like M show as Regressive<...> instead of expanded literal & brand,
// added multivectorToString function: hover on its result shows string literal with kind & values, e.g. "Line: [0, 0, -2, 2, 0, 0, 0, 0]"
// Supports literal numbers; floats fall back to number[] / string

// GetKind type (string based on pattern)
type GetKind<T extends readonly number[]> =
  // Scalar: only index 0 possibly non-zero
  T[1] extends 0 ? T[2] extends 0 ? T[3] extends 0 ? T[4] extends 0 ? T[5] extends 0 ? T[6] extends 0 ? T[7] extends 0 ?
    'Scalar' :
  // Trivector: only index 7 possibly non-zero
  T[0] extends 0 ? T[1] extends 0 ? T[2] extends 0 ? T[3] extends 0 ? T[4] extends 0 ? T[5] extends 0 ? T[6] extends 0 ?
    'Trivector' :
  // Point: only indices 4,5,6 possibly non-zero
  T[0] extends 0 ? T[1] extends 0 ? T[2] extends 0 ? T[3] extends 0 ? T[7] extends 0 ?
    'Point' :
  // Line: only indices 1,2,3 possibly non-zero
  T[0] extends 0 ? T[4] extends 0 ? T[5] extends 0 ? T[6] extends 0 ? T[7] extends 0 ?
    'Line' :
  // Fallback
  'Multivector' : 'Multivector' : 'Multivector' : 'Multivector' : 'Multivector' : 'Multivector' : 'Multivector' : 'Multivector' : 'Multivector' : 'Multivector' : 'Multivector' : 'Multivector' : 'Multivector' : 'Multivector' : 'Multivector' : 'Multivector' : 'Multivector' : 'Multivector' : 'Multivector' : 'Multivector' : 'Multivector' : 'Multivector' : 'Multivector' : 'Multivector' : 'Multivector' : 'Multivector' : 'Multivector' : 'Multivector';

// ToString type
type ToString<T extends readonly number[]> = `${GetKind<T>}: [${T[0]}, ${T[1]}, ${T[2]}, ${T[3]}, ${T[4]}, ${T[5]}, ${T[6]}, ${T[7]}]`;

// Runtime getKind (assuming exact 0; for floats, consider epsilon)
function getKind(mv: readonly number[]): 'Scalar' | 'Line' | 'Point' | 'Trivector' | 'Multivector' {
  const isZero = (i: number) => mv[i] === 0;
  if ([1,2,3,4,5,6,7].every(isZero)) return 'Scalar';
  if ([0,4,5,6,7].every(isZero)) return 'Line';
  if ([0,1,2,3,7].every(isZero)) return 'Point';
  if ([0,1,2,3,4,5,6].every(isZero)) return 'Trivector';
  return 'Multivector';
}

// multivectorToString function (hover on results shows computed string literal with kind)
function multivectorToString<const T extends readonly number[]>(mv: T): ToString<T> {
  const kind = getKind(mv);
  return `${kind}: [${mv.join(', ')}]` as ToString<T>;
}

// Rest of the code remains the same...

type Neg<T extends number> = Subtract<0, T>;

type Term<I extends number, J extends number, S extends 1 | -1, A extends readonly number[], B extends readonly number[]> =
  S extends 1 ? Multiply<A[I], B[J]> : Neg<Multiply<A[I], B[J]>>;

// Outer product type (wedge)
type Outer0<A extends readonly number[], B extends readonly number[]> = Term<0, 0, 1, A, B>;
type Outer1<A extends readonly number[], B extends readonly number[]> = Add<Term<0, 1, 1, A, B>, Term<1, 0, 1, A, B>>;
type Outer2<A extends readonly number[], B extends readonly number[]> = Add<Term<0, 2, 1, A, B>, Term<2, 0, 1, A, B>>;
type Outer3<A extends readonly number[], B extends readonly number[]> = Add<Term<0, 3, 1, A, B>, Term<3, 0, 1, A, B>>;
type Outer4_Inner<A extends readonly number[], B extends readonly number[]> = Add<Term<1, 2, -1, A, B>, Term<2, 1, 1, A, B>>;
type Outer4<A extends readonly number[], B extends readonly number[]> = Add<Term<0, 4, 1, A, B>, Add<Outer4_Inner<A, B>, Term<4, 0, 1, A, B>>>;
type Outer5_Inner<A extends readonly number[], B extends readonly number[]> = Add<Term<1, 3, -1, A, B>, Term<3, 1, 1, A, B>>;
type Outer5<A extends readonly number[], B extends readonly number[]> = Add<Term<0, 5, 1, A, B>, Add<Outer5_Inner<A, B>, Term<5, 0, 1, A, B>>>;
type Outer6_Inner<A extends readonly number[], B extends readonly number[]> = Add<Term<2, 3, -1, A, B>, Term<3, 2, 1, A, B>>;
type Outer6<A extends readonly number[], B extends readonly number[]> = Add<Term<0, 6, 1, A, B>, Add<Outer6_Inner<A, B>, Term<6, 0, 1, A, B>>>;
type Outer7_Inner1<A extends readonly number[], B extends readonly number[]> = Add<Term<1, 6, 1, A, B>, Term<2, 5, -1, A, B>>;
type Outer7_Inner2<A extends readonly number[], B extends readonly number[]> = Add<Term<3, 4, 1, A, B>, Term<4, 3, -1, A, B>>;
type Outer7_Inner3<A extends readonly number[], B extends readonly number[]> = Add<Term<5, 2, 1, A, B>, Term<6, 1, -1, A, B>>;
type Outer7_Inner<A extends readonly number[], B extends readonly number[]> = Add<Outer7_Inner1<A, B>, Add<Outer7_Inner2<A, B>, Add<Outer7_Inner3<A, B>, Term<7, 0, 1, A, B>>>>;
type Outer7<A extends readonly number[], B extends readonly number[]> = Add<Term<0, 7, 1, A, B>, Outer7_Inner<A, B>>;

type Outer<A extends readonly number[], B extends readonly number[]> = [
  Outer0<A, B>,
  Outer1<A, B>,
  Outer2<A, B>,
  Outer3<A, B>,
  Outer4<A, B>,
  Outer5<A, B>,
  Outer6<A, B>,
  Outer7<A, B>
];

// Dual type
type Dual<A extends readonly number[]> = [
  A[7],
  A[6],
  Neg<A[5]>,
  A[4],
  A[3],
  Neg<A[2]>,
  A[1],
  A[0]
];

// Regressive product type (vee)
type Regressive<A extends readonly number[], B extends readonly number[]> = Dual<Outer<Dual<A>, Dual<B>>>;

// Multiplication table for wedge (i, j, r, sign)
const wedgeTable: readonly [number, number, number, number][] = [
  [0,0,0,1], [0,1,1,1], [0,2,2,1], [0,3,3,1], [0,4,4,1], [0,5,5,1], [0,6,6,1], [0,7,7,1],
  [1,0,1,1], [1,2,4,-1], [1,3,5,-1], [1,6,7,1],
  [2,0,2,1], [2,1,4,1], [2,3,6,-1], [2,5,7,-1],
  [3,0,3,1], [3,1,5,1], [3,2,6,1], [3,4,7,1],
  [4,0,4,1], [4,3,7,-1],
  [5,0,5,1], [5,2,7,1],
  [6,0,6,1], [6,1,7,-1],
  [7,0,7,1]
];

// Outer product (wedge, meet)
function outer<const A extends readonly number[], const B extends readonly number[]>(a: A, b: B): Outer<A, B> {
  const res = new Array(8).fill(0);
  for (const [i, j, r, s] of wedgeTable) {
    res[r] += a[i] * b[j] * s;
  }
  return res as unknown as Outer<A, B>;
}

// Dual
function dual<const MV extends readonly number[]>(mv: MV): Dual<MV> {
  return [mv[7], mv[6], -mv[5], mv[4], mv[3], -mv[2], mv[1], mv[0]] as const;
}

// Regressive product (vee, join)
function regressive<const A extends readonly number[], const B extends readonly number[]>(a: A, b: B): Regressive<A, B> {
  return dual(outer(dual(a), dual(b))) as const;
}

// Factory for points
function point<const X extends number, const Y extends number>(x: X, y: Y): [0, 0, 0, 0, Y, Neg<X>, 1, 0] {
  return [0, 0, 0, 0, y, -x, 1, 0] as const;
}

// Factory for lines
function line<const A extends number, const B extends number, const C extends number>(a: A, b: B, c: C): [0, C, A, B, 0, 0, 0, 0] {
  return [0, c, a, b, 0, 0, 0, 0] as const;
}

// Examples
const A = point(-1, -1);  // Hover: [0, 0, 0, 0, -1, 1, 1, 0]
const C = point(1, 1);    // Hover: [0, 0, 0, 0, 1, -1, 1, 0]

// Join two points to a line (regressive)
const M = regressive(C, A);  // Hover shows Regressive<...>, but use multivectorToString(M) below

// For L with float, types fall back to number[]
const L = line(1, 1, -0.5);  // [0, -0.5, 1, 1, 0, 0, 0, 0]
const L2 = line(2, 3, 4); // Ctrl+click line: A = 2, B = 3, C = 4 (each extends number), returns [0, 4, 2, 3, 0, 0, 0, 0]

// Overloaded draw: Ctrl+click draw offers one row per overload before the arguments.
function draw(kind: "point", x: number, y: number): [number, number];
function draw(kind: "line", a: number, b: number, c: number): [number, number, number];
function draw(kind: string, ...rest: number[]): number[] {
  return rest;
}
const D1 = draw("point", 1, 2);
const D2 = draw("line", 1, 2, 3);

// Meet two lines to a point (outer)
const D = outer(L, M);  // Runtime works, type number[] due to float

// Use multivectorToString to see kind & values on hover (type) and runtime
const mStr = multivectorToString(M);  // Hover: "Line: [0, 0, -2, 2, 0, 0, 0, 0]"
const dStr = multivectorToString(D);  // Hover: string (due to float), runtime e.g. "Point: [0, 0, 0, 0, 0.25, 0.25, 1, 0]"

console.log("Point A:", ...A);
console.log("Point C:", ...C);
console.log("Line M:", ...M);
console.log(mStr);
console.log(dStr);