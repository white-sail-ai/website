// A small, safe arithmetic evaluator for worked examples and charts. Lessons write
// <Calc expr="grossProfit.FY2026 / revenue.FY2026" fmt="pct" />, so derived figures are computed from
// the data files instead of being typed into prose.
//
// Grammar: numbers (1, 0.05, 1e9, 5%), names (letters, digits, _ and dots: revenue.iphone.FY2026),
// + - * / ^, unary minus, parentheses, and the functions below. No property access, no strings,
// nothing that can reach JavaScript. Names resolve through a lookup function; a null value (a figure
// still marked VERIFY) makes the whole result null.

export type Lookup = (name: string) => number | null | undefined;

const FUNCTIONS: Record<string, (...args: number[]) => number> = {
  min: Math.min,
  max: Math.max,
  abs: Math.abs,
  sqrt: Math.sqrt,
  exp: Math.exp,
  ln: Math.log,
  log10: Math.log10,
  pow: Math.pow,
  round: Math.round,
  floor: Math.floor,
  ceil: Math.ceil,
  // Standard normal CDF, for Black-Scholes in charts and examples.
  N: normCdf,
  // Standard normal density.
  phi: (x: number) => Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI),
};

type Token = { type: "num"; value: number } | { type: "name"; value: string } | { type: "op"; value: string };

const NAME = /^[A-Za-z_][A-Za-z0-9_.]*/;
const NUMBER = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?%?/i;

export function tokenize(src: string): Token[] {
  const tokens: Token[] = [];
  let s = src.trim();
  while (s.length) {
    const ws = s.match(/^\s+/);
    if (ws) {
      s = s.slice(ws[0].length);
      continue;
    }
    const num = s.match(NUMBER);
    if (num) {
      const text = num[0];
      const value = text.endsWith("%") ? Number(text.slice(0, -1)) / 100 : Number(text);
      tokens.push({ type: "num", value });
      s = s.slice(text.length);
      continue;
    }
    const name = s.match(NAME);
    if (name) {
      tokens.push({ type: "name", value: name[0] });
      s = s.slice(name[0].length);
      continue;
    }
    if ("+-*/^(),".includes(s[0])) {
      tokens.push({ type: "op", value: s[0] });
      s = s.slice(1);
      continue;
    }
    throw new Error(`Unexpected "${s[0]}" in expression: ${src}`);
  }
  return tokens;
}

/** Constants the evaluator knows, which are not figure keys. */
const CONSTANTS = new Set(["pi", "e"]);

/** Every name an expression refers to (excluding functions and constants), for validation. */
export function namesIn(src: string): string[] {
  const tokens = tokenize(src);
  return tokens
    .filter((t, i) => t.type === "name" && !(tokens[i + 1]?.type === "op" && tokens[i + 1].value === "("))
    .map((t) => t.value as string)
    .filter((n) => !CONSTANTS.has(n));
}

/**
 * Evaluates an expression. `vars` take precedence over `lookup`, so charts can bind x. Returns null
 * if any referenced value is null (still to be verified).
 */
export function evaluate(src: string, lookup: Lookup, vars: Record<string, number> = {}): number | null {
  const tokens = tokenize(src);
  let pos = 0;
  let missing = false;

  const peek = () => tokens[pos];
  const isOp = (v: string) => peek()?.type === "op" && peek().value === v;
  const expect = (v: string) => {
    if (!isOp(v)) throw new Error(`Expected "${v}" in expression: ${src}`);
    pos++;
  };

  // expr := term (('+'|'-') term)*
  function expr(): number {
    let v = term();
    while (isOp("+") || isOp("-")) {
      const op = tokens[pos++].value;
      const r = term();
      v = op === "+" ? v + r : v - r;
    }
    return v;
  }
  // term := unary (('*'|'/') unary)*
  function term(): number {
    let v = unary();
    while (isOp("*") || isOp("/")) {
      const op = tokens[pos++].value;
      const r = unary();
      v = op === "*" ? v * r : v / r;
    }
    return v;
  }
  // unary := '-' unary | power
  function unary(): number {
    if (isOp("-")) {
      pos++;
      return -unary();
    }
    if (isOp("+")) {
      pos++;
      return unary();
    }
    return power();
  }
  // power := atom ('^' unary)?   (right-associative)
  function power(): number {
    const base = atom();
    if (isOp("^")) {
      pos++;
      return Math.pow(base, unary());
    }
    return base;
  }
  function atom(): number {
    const t = tokens[pos++];
    if (!t) throw new Error(`Unexpected end of expression: ${src}`);
    if (t.type === "num") return t.value;
    if (t.type === "op" && t.value === "(") {
      const v = expr();
      expect(")");
      return v;
    }
    if (t.type === "name") {
      if (isOp("(")) {
        const fn = FUNCTIONS[t.value];
        if (!fn) throw new Error(`Unknown function "${t.value}" in expression: ${src}`);
        pos++;
        const args: number[] = [];
        if (!isOp(")")) {
          args.push(expr());
          while (isOp(",")) {
            pos++;
            args.push(expr());
          }
        }
        expect(")");
        return fn(...args);
      }
      if (t.value in vars) return vars[t.value];
      if (t.value === "pi") return Math.PI;
      if (t.value === "e") return Math.E;
      const v = lookup(t.value);
      if (v === undefined) throw new Error(`Unknown name "${t.value}" in expression: ${src}`);
      if (v === null) {
        missing = true;
        return NaN;
      }
      return v;
    }
    throw new Error(`Unexpected "${t.value}" in expression: ${src}`);
  }

  const value = expr();
  if (pos !== tokens.length) throw new Error(`Unexpected "${tokens[pos].value}" in expression: ${src}`);
  return missing ? null : value;
}

/** Standard normal CDF (Abramowitz and Stegun 7.1.26 via erf; error below 1.5e-7). */
export function normCdf(x: number): number {
  const t = 1 / (1 + 0.3275911 * Math.abs(x / Math.SQRT2));
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-(x * x) / 2);
  return x >= 0 ? 0.5 * (1 + y) : 0.5 * (1 - y);
}
