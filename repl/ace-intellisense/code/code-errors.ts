// Intentional errors live here so the clean demos stay green: every red
// squiggle below is on purpose, and the Type Explorer names the offender.
// Factory for lines
function line<const A extends number, const B extends number, const C extends number>(a: A, b: B, c: C): [0, C, A, B, 0, 0, 0, 0] {
  return [0, c, a, b, 0, 0, 0, 0] as const;
}
// Ctrl+click line: the call dig flags argument b in red, B expects number.
const Bad = line(1, "two", 3);
// Plain mismatch for the type dig: hovering BadNumber shows string vs number.
const BadNumber: number = "not a number";
