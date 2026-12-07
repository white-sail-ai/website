"use client";

import { useState } from "react";
import type { LabProps } from "../registry";
import { Choice, LabPanel } from "../kit";
import styles from "../Lab.module.css";

// Module 1 lab: the money-flow map. Select a player to see what it buys, sells and charges, or follow
// a dollar through one of seven scenarios: the path lights up, the hops are numbered, and the panel
// says who holds what claim, who bears the risk and whether anyone received new money. No figures:
// this lab is about structure.

type NodeId =
  | "savers"
  | "plans"
  | "bank"
  | "funds"
  | "vc"
  | "markets"
  | "homeowners"
  | "apple"
  | "startup"
  | "treasury"
  | "sellers";

type Player = { x: number; y: number; lines: string[]; name: string; buys: string; sells: string; paid: string; wants: string };

const NODES: Record<NodeId, Player> = {
  savers: {
    x: 16, y: 96, lines: ["Households", "(savers)"], name: "Households as savers",
    buys: "Deposits, fund shares, insurance policies, pension promises, and stocks and bonds directly.",
    sells: "Their labor for income; their claims, when they need the cash back.",
    paid: "They pay the system: fees, spreads and lower rates on safe accounts. In return they earn interest, dividends and gains.",
    wants: "Safety, a return above inflation, and cash on hand when life happens.",
  },
  plans: {
    x: 16, y: 260, lines: ["Pension &", "401(k) plans"], name: "Pension and retirement plans",
    buys: "Diversified portfolios: stocks, bonds, and stakes in private equity, venture and real estate funds.",
    sells: "A promised retirement income (a defined-benefit pension) or an investment account (a 401(k)).",
    paid: "Administration and record-keeping fees, usually a small share of assets.",
    wants: "To meet obligations decades away, so they can hold illiquid assets that pay a premium for waiting.",
  },
  bank: {
    x: 286, y: 16, lines: ["Banks"], name: "Commercial banks",
    buys: "Loans (mortgages, business and consumer loans) and government bonds.",
    sells: "Deposits you can withdraw at any time, plus payments and credit.",
    paid: "The spread between the rate on its loans and the rate on its deposits, plus fees.",
    wants: "A high return on a thin layer of shareholder equity, within capital and liquidity rules.",
  },
  funds: {
    x: 286, y: 116, lines: ["Funds: index,", "bond, money-market"], name: "Mutual, index and money-market funds",
    buys: "Stocks, bonds, Treasury bills and other short-term debt, according to the fund's mandate.",
    sells: "Fund shares: each a slice of the whole portfolio, redeemable daily.",
    paid: "A management fee charged as a percentage of assets each year (the expense ratio).",
    wants: "More assets under management, and performance at or above its benchmark.",
  },
  vc: {
    x: 286, y: 216, lines: ["Venture", "capital funds"], name: "Venture capital funds",
    buys: "Newly issued preferred shares in young private companies.",
    sells: "Limited-partner stakes in the fund to pensions, endowments and family offices.",
    paid: "An annual management fee plus carried interest, a share of the profits above a hurdle.",
    wants: "A few enormous winners: returns follow a power law, so one success pays for many failures.",
  },
  markets: {
    x: 286, y: 316, lines: ["Brokers, market", "makers & exchanges"], name: "Brokers, market makers and exchanges",
    buys: "Market makers buy from anyone who wants to sell, and hold the position only briefly.",
    sells: "Brokers sell access; exchanges sell order matching, listings and market data; market makers sell immediacy.",
    paid: "The bid-ask spread, commissions, exchange fees and data fees.",
    wants: "Volume, with as little inventory risk as possible.",
  },
  homeowners: {
    x: 556, y: 16, lines: ["Households", "(borrowers)"], name: "Households as borrowers",
    buys: "A house, a car or an education now rather than later.",
    sells: "A promise to repay with interest, often secured on the thing bought.",
    paid: "They pay: interest to the lender, and sometimes fees to a broker.",
    wants: "A payment they can afford, at the lowest rate they can get.",
  },
  apple: {
    x: 556, y: 106, lines: ["Companies", "(e.g. Apple)"], name: "Companies",
    buys: "Equipment, talent and suppliers' goods; sometimes their own shares back.",
    sells: "Products, and claims on themselves: new shares (equity) and bonds (debt).",
    paid: "They pay: interest to lenders, dividends and buybacks to shareholders.",
    wants: "Projects that earn more than their cost of capital, and long-run value per share.",
  },
  startup: {
    x: 556, y: 196, lines: ["Startups"], name: "Startups",
    buys: "Engineers, compute and time to find a product people want.",
    sells: "Ownership: preferred shares to venture funds, options to employees.",
    paid: "They pay no dividends: investors are paid only if the company is sold or goes public.",
    wants: "Enough growth to raise the next round at a higher price, and eventually an exit.",
  },
  treasury: {
    x: 556, y: 286, lines: ["Government", "(US Treasury)"], name: "Governments",
    buys: "Nothing in markets: it spends on public programs.",
    sells: "Treasury bills, notes and bonds at regular auctions.",
    paid: "It pays: interest to whoever holds its debt.",
    wants: "To fund spending reliably at low cost, with predictable issuance.",
  },
  sellers: {
    x: 556, y: 376, lines: ["Other investors", "(the other side)"], name: "Other investors",
    buys: "Whatever you sell them.",
    sells: "Whatever you buy: every trade in an existing security has someone on the other side.",
    paid: "They receive your cash when they sell, and pay theirs when they buy.",
    wants: "Their own goals: rebalancing, raising cash, or a different view of the price.",
  },
};
const NW = 188;
const NH = 52;

