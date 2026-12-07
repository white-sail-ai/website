// Module 2 lab logic: a limit order book with price-time priority. Pure functions and plain data,
// no React: the component holds a BookState and replaces it with what these functions return, so
// every result is reproducible. Prices are whole cents (integers), so sums and comparisons are exact.

export type Side = "buy" | "sell";
export type OrderType = "market" | "limit";
/** Who placed an order: the learner, the simulated crowd, or the optional market maker. */
export type Owner = "you" | "other" | "mm";
export type Depth = "deep" | "thin";

export type Order = { id: number; side: Side; price: number; size: number; owner: Owner; seq: number };
export type Trade = { id: number; price: number; size: number; aggressor: Side; taker: Owner; maker: Owner };
export type Account = { position: number; cash: number };

export type BookState = {
  /** Best (highest) price first; at the same price, earliest first. */
  bids: Order[];
  /** Best (lowest) price first; at the same price, earliest first. */
  asks: Order[];
  /** Newest last; capped at TAPE_LENGTH. */
  trades: Trade[];
  /** Next order or trade id; also the time stamp that sets queue priority. */
  seq: number;
  /** State of the seeded random generator that drives the other traders. */
  rng: number;
  ref: number;
  depth: Depth;
  mm: boolean;
  you: Account;
  maker: Account;
};

export type OrderRequest = { side: Side; type: OrderType; size: number; price?: number; owner: Owner };

export type Fill = { price: number; size: number; maker: Owner };

export type Execution = {
  request: OrderRequest;
  fills: Fill[];
  filled: number;
  /** Average fill price in cents (fractional), null if nothing filled. */
  avgPrice: number | null;
  /** Worst price reached, in cents. */
  worstPrice: number | null;
  /** Limit order shares left resting in the book. */
  rested: number;
  /** Market order shares that found nothing to trade against. */
  cancelled: number;
  /** Shares ahead of the resting part at its price, at the moment it joined the queue. */
  queueAhead: number;
  before: Quote;
};

export type Quote = { bestBid: number | null; bestAsk: number | null; mid: number | null };

export type Costs = {
  /** Per share, in cents, positive = a cost to the order. */
  vsMid: number;
  vsBest: number;
  halfSpread: number;
  /** As a fraction of the mid (multiply by 10,000 for basis points). */
  vsMidFrac: number;
  /** Totals over the filled shares, in cents. */
  totalVsMid: number;
  totalHalfSpread: number;
  totalWalk: number;
  levels: number;
};

export const TAPE_LENGTH = 60;

/** How each book is built: price step between levels, distance from the reference to the best quote, and order sizes. */
export type Profile = {
  /** Cents between price levels. */
  step: number;
  /** Cents from the reference price to the best bid and best ask. */
  half: number;
  levels: number;
  /** Orders per level, and their size in lots of 100 shares at level i. */
  orders: [number, number];
  lots: (level: number) => [number, number];
  /** Other traders' order sizes, in lots of 100. */
  flowMarket: [number, number];
  flowLimit: [number, number];
  mmSize: number;
};

export const PROFILES: Record<Depth, Profile> = {
  // Many orders at every cent, more size further from the top: a heavily traded large company.
  deep: { step: 1, half: 1, levels: 16, orders: [1, 3], lots: (i) => [1, 3 + Math.floor(i / 3)], flowMarket: [1, 4], flowLimit: [1, 5], mmSize: 500 },
  // One small order every five cents: a small, rarely traded company.
  thin: { step: 5, half: 5, levels: 16, orders: [1, 1], lots: () => [1, 3], flowMarket: [1, 2], flowLimit: [1, 2], mmSize: 200 },
};

const SEEDS: Record<Depth, number> = { deep: 20261, thin: 20262 };

// ----- Random numbers: mulberry32, with its state carried in BookState -----

/** One step of mulberry32: a number in [0, 1) and the next state. */
export function rand(state: number): [number, number] {
  const a = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, a];
}

/** A tiny cursor over the generator, so building and simulating read naturally. */
function cursor(state: number) {
  let s = state;
  return {
    next() {
      const [v, n] = rand(s);
      s = n;
      return v;
    },
    int(lo: number, hi: number) {
      return lo + Math.floor(this.next() * (hi - lo + 1));
    },
    get state() {
      return s;
    },
  };
}

