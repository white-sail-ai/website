"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import type { LabProps } from "../registry";
import { Choice, Controls, LabPanel, NumberInput, Readout, Readouts } from "../kit";
import { getFigure } from "@/lib/course/figures";
import { formatNumber } from "@/lib/course/format";
import lab from "../Lab.module.css";
import css from "./OrderBook.module.css";
import {
  cancel,
  costs,
  levels,
  markToMarket,
  place,
  preview,
  quote,
  seedBook,
  setMarketMaker,
  sharesAhead,
  simulate,
  type BookState,
  type Depth,
  type Execution,
  type Level,
  type OrderRequest,
  type OrderType,
  type Owner,
  type Side,
} from "./book";

// Module 2 lab: a limit order book for AAPL around an assumed price. The learner sends market and
// limit orders, previews what a market order would cost before sending it, and sees the spread,
// slippage against the mid and the best price, queue position (price-time priority) and the tape.
// Other traders and an optional market maker are simulated with a seeded generator, so the same
// clicks always give the same book. The matching logic lives in book.ts.

const SHOWN_LEVELS = 10;
const FLOW_ORDERS = 5;
// AAPL's share price is a VERIFY figure until someone fills it in; until then the book is built
// around an illustrative, editable price.
const KNOWN_PRICE = getFigure("market.sharePrice")?.value ?? null;
const DEFAULT_PRICE = KNOWN_PRICE !== null ? Math.round(KNOWN_PRICE * 100) / 100 : 250;

const whole = (v: number) => Math.abs(v - Math.round(v)) < 1e-6;
const price = (cents: number) => formatNumber(cents / 100, "usd-ps");
/** Averages and mids can fall between cents: show the fraction when there is one. */
const avg = (cents: number) => formatNumber(cents / 100, "usd-ps", "", whole(cents) ? 2 : whole(cents * 10) ? 3 : 4);
const perShare = avg;
const money = (cents: number) => formatNumber(cents / 100, "usd", "", 2);
const shares = (n: number) => formatNumber(n, "num");
const bps = (frac: number) => formatNumber(frac, "bps", "", 2);
const WHO: Record<Owner, string> = { you: "You", other: "Another trader", mm: "Market maker" };
const verb = (side: Side) => (side === "buy" ? "buy" : "sell");

/** What an order did (or would do), in sentences, with the slippage broken down. */
function ExecutionText({ e, mode }: { e: Execution; mode: "preview" | "result" }) {
  const would = mode === "preview" ? "would " : "";
  const r = e.request;
  const c = costs(e);
  const bestBefore = r.side === "buy" ? e.before.bestAsk : e.before.bestBid;
  const parts: ReactNode[] = [];
  if (e.filled === 0 && r.type === "market") {
    parts.push(<p key="none">There is nothing on the other side of the book to trade against, so nothing {mode === "preview" ? "would fill" : "filled"}.</p>);
  }
  if (e.filled > 0) {
    parts.push(
      <p key="fill">
        {mode === "preview" ? "Would trade" : "Traded"} {shares(e.filled)} shares across {c?.levels ?? 1} price level{(c?.levels ?? 1) === 1 ? "" : "s"}
        {e.worstPrice !== null && bestBefore !== null && e.worstPrice !== bestBefore ? `, from ${price(bestBefore)} out to ${price(e.worstPrice)}` : ""}, at an average of{" "}
        <strong>{avg(e.avgPrice ?? 0)}</strong>.
      </p>,
    );
    if (c && e.before.mid !== null) {
      parts.push(
        <ul key="costs" className={css.breakdown} aria-label="Slippage against the mid before the order">
          <li>
            <span>Half the spread ({perShare(c.halfSpread)} a share, mid {avg(e.before.mid)} to best {price(bestBefore ?? 0)})</span>
            <span>{money(c.totalHalfSpread)}</span>
          </li>
          <li>
            <span>Walking the book ({perShare(c.vsBest)} a share beyond the best price)</span>
            <span>{money(c.totalWalk)}</span>
          </li>
          <li>
            <span>
              Slippage against the mid: {perShare(c.vsMid)} a share, {bps(c.vsMidFrac)}
            </span>
            <span>{money(c.totalVsMid)}</span>
          </li>
        </ul>,
      );
    }
  }
  if (e.cancelled > 0)
    parts.push(
      <p key="cxl">
        {shares(e.cancelled)} shares {would}find no one left to trade with and {mode === "preview" ? "be" : "were"} cancelled: the order is larger than everything on that side of the book.
      </p>,
    );
  if (e.rested > 0 && r.price !== undefined) {
    const improves = r.side === "buy" ? e.before.bestBid === null || r.price > e.before.bestBid : e.before.bestAsk === null || r.price < e.before.bestAsk;
    parts.push(
      <p key="rest">
        {shares(e.rested)} shares {would}rest in the book as a {verb(r.side)} order at {price(r.price)}
        {e.queueAhead > 0
          ? `, behind ${shares(e.queueAhead)} shares that got to that price first. They trade before yours does.`
          : improves
            ? `: a new best ${r.side === "buy" ? "bid" : "ask"}, first in line. The spread narrows.`
            : ", first in line at that price."}{" "}
        {e.filled === 0 ? "No slippage, but no certainty it will ever fill." : ""}
      </p>,
    );
  }
  return <>{parts}</>;
}