type Hop = { from: NodeId; to: NodeId; text: string };
type Scenario = {
  id: string;
  label: string;
  question: string;
  newMoney: "yes" | "no";
  hops: Hop[];
  verdict: string;
  claim: string;
  risk: string;
  paid: string;
};

const SCENARIOS: Scenario[] = [
  {
    id: "deposit",
    label: "Deposit a paycheck",
    question: "You deposit your paycheck in a checking account. Does a borrower end up with new money to spend?",
    newMoney: "yes",
    hops: [
      { from: "savers", to: "bank", text: "Your paycheck lands in a checking account. The bank now owes you that money on demand." },
      { from: "bank", to: "homeowners", text: "The bank lends to a family buying a house. It funds a 30-year loan with deposits you can withdraw tomorrow." },
    ],
    verdict: "Yes. The homebuyer gets money to spend; you keep a claim you can spend at any time. That mismatch, short money funding long loans, is maturity transformation.",
    claim: "A deposit: the bank's promise to pay you on demand, government-insured up to the FDIC limit.",
    risk: "The bank, first: if the borrower defaults, its shareholders absorb the loss before depositors do. Deposit insurance stands behind small accounts.",
    paid: "The bank earns the spread between the mortgage rate it charges and the deposit rate it pays.",
  },
  {
    id: "index-fund",
    label: "401(k) index fund",
    question: "Your 401(k) contribution buys an S&P 500 index fund. Does any company in the index get new money?",
    newMoney: "no",
    hops: [
      { from: "savers", to: "plans", text: "Part of your salary goes into your employer's 401(k) plan before you see it." },
      { from: "plans", to: "funds", text: "The plan buys shares of the index fund you chose." },
      { from: "funds", to: "markets", text: "The fund buys shares of the 500 companies, in proportion to their size, on the stock exchanges." },
      { from: "markets", to: "sellers", text: "Each share comes from an investor who chose to sell. The cash goes to them." },
    ],
    verdict: "No. Buying existing shares on an exchange is the secondary market: the money goes to the seller, not the company. It still matters to companies: a deep, liquid market is what lets them sell new shares at good prices when they do raise money.",
    claim: "Fund shares: a slice of a portfolio that owns a slice of 500 companies.",
    risk: "You do. The fund passes every gain and loss straight through; nobody guarantees the value.",
    paid: "The fund manager charges a small annual fee; market makers earn the bid-ask spread on the trades.",
  },
  {
    id: "apple-bond",
    label: "A new Apple bond",
    question: "Your bond fund buys part of a newly issued Apple bond. Does Apple get new money?",
    newMoney: "yes",
    hops: [
      { from: "savers", to: "funds", text: "You buy shares of a corporate bond fund." },
      { from: "funds", to: "apple", text: "When Apple sells new bonds, investment banks run the sale and the fund buys some at issue. The cash goes to Apple." },
    ],
    verdict: "Yes. A sale of newly issued securities is the primary market: the issuer receives the money. Later trades of the same bond between investors are secondary and send Apple nothing.",
    claim: "Through the fund, a bond: Apple's contractual promise to pay interest and repay principal on set dates.",
    risk: "You, through the fund: if Apple could not pay, bondholders would lose. Bondholders are paid before shareholders.",
    paid: "The underwriting banks take a fee on the issue; the fund manager takes an annual fee.",
  },
  {
    id: "venture",
    label: "Venture capital",
    question: "Your pension plan commits money to a venture fund, which backs a startup. Does the startup get new money?",
    newMoney: "yes",
    hops: [
      { from: "savers", to: "plans", text: "You and your employer contribute to a pension plan." },
      { from: "plans", to: "vc", text: "The plan commits part of its assets to a venture fund as a limited partner, for ten years or more." },
      { from: "vc", to: "startup", text: "The fund buys newly issued shares in a young company. The cash pays for engineers and servers." },
    ],
    verdict: "Yes, and it is equity: the startup owes nothing back. Most such companies fail; the fund relies on a few large successes to pay for the rest.",
    claim: "The plan's promise of a pension, backed by assets that include a share of the venture fund.",
    risk: "The startup's shareholders take it first; the pension plan carries it on behalf of members (and, for some plans, the employer).",
    paid: "Venture managers typically charge an annual management fee plus a share of profits (carried interest).",
  },
  {
    id: "t-bill",
    label: "Money-market fund",
    question: "Your brokerage cash sweeps into a government money-market fund that buys Treasury bills at auction. Does the government get new money?",
    newMoney: "yes",
    hops: [
      { from: "savers", to: "funds", text: "Idle cash in your brokerage account goes into a government money-market fund." },
      { from: "funds", to: "treasury", text: "The fund buys Treasury bills, short-term government debt, at the Treasury's regular auctions." },
    ],
    verdict: "Yes. Buying bills at auction lends new money to the government, which spends it. This is how much of the national debt is financed.",
    claim: "Money-market fund shares, which aim to hold their value at one dollar each.",
    risk: "Mostly the US government's credit, which markets treat as close to risk-free. Interest-rate risk is small because the bills mature within months.",
    paid: "The fund manager charges a fee; the government pays the bill rate.",
  },
  {
    id: "buy-apple",
    label: "Buy Apple stock",
    question: "You buy 10 Apple shares in a brokerage app. Does Apple get your money?",
    newMoney: "no",
    hops: [
      { from: "savers", to: "markets", text: "Your app routes the order to a market maker or an exchange." },
      { from: "markets", to: "sellers", text: "The trade matches you with someone selling 10 Apple shares. Your cash goes to them." },
    ],
    verdict: "No. Apple receives nothing when its existing shares change hands. Apple's stock price still matters to Apple: it sets what new shares or acquisitions would cost and what employees' stock pay is worth.",
    claim: "Common stock: a share of Apple's profits and votes, with no promised payment at all.",
    risk: "You, entirely: shareholders are paid last and the price can fall to any level.",
    // VERIFY: payment for order flow to US retail brokers is still permitted (SEC Rule 606 disclosures).
    paid: "The market maker earns the bid-ask spread; many apps are paid by market makers for routing orders to them.",
  },
  {
    id: "buyback",
    label: "Apple buys back stock",
    question: "Apple spends cash buying back its own shares. Which way does the money flow?",
    newMoney: "no",
    hops: [
      { from: "apple", to: "markets", text: "Apple's brokers buy Apple shares on the market with cash from its business." },
      { from: "markets", to: "sellers", text: "Shareholders who sell receive the cash. Apple retires the shares, so each remaining share owns a larger slice." },
    ],
    verdict: "Backward: money flows from the company to investors. Dividends and buybacks are how a mature company returns cash it cannot use well. Investors then put it back to work elsewhere in the system.",
    claim: "The remaining shareholders' claim grows: the same company, divided into fewer shares.",
    risk: "Apple's shareholders: the company is smaller by the cash it spent.",
    paid: "Brokers earn commissions; the sellers get a buyer for their shares.",
  },
];