// ----- Building and reading the book -----

function byPriority(side: Side) {
  return (a: Order, b: Order) => (side === "buy" ? b.price - a.price : a.price - b.price) || a.seq - b.seq;
}

/** A fresh book around `ref` (cents), the same every time for the same inputs. */
export function seedBook(ref: number, depth: Depth, mm = false): BookState {
  const p = PROFILES[depth];
  const r = cursor(SEEDS[depth]);
  const bids: Order[] = [];
  const asks: Order[] = [];
  let seq = 1;
  for (let i = 0; i < p.levels; i++) {
    for (const side of ["sell", "buy"] as Side[]) {
      const price = side === "buy" ? ref - p.half - i * p.step : ref + p.half + i * p.step;
      if (price < 1) continue;
      const n = r.int(p.orders[0], p.orders[1]);
      const [lo, hi] = p.lots(i);
      for (let k = 0; k < n; k++) (side === "buy" ? bids : asks).push({ id: seq, side, price, size: 100 * r.int(lo, hi), owner: "other", seq: seq++ });
    }
  }
  const state: BookState = {
    bids: bids.sort(byPriority("buy")),
    asks: asks.sort(byPriority("sell")),
    trades: [],
    seq,
    rng: r.state,
    ref,
    depth,
    mm,
    you: { position: 0, cash: 0 },
    maker: { position: 0, cash: 0 },
  };
  return mm ? requote(state) : state;
}

export function quote(s: Pick<BookState, "bids" | "asks">): Quote {
  const bestBid = s.bids[0]?.price ?? null;
  const bestAsk = s.asks[0]?.price ?? null;
  return { bestBid, bestAsk, mid: bestBid !== null && bestAsk !== null ? (bestBid + bestAsk) / 2 : null };
}

export function lastPrice(s: BookState): number | null {
  return s.trades[s.trades.length - 1]?.price ?? null;
}

/** The mid if both sides have orders; otherwise the last trade, the one best quote, or the reference. */
export function fairPrice(s: BookState): number {
  const q = quote(s);
  return q.mid ?? lastPrice(s) ?? q.bestBid ?? q.bestAsk ?? s.ref;
}

export type Level = { price: number; size: number; yours: number; orders: number; cum: number };

/** The first `n` price levels of one side, aggregated, with cumulative size from the best price out. */
export function levels(list: Order[], n: number): Level[] {
  const out: Level[] = [];
  for (const o of list) {
    const last = out[out.length - 1];
    if (last && last.price === o.price) {
      last.size += o.size;
      last.orders += 1;
      if (o.owner === "you") last.yours += o.size;
    } else {
      if (out.length === n) break;
      out.push({ price: o.price, size: o.size, orders: 1, yours: o.owner === "you" ? o.size : 0, cum: 0 });
    }
  }
  let cum = 0;
  for (const l of out) l.cum = cum += l.size;
  return out;
}

export function totalSize(list: Order[]) {
  return list.reduce((a, o) => a + o.size, 0);
}

/** Shares that will trade before this resting order does: everything at its price that arrived earlier. */
export function sharesAhead(s: BookState, id: number): number {
  const all = [...s.bids, ...s.asks];
  const me = all.find((o) => o.id === id);
  if (!me) return 0;
  return all.filter((o) => o.side === me.side && o.price === me.price && o.seq < me.seq).reduce((a, o) => a + o.size, 0);
}

// ----- Matching -----

/**
 * Crosses an incoming order against the opposite side of the book at the resting orders' prices,
 * best price first and, at each price, oldest first. Returns the fills and what is left of that side.
 */
function cross(opposite: Order[], req: OrderRequest): { fills: Fill[]; remaining: Order[]; left: number; makers: { order: Order; size: number }[] } {
  let left = req.size;
  const fills: Fill[] = [];
  const makers: { order: Order; size: number }[] = [];
  const remaining: Order[] = [];
  for (const o of opposite) {
    const crosses = req.type === "market" || req.price === undefined || (req.side === "buy" ? o.price <= req.price : o.price >= req.price);
    if (left === 0 || !crosses) {
      remaining.push(o);
      continue;
    }
    const size = Math.min(left, o.size);
    left -= size;
    fills.push({ price: o.price, size, maker: o.owner });
    makers.push({ order: o, size });
    if (size < o.size) remaining.push({ ...o, size: o.size - size });
  }
  return { fills, remaining, left, makers };
}