function announce(e: Execution) {
  const r = e.request;
  const head = `${r.type === "market" ? "Market" : "Limit"} ${verb(r.side)} of ${shares(r.size)}${r.type === "limit" && r.price !== undefined ? ` at ${price(r.price)}` : ""}: `;
  const c = costs(e);
  const bits: string[] = [];
  if (e.filled > 0)
    bits.push(`${shares(e.filled)} filled at an average ${avg(e.avgPrice ?? 0)}${c ? `, ${perShare(c.vsMid)} a share (${bps(c.vsMidFrac)}) ${c.vsMid >= 0 ? "worse" : "better"} than the mid, ${money(c.totalVsMid)} in all` : ""}`);
  else if (r.type === "market") bits.push("nothing filled");
  if (e.rested > 0) bits.push(`${shares(e.rested)} resting${e.queueAhead > 0 ? ` behind ${shares(e.queueAhead)} shares` : ", first in line"}`);
  if (e.cancelled > 0) bits.push(`${shares(e.cancelled)} cancelled for lack of orders`);
  return `${head}${bits.join("; ")}.`;
}

export default function OrderBookSimulator(props: LabProps) {
  void props;
  const [refPrice, setRefPrice] = useState(DEFAULT_PRICE);
  const [depth, setDepth] = useState<Depth>("deep");
  const [book, setBook] = useState<BookState>(() => seedBook(Math.round(DEFAULT_PRICE * 100), "deep"));
  const [side, setSide] = useState<Side>("buy");
  const [type, setType] = useState<OrderType>("market");
  const [size, setSize] = useState(100);
  const [limit, setLimit] = useState(() => {
    const q = quote(book);
    return (q.bestBid ?? Math.round(DEFAULT_PRICE * 100)) / 100;
  });
  const [last, setLast] = useState<Execution | null>(null);
  const [message, setMessage] = useState("");

  const q = quote(book);
  const req: OrderRequest = { side, type, size, price: type === "limit" ? Math.round(limit * 100) : undefined, owner: "you" };
  const pv = preview(book, req);
  const asks = levels(book.asks, SHOWN_LEVELS);
  const bids = levels(book.bids, SHOWN_LEVELS);
  const maxCum = Math.max(1, asks[asks.length - 1]?.cum ?? 0, bids[bids.length - 1]?.cum ?? 0);
  const mine = [...book.bids, ...book.asks].filter((o) => o.owner === "you");
  const tape = book.trades.slice(-12).reverse();
  const spread = q.bestBid !== null && q.bestAsk !== null ? q.bestAsk - q.bestBid : null;
  const lastCosts = last ? costs(last) : null;

  /** Puts the limit price on the near side of the market for the chosen side. */
  const nearPrice = (s: Side, b: BookState) => {
    const qq = quote(b);
    return ((s === "buy" ? qq.bestBid : qq.bestAsk) ?? b.ref) / 100;
  };

  const rebuild = (ref: number, d: Depth, note: string) => {
    const b = seedBook(Math.round(ref * 100), d, book.mm);
    setBook(b);
    setLast(null);
    setLimit(nearPrice(side, b));
    setMessage(note);
  };

  const send = () => {
    const { state, execution } = place(book, req);
    setBook(state);
    setLast(execution);
    setMessage(announce(execution));
  };

  const others = () => {
    const { state, report } = simulate(book, FLOW_ORDERS);
    setBook(state);
    const fills = report.yourFills.map((f, i) => `${i ? "your" : "Your"} ${verb(f.side)} at ${price(f.price)} filled ${shares(f.size)} shares`);
    setMessage(
      `Other traders sent ${report.orders} orders and cancelled ${report.cancels}; ${report.trades} trade${report.trades === 1 ? "" : "s"} printed. ` +
        (fills.length ? `${fills.join("; ")}.` : mine.length ? "None of your resting orders traded." : ""),
    );
  };

  const depthRow = (l: Level, s: Side, best: boolean) => (
    <tr key={`${s}${l.price}`} className={`${s === "sell" ? css.ask : css.bid} ${best ? css.best : ""}`}>
      <th scope="row">{best ? (s === "sell" ? "Best ask" : "Best bid") : s === "sell" ? "Ask" : "Bid"}</th>
      <td>{price(l.price)}</td>
      <td>
        {shares(l.size)}
        {l.yours > 0 && <span className={css.yours}>{shares(l.yours)} yours</span>}
      </td>
      <td style={{ "--w": `${(l.cum / maxCum) * 100}%` } as CSSProperties}>{shares(l.cum)}</td>
    </tr>
  );

  return (
    <div className={lab.lab}>
      <LabPanel
        title="Set up the market"
        note={
          KNOWN_PRICE !== null
            ? "The book is built around AAPL's price from the course data. The orders in it are simulated."
            : "AAPL's share price isn't in the course data yet, so the book is built around an assumed price. Edit it: the orders, not the price level, are the point."
        }
      >
        <Controls>
          <NumberInput
            label={KNOWN_PRICE !== null ? "AAPL reference price" : "Assumed AAPL price (edit me)"}
            value={refPrice}
            min={1}
            max={5000}
            step={0.01}
            suffix="USD"
            hint="Illustrative. Changing it rebuilds the book around the new price."
            onChange={(v) => {
              setRefPrice(v);
              rebuild(v, depth, `The book was rebuilt around ${formatNumber(v, "usd-ps")}.`);
            }}
          />
          <Choice
            legend="How deep is the book?"
            options={[
              { value: "deep", label: "Deep: orders at every cent" },
              { value: "thin", label: "Thin: an order every 5 cents" },
            ]}
            value={depth}
            onChange={(d) => {
              setDepth(d);
              rebuild(refPrice, d, d === "deep" ? "A deep book, like a large, heavily traded stock." : "A thin book, like a small, rarely traded stock.");
            }}
          />
          <div className={lab.control}>
            <label className={css.check}>
              <input
                type="checkbox"
                checked={book.mm}
                onChange={(e) => {
                  setBook(setMarketMaker(book, e.target.checked));
                  setMessage(e.target.checked ? "The market maker is quoting on both sides of the mid." : "The market maker pulled its quotes.");
                }}
              />
              <span>Market maker: after every trade, quote both sides around the new mid</span>
            </label>
            <p className={lab.hint}>
              It earns the spread when others trade with it, and holds whatever inventory that leaves it with.
            </p>
          </div>
        </Controls>
        <div className={css.actions}>
          <button type="button" className="button button-ghost" onClick={() => rebuild(refPrice, depth, "The book is back to where it started.")}>
            Reset book
          </button>
        </div>
        <ul className={css.explain}>
          <li>
            <strong>Bids</strong> are orders to buy, <strong>asks</strong> orders to sell. Each row is one price, with the shares waiting there and
            the running total from the best price outward.
          </li>
          <li>
            A <strong>market order</strong> trades at once against the best prices on the other side, then the next best, until it is filled.
          </li>
          <li>
            A <strong>limit order</strong> trades only at its price or better. Whatever doesn&apos;t trade waits in the book, behind everyone who
            reached that price first: <strong>price-time priority</strong>.
          </li>
        </ul>
      </LabPanel>

      <div className={css.grid}>
        <LabPanel title="The order book: AAPL (simulated)">
          <Readouts label="The market now">
            <Readout label="Best bid" value={q.bestBid !== null ? price(q.bestBid) : "none"} note="Highest price a buyer is waiting at" />
            <Readout label="Best ask" value={q.bestAsk !== null ? price(q.bestAsk) : "none"} note="Lowest price a seller is waiting at" />
            <Readout
              label="Spread"
              emphasis
              value={spread !== null ? perShare(spread) : "n/a"}
              note={spread !== null && q.mid !== null ? `${bps(spread / q.mid)} of the mid` : "One side of the book is empty"}
            />
            <Readout label="Mid" value={q.mid !== null ? avg(q.mid) : "n/a"} note="Halfway between best bid and best ask" />
          </Readouts>
          <div className={css.scroll} tabIndex={0} role="region" aria-label="Depth table, scrollable">
            <table className={css.depth}>
              <caption>
                The top {SHOWN_LEVELS} price levels on each side: asks above, bids below. &ldquo;Total from best&rdquo; is how many shares a market
                order could take by reaching that price.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Side</th>
                  <th scope="col">Price</th>
                  <th scope="col">Shares</th>
                  <th scope="col">Total from best</th>
                </tr>
              </thead>
              <tbody>
                {asks.length === 0 && (
                  <tr className={css.spreadRow}>
                    <td colSpan={4}>No asks: nobody is offering to sell.</td>
                  </tr>
                )}
                {[...asks].reverse().map((l, i, all) => depthRow(l, "sell", i === all.length - 1))}
                <tr className={css.spreadRow}>
                  <td colSpan={4}>
                    {spread !== null && q.mid !== null
                      ? `Spread ${perShare(spread)} (${bps(spread / q.mid)}) around a mid of ${avg(q.mid)}`
                      : "No spread: one side is empty"}
                  </td>
                </tr>
                {bids.map((l, i) => depthRow(l, "buy", i === 0))}
                {bids.length === 0 && (
                  <tr className={css.spreadRow}>
                    <td colSpan={4}>No bids: nobody is offering to buy.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <p className={lab.note}>
            What to notice: the spread is what you pay to trade right now, in both directions. A small order pays half of it; a large one also
            pays for every level it eats through.
          </p>
        </LabPanel>

        <LabPanel title="Your order">
          <Controls>
            <Choice
              legend="Side"
              options={[
                { value: "buy", label: "Buy" },
                { value: "sell", label: "Sell" },
              ]}
              value={side}
              onChange={(s) => {
                setSide(s);
                setLimit(nearPrice(s, book));
              }}
            />
            <Choice
              legend="Order type"
              options={[
                { value: "market", label: "Market" },
                { value: "limit", label: "Limit" },
              ]}
              value={type}
              onChange={(t) => {
                setType(t);
                if (t === "limit") setLimit(nearPrice(side, book));
              }}
            />
            <NumberInput label="Shares" value={size} min={100} max={100000} step={100} onChange={(v) => setSize(Math.round(v))} />
            {type === "limit" && (
              <NumberInput
                label={`Limit price (${side === "buy" ? "the most you'll pay" : "the least you'll take"})`}
                value={limit}
                min={0.01}
                max={10000}
                step={0.01}
                suffix="USD"
                onChange={setLimit}
              />
            )}
          </Controls>

          <details className={css.preview}>
            <summary>Preview: what this order would do right now</summary>
            <div className={css.previewBody}>
              <p className={lab.hint}>Make your prediction first, then open this. Nothing is sent until you press Send.</p>
              <ExecutionText e={pv} mode="preview" />
            </div>
          </details>

          <div className={css.actions}>
            <button type="button" className="button button-primary" onClick={send}>
              Send {type} {verb(side)} order
            </button>
            <button type="button" className="button button-ghost" onClick={others}>
              Let other traders act ({FLOW_ORDERS} orders)
            </button>
          </div>

          <p className={css.status} aria-live="polite">
            {message || "Nothing sent yet."}
          </p>

          {last && (
            <>
              <h3 className={css.subhead}>Your last order</h3>
              {last.filled > 0 && (
                <Readouts label="Your last order">
                  <Readout label="Filled" value={`${shares(last.filled)} of ${shares(last.request.size)}`} />
                  <Readout label="Average price" value={avg(last.avgPrice ?? 0)} />
                  {lastCosts && (
                    <>
                      <Readout
                        label="Slippage vs mid"
                        emphasis
                        value={bps(lastCosts.vsMidFrac)}
                        note={`${perShare(lastCosts.vsMid)} a share; ${money(lastCosts.totalVsMid)} in all`}
                      />
                      <Readout
                        label="Slippage vs best price"
                        value={perShare(lastCosts.vsBest)}
                        note={`a share beyond the best ${last.request.side === "buy" ? "ask" : "bid"} of ${price((last.request.side === "buy" ? last.before.bestAsk : last.before.bestBid) ?? 0)}`}
                      />
                    </>
                  )}
                </Readouts>
              )}
              <div className={css.previewBody} style={{ padding: 0 }}>
                <ExecutionText e={last} mode="result" />
              </div>
            </>
          )}

          <h3 className={css.subhead}>Your account</h3>
          <Readouts label="Your account">
            <Readout label="Shares held" value={shares(book.you.position)} />
            <Readout
              label="Cash"
              value={<span className={css.nowrap}>{formatNumber(book.you.cash / 100, "usd")}</span>}
              note={book.you.cash < 0 ? "Negative: spent on shares" : "From shares sold, less any bought"}
            />
            <Readout
              label="Profit or loss at the mid"
              value={<span className={css.nowrap}>{money(markToMarket(book, book.you))}</span>}
              note="Before the cost of getting out: selling would pay the spread again"
            />
          </Readouts>
          {book.mm && (
            <p className={lab.note}>
              Market maker: holds {shares(book.maker.position)} shares; profit or loss at the mid {money(markToMarket(book, book.maker))}.
            </p>
          )}

          <h3 className={css.subhead}>Your resting orders</h3>
          {mine.length === 0 ? (
            <p className={lab.note}>None. A limit order that doesn&apos;t trade at once waits here.</p>
          ) : (
            <ul className={css.orders}>
              {mine.map((o) => {
                const ahead = sharesAhead(book, o.id);
                return (
                  <li key={o.id}>
                    <span>
                      {o.side === "buy" ? "Buy" : "Sell"} {shares(o.size)} at {price(o.price)}:{" "}
                      {ahead > 0 ? `${shares(ahead)} shares ahead of you` : "first in line at this price"}
                    </span>
                    <button
                      type="button"
                      className={`button button-ghost ${css.small}`}
                      aria-label={`Cancel ${verb(o.side)} ${shares(o.size)} at ${price(o.price)}`}
                      onClick={() => {
                        setBook(cancel(book, o.id));
                        setMessage(`Cancelled your ${verb(o.side)} order at ${price(o.price)}.`);
                      }}
                    >
                      Cancel
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </LabPanel>
      </div>

      <LabPanel title="The tape: the latest trades" note="Every trade happens at the resting order's price. The taker crossed the spread; the maker was waiting.">
        {tape.length === 0 ? (
          <p className={lab.note}>No trades yet.</p>
        ) : (
          <div className={css.scroll} tabIndex={0} role="region" aria-label="Latest trades, scrollable">
            <table className={css.tape}>
              <caption className="sr-only">The latest {tape.length} trades, newest first</caption>
              <thead>
                <tr>
                  <th scope="col">Price</th>
                  <th scope="col">Shares</th>
                  <th scope="col">Taker</th>
                  <th scope="col">Maker</th>
                </tr>
              </thead>
              <tbody>
                {tape.map((t) => (
                  <tr key={t.id} className={t.taker === "you" || t.maker === "you" ? css.mine : undefined}>
                    <td>{price(t.price)}</td>
                    <td>{shares(t.size)}</td>
                    <td>
                      {WHO[t.taker]}, {t.aggressor === "buy" ? "buying" : "selling"}
                    </td>
                    <td>{WHO[t.maker]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </LabPanel>
    </div>
  );
}