/** Where an arrow from `a` to `b` leaves and arrives: side to side between columns, a bracket within one. */
function edgePath(a: NodeId, b: NodeId) {
  const s = NODES[a];
  const t = NODES[b];
  if (s.x === t.x) {
    // Same column: a bracket around the right-hand side, clear of any box in between.
    const x0 = s.x + NW;
    const x = x0 + 18;
    const y1 = s.y + NH / 2;
    const y2 = t.y + NH / 2;
    return { d: `M${x0},${y1} H${x - 6} Q${x},${y1} ${x},${y1 + Math.sign(y2 - y1) * 6} V${y2 - Math.sign(y2 - y1) * 6} Q${x},${y2} ${x - 6},${y2} H${x0}`, mx: x, my: (y1 + y2) / 2 };
  }
  const forward = t.x > s.x;
  const x1 = forward ? s.x + NW : s.x;
  const x2 = forward ? t.x : t.x + NW;
  const y1 = s.y + NH / 2;
  const y2 = t.y + NH / 2;
  const cx = (x1 + x2) / 2;
  return { d: `M${x1},${y1} C${cx},${y1} ${cx},${y2} ${x2},${y2}`, mx: cx, my: (y1 + y2) / 2 };
}

const ALL_EDGES: [NodeId, NodeId][] = Array.from(
  new Map(SCENARIOS.flatMap((s) => s.hops.map((h) => [`${h.from}>${h.to}`, [h.from, h.to] as [NodeId, NodeId]]))).values(),
);