function summarize(req: OrderRequest, fills: Fill[], before: Quote) {
  const filled = fills.reduce((a, f) => a + f.size, 0);
  const notional = fills.reduce((a, f) => a + f.size * f.price, 0);
  return {
    filled,
    avgPrice: filled ? notional / filled : null,
    worstPrice: fills.length ? fills[fills.length - 1].price : null,
    before,
    request: req,
    fills,
  };
}

function settle(acct: Account, side: Side, price: number, size: number): Account {
  const sign = side === "buy" ? 1 : -1;
  return { position: acct.position + sign * size, cash: acct.cash - sign * price * size };
}

/** What an order would do right now, without changing anything. */
export function preview(s: BookState, req: OrderRequest): Execution {
  return execute(s, req).execution;
}

/** Sends one order: it trades against the book, and a limit order's remainder rests in it. */
export function execute(s: BookState, req: OrderRequest): { state: BookState; execution: Execution } {
  const before = quote(s);
  const size = Math.max(0, Math.floor(req.size));
  const clean: OrderRequest = { ...req, size };
  const opposite = req.side === "buy" ? s.asks : s.bids;
  const { fills, remaining, left, makers } = cross(opposite, clean);
  const id = s.seq;

  let you = s.you;
  let maker = s.maker;
  const trades: Trade[] = [...s.trades];
  let seq = s.seq + 1;
  makers.forEach(({ order, size: q }) => {
    trades.push({ id: seq++, price: order.price, size: q, aggressor: req.side, taker: req.owner, maker: order.owner });
    const makerSide: Side = req.side === "buy" ? "sell" : "buy";
    for (const [who, side] of [
      [req.owner, req.side],
      [order.owner, makerSide],
    ] as [Owner, Side][]) {
      if (who === "you") you = settle(you, side, order.price, q);
      if (who === "mm") maker = settle(maker, side, order.price, q);
    }
  });

  let rested = 0;
  let queueAhead = 0;
  let own = req.side === "buy" ? s.bids : s.asks;
  if (left > 0 && req.type === "limit" && req.price !== undefined && req.price >= 1) {
    rested = left;
    queueAhead = own.filter((o) => o.price === req.price).reduce((a, o) => a + o.size, 0);
    own = [...own, { id, side: req.side, price: req.price, size: left, owner: req.owner, seq: id }].sort(byPriority(req.side));
  }

  const state: BookState = {
    ...s,
    bids: req.side === "buy" ? own : remaining,
    asks: req.side === "buy" ? remaining : own,
    trades: trades.slice(-TAPE_LENGTH),
    seq,
    you,
    maker,
  };
  return {
    state,
    execution: { ...summarize(clean, fills, before), rested, cancelled: req.type === "market" ? left : 0, queueAhead },
  };
}

/** Slippage of an execution against the quote just before it. Positive numbers are costs. */
export function costs(e: Execution): Costs | null {
  const { mid, bestBid, bestAsk } = e.before;
  if (e.avgPrice === null || mid === null || bestBid === null || bestAsk === null) return null;
  const buy = e.request.side === "buy";
  const best = buy ? bestAsk : bestBid;
  const vsMid = buy ? e.avgPrice - mid : mid - e.avgPrice;
  const vsBest = buy ? e.avgPrice - best : best - e.avgPrice;
  const halfSpread = buy ? best - mid : mid - best;
  return {
    vsMid,
    vsBest,
    halfSpread,
    vsMidFrac: vsMid / mid,
    totalVsMid: vsMid * e.filled,
    totalHalfSpread: halfSpread * e.filled,
    totalWalk: vsBest * e.filled,
    levels: new Set(e.fills.map((f) => f.price)).size,
  };
}

// ----- The market maker -----

