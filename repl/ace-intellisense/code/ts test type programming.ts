type A_Multiply<M extends number, N extends number> = 
  M extends 0 ? 0 :
  N extends 0 ? 0 :
  `${M} * ${N}`;

type B_Multiply<M extends number, N extends number> = 
  0 extends M | N ? 0 :
  `${M} * ${N}`;

type C_Multiply<M extends number, N extends number> = 
  [M, N] extends [0, number] | [number, 0] ? 0 :
  `${M} * ${N}`;

type D_Multiply<M extends number, N extends number> = 
  M extends 0 ? 0 :
  N extends 0 ? 0 :
  number extends M ? number :
  number extends N ? number :
  `${M} * ${N}`;

type E_Multiply<M extends number, N extends number> = 
  [M, N] extends [0, any] ? 0 :
  [M, N] extends [any, 0] ? 0 :
  number extends M | N ? number :
  `${M} * ${N}`;

type F_Multiply<M extends number, N extends number> = 
  N extends 0 ? 0 :
  M extends 0 ? 0 :
  number extends M ? number :
  number extends N ? number :
  `${M} * ${N}`;

type G_Multiply<M extends number, N extends number> = 
  [M, N] extends [any, 0] | [0, any] ? 0 :
  number extends M ? number :
  number extends N ? number :
  `${M} * ${N}`;

type H_Multiply<M extends number, N extends number> = 
  [M, N] extends [any, 0] | [0, any] ? 0 :
  `${M} * ${N}`;

type I_Multiply<M extends number, N extends number> = 
  [M, N] extends [any, 0] | [0, any] ? 0 :
  [M, N] extends [number, number] ? number :
  `${M} * ${N}`;

type A_ZeroOk1<T extends number>     = A_Multiply<0, 1>; // Type: 0
type A_ZeroOk2<T extends number>     = A_Multiply<1, 0>; // Type: 0
type A_ZeroStrange<T extends number> = A_Multiply<T, 0>; // Type: T extends 0 ? 0 : 0

type B_ZeroOk1<T extends number>     = B_Multiply<0, 1>; // Type: 0
type B_ZeroOk2<T extends number>     = B_Multiply<1, 0>; // Type: 0
type B_ZeroStrange<T extends number> = B_Multiply<T, 0>; // Type: 0 extends 0 | T ? 0 : `${T} * 0`

type C_ZeroOk1<T extends number>     = C_Multiply<0, 1>; // Type: 0
type C_ZeroOk2<T extends number>     = C_Multiply<1, 0>; // Type: 0
type C_ZeroStrange<T extends number> = C_Multiply<T, 0>; // Type: [T, 0] extends [0, number] | [number, 0] ? 0 : `${T} * 0`

type D_ZeroOk1<T extends number>     = D_Multiply<0, 1>; // Type: 0
type D_ZeroOk2<T extends number>     = D_Multiply<1, 0>; // Type: 0
type D_ZeroStrange<T extends number> = D_Multiply<T, 0>; // Type: T extends 0 ? 0 : 0

type E_ZeroOk1<T extends number>     = E_Multiply<0, 1>; // Type: 0
type E_ZeroOk2<T extends number>     = E_Multiply<1, 0>; // Type: 0
type E_ZeroStrange1<T extends number> = E_Multiply<T, 0>; // Type: [T, 0] extends [0, any] ? 0 : [T, 0] extends [any, 0] ? 0 : number extends 0 | T ? 0 | T : `${T} * 0`
type E_ZeroStrange2<T extends number> = E_Multiply<0, T>; // Type: [0, T] extends [0, any] ? 0 : [0, T] extends [any, 0] ? 0 : number extends 0 | T ? 0 | T : `0 * ${T}`

type F_ZeroOk1<T extends number>     = F_Multiply<0, 1>; // Type: 0
type F_ZeroOk2<T extends number>     = F_Multiply<1, 0>; // Type: 0
type F_ZeroStrange1<T extends number> = F_Multiply<T, 0>; // Type: 0
type F_ZeroStrange2<T extends number> = F_Multiply<0, T>; // Type: T extends 0 ? 0 : 0

type G_0<T extends number> = G_Multiply<2, 2          >; // Type: "2 * 2"
type G_1<T extends number> = G_Multiply<0, 1          >; // Type: 0
type G_2<T extends number> = G_Multiply<1, 0          >; // Type: 0
type G_3<T extends number> = G_Multiply<T, 0          >; // Type: 0
type G_4<T extends number> = G_Multiply<0, T          >; // Type: 0
type G_5<T extends number> = G_Multiply<0, number     >; // Type: 0
type G_6<T extends number> = G_Multiply<number, 0     >; // Type: 0
type G_7<T extends number> = G_Multiply<number, number>; // Type: number

type H_0<T extends number> = H_Multiply<2, 2          >; // Type: "2 * 2"
type H_1<T extends number> = H_Multiply<0, 1          >; // Type: 0
type H_2<T extends number> = H_Multiply<1, 0          >; // Type: 0
type H_3<T extends number> = H_Multiply<T, 0          >; // Type: 0
type H_4<T extends number> = H_Multiply<0, T          >; // Type: 0
type H_5<T extends number> = H_Multiply<0, number     >; // Type: 0
type H_6<T extends number> = H_Multiply<number, 0     >; // Type: 0
type H_7<T extends number> = H_Multiply<number, number>; // Type: `${number} * ${number}`
// 8
type H_9                   = H_Multiply<1|2, 1        >; // Type: number
type H_10                  = H_Multiply<1|2, 10|20    >; // Type: number

type I_0                   = I_Multiply<0, 1          >; // Type: 0
type I_1                   = I_Multiply<1, 0          >; // Type: 0
type I_2<T extends number> = I_Multiply<T, 0          >; // Type: 0
type I_3<T extends number> = I_Multiply<0, T          >; // Type: 0
type I_4                   = I_Multiply<0, number     >; // Type: 0
type I_5                   = I_Multiply<number, 0     >; // Type: 0
type I_6                   = I_Multiply<1|2, 0        >; // Type: 0
type I_7                   = I_Multiply<2, 2          >; // Type: number
type I_8                   = I_Multiply<number, number>; // Type: number
type I_9                   = I_Multiply<1|2, 1        >; // Type: number
type I_10                  = I_Multiply<1|2, 10|20    >; // Type: number
type I = [I_0, I_1, I_2<1>, I_3<1>, I_4, I_5, I_6, I_7, I_8, I_9, I_10];