type Mode = "players" | "trace";

export default function MoneyFlowMap(props: LabProps) {
  void props;
  const [mode, setMode] = useState<Mode>("players");
  const [player, setPlayer] = useState<NodeId>("savers");
  const [visited, setVisited] = useState<Set<NodeId>>(() => new Set(["savers"]));
  const [id, setId] = useState(SCENARIOS[0].id);
  const [guesses, setGuesses] = useState<Record<string, "yes" | "no">>({});
  const s = SCENARIOS.find((x) => x.id === id)!;
  const guess = guesses[s.id];
  const p = NODES[player];

  const pick = (n: NodeId) => {
    setPlayer(n);
    setVisited((v) => new Set(v).add(n));
  };

  const edgeOn = (a: NodeId, b: NodeId) =>
    mode === "trace" ? s.hops.some((h) => h.from === a && h.to === b) : a === player || b === player;
  const nodeOn = (n: NodeId) =>
    mode === "trace" ? s.hops.some((h) => h.from === n || h.to === n) : n === player || ALL_EDGES.some(([a, b]) => (a === player && b === n) || (b === player && a === n));

  return (
    <div className={styles.lab}>
      <LabPanel title="The map" note="Savers on the left, intermediaries in the middle, users of money on the right.">
        <Choice
          legend="What to do"
          options={[
            { value: "players", label: "Explore the players" },
            { value: "trace", label: "Follow a dollar" },
          ]}
          value={mode}
          onChange={setMode}
        />
        {mode === "trace" && (
          <Choice legend="Scenario" options={SCENARIOS.map((x) => ({ value: x.id, label: x.label }))} value={id} onChange={setId} />
        )}
        <p className={styles.count} aria-live="polite">
          {mode === "players"
            ? `You have opened ${visited.size} of ${Object.keys(NODES).length} players. Select a box, or tab to it and press Enter.`
            : `You have predicted ${Object.keys(guesses).length} of ${SCENARIOS.length} scenarios.`}
        </p>
      </LabPanel>

      <div className={styles.mapGrid}>
        <svg viewBox="0 0 760 444" className={styles.map} role="group" aria-label="Money-flow map of the financial system">
          <defs>
            <marker id="flow-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill="var(--navy)" />
            </marker>
          </defs>
          <g aria-hidden="true">
            {ALL_EDGES.map(([a, b]) => {
              const on = edgeOn(a, b);
              return (
                <path
                  key={`${a}>${b}`}
                  d={edgePath(a, b).d}
                  className={styles.mapEdge}
                  data-active={on ? "" : undefined}
                  markerEnd={on ? "url(#flow-arrow)" : undefined}
                />
              );
            })}
          </g>
          {(Object.keys(NODES) as NodeId[]).map((n) => {
            const node = NODES[n];
            const select = () => {
              pick(n);
              setMode("players");
            };
            return (
              <g
                key={n}
                className={styles.mapNode}
                data-active={nodeOn(n) ? "" : undefined}
                data-selected={mode === "players" && n === player ? "" : undefined}
                role="button"
                tabIndex={0}
                aria-pressed={mode === "players" && n === player}
                aria-label={node.name}
                onClick={select}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    select();
                  }
                }}
              >
                <rect x={node.x} y={node.y} width={NW} height={NH} rx={8} />
                {node.lines.map((line, i) => (
                  <text key={i} x={node.x + NW / 2} y={node.y + NH / 2 + (i - (node.lines.length - 1) / 2) * 16 + 4} textAnchor="middle" aria-hidden="true">
                    {line}
                  </text>
                ))}
              </g>
            );
          })}
          {mode === "trace" &&
            s.hops.map((h, i) => {
              const { mx, my } = edgePath(h.from, h.to);
              return (
                <g key={i} className={styles.mapBadge} aria-hidden="true">
                  <circle cx={mx} cy={my} r={11} />
                  <text x={mx} y={my + 4} textAnchor="middle">
                    {i + 1}
                  </text>
                </g>
              );
            })}
        </svg>

        {mode === "players" ? (
          <LabPanel title={p.name}>
            <dl className={styles.facts} aria-live="polite">
              <div>
                <dt>What it buys</dt>
                <dd>{p.buys}</dd>
              </div>
              <div>
                <dt>What it sells</dt>
                <dd>{p.sells}</dd>
              </div>
              <div>
                <dt>How money changes hands</dt>
                <dd>{p.paid}</dd>
              </div>
              <div>
                <dt>What it optimizes for</dt>
                <dd>{p.wants}</dd>
              </div>
            </dl>
          </LabPanel>
        ) : (
          <LabPanel title={s.label}>
            <div className={styles.predict}>
              <p className={styles.verdict}>{s.question}</p>
              <Choice
                legend="Your prediction"
                options={[
                  { value: "yes", label: "Yes, new money" },
                  { value: "no", label: "No new money" },
                ]}
                value={guess ?? null}
                onChange={(v) => setGuesses((g) => ({ ...g, [s.id]: v }))}
              />
            </div>
            {guess ? (
              <div aria-live="polite" style={{ display: "grid", gap: 14 }}>
                <p className={styles.verdict}>{guess === s.newMoney ? "Your prediction was right." : "Not quite."}</p>
                <ol className={styles.hops}>
                  {s.hops.map((h, i) => (
                    <li key={i}>{h.text}</li>
                  ))}
                </ol>
                <p>{s.verdict}</p>
                <dl className={styles.facts}>
                  <div>
                    <dt>What you hold</dt>
                    <dd>{s.claim}</dd>
                  </div>
                  <div>
                    <dt>Who bears the risk</dt>
                    <dd>{s.risk}</dd>
                  </div>
                  <div>
                    <dt>Who gets paid along the way</dt>
                    <dd>{s.paid}</dd>
                  </div>
                </dl>
              </div>
            ) : (
              <p className={styles.note}>Make a prediction to see the path explained.</p>
            )}
          </LabPanel>
        )}
      </div>
    </div>
  );
}