/** Pulls the market maker's quotes and, if it is on, posts fresh ones a half-spread either side of the mid. */
export function requote(s: BookState): BookState {
  const bids = s.bids.filter((o) => o.owner !== "mm");
  const asks = s.asks.filter((o) => o.owner !== "mm");
  const base: BookState = { ...s, bids, asks };
  if (!s.mm) return base;
  const p = PROFILES[s.depth];
  const fair = fairPrice(base);
  const q = quote(base);
  let bid = Math.floor(fair - p.half);
  let ask = Math.ceil(fair + p.half);
  // Never cross the book: a quote that would trade at once isn't a quote.
  if (q.bestAsk !== null) bid = Math.min(bid, q.bestAsk - 1);
  if (q.bestBid !== null) ask = Math.max(ask, q.bestBid + 1);
  let seq = s.seq;
  const out: BookState = { ...base };
  if (bid >= 1) out.bids = [...bids, { id: seq, side: "buy" as Side, price: bid, size: p.mmSize, owner: "mm" as Owner, seq: seq++ }].sort(byPriority("buy"));
  out.asks = [...asks, { id: seq, side: "sell" as Side, price: ask, size: p.mmSize, owner: "mm" as Owner, seq: seq++ }].sort(byPriority("sell"));
  out.seq = seq;
  return out;
}

export function setMarketMaker(s: BookState, on: boolean): BookState {
  return requote({ ...s, mm: on });
}

/** The learner's order: trade, rest, then let the market maker (if on) requote. */
export function place(s: BookState, req: OrderRequest): { state: BookState; execution: Execution } {
  const r = execute(s, req);
  return { state: r.execution.filled > 0 && s.mm ? requote(r.state) : r.state, execution: r.execution };
}

export function cancel(s: BookState, id: number): BookState {
  return { ...s, bids: s.bids.filter((o) => o.id !== id), asks: s.asks.filter((o) => o.id !== id) };
}

// ----- Other traders -----

export type FlowReport = { orders: number; trades: number; cancels: number; yourFills: { side: Side; price: number; size: number }[] };

/**
 * `n` orders from other traders, drawn from the book's seeded generator: about a third are market
 * orders; the rest are limit orders near the mid, a few of them marketable. Before each order, with
 * probability 0.35, another trader cancels one of their resting orders, so the book neither drains
 * nor piles up.
 */
export function simulate(s: BookState, n: number): { state: BookState; report: FlowReport } {
  const p = PROFILES[s.depth];
  let state = s;
  let trades = 0;
  let cancels = 0;
  const before = new Map([...s.bids, ...s.asks].filter((o) => o.owner === "you").map((o) => [o.id, o]));
  for (let i = 0; i < n; i++) {
    const r = cursor(state.rng);
    if (r.next() < 0.35) {
      const others = [...state.bids, ...state.asks].filter((o) => o.owner === "other");
      if (others.length) {
        state = cancel(state, others[r.int(0, others.length - 1)].id);
        cancels++;
      }
    }
    const market = r.next() < 0.35;
    const side: Side = r.next() < 0.5 ? "buy" : "sell";
    const [lo, hi] = market ? p.flowMarket : p.flowLimit;
    const size = 100 * r.int(lo, hi);
    // Levels from the near side of the spread: -1 improves the best quote, 0 joins it, more is deeper.
    const k = [-1, 0, 0, 1, 1, 2, 3][r.int(0, 6)];
    const fair = fairPrice(state);
    const price = side === "buy" ? Math.floor(fair - p.half) - k * p.step : Math.ceil(fair + p.half) + k * p.step;
    state = { ...state, rng: r.state };
    const res = execute(state, { side, type: market ? "market" : "limit", size, price: Math.max(1, price), owner: "other" });
    trades += res.execution.fills.length;
    state = res.execution.filled > 0 && state.mm ? requote(res.state) : res.state;
  }
  // Your fills: compare your resting orders before and after.
  const after = new Map([...state.bids, ...state.asks].filter((o) => o.owner === "you").map((o) => [o.id, o]));
  const yourFills = [...before.values()]
    .map((o) => ({ side: o.side, price: o.price, size: o.size - (after.get(o.id)?.size ?? 0) }))
    .filter((f) => f.size > 0);
  return { state, report: { orders: n, trades, cancels, yourFills } };
}

/** Marked at the mid (or the fair price when a side is empty): what the position is worth before any exit cost. */
export function markToMarket(s: BookState, a: Account): number {
  return a.cash + a.position * fairPrice(s);
}
