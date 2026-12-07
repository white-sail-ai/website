// The ledger behind "Break the ledger" (Module 3 lab): a chart of accounts, an opening balance sheet,
// ten scripted transactions for a hypothetical hardware startup, and the three statements built from
// the account balances. Pure functions with no imports, so Node can test them directly.
//
// Amounts are in $ thousands. Balances are stored debit-positive (a debit adds, a credit subtracts), so
// the sum over every account is zero whenever every entry balances. Statements show each line with its
// natural sign: assets, liabilities, equity and revenue positive; expenses and cash outflows negative.

export type AccountId =
  | "cash"
  | "receivables"
  | "inventory"
  | "equipment"
  | "accumDep"
  | "payables"
  | "loan"
  | "commonStock"
  | "retainedEarnings"
  | "revenue"
  | "cogs"
  | "depreciation"
  | "interest"
  | "tax";

export type AccountKind = "asset" | "contra-asset" | "liability" | "equity" | "revenue" | "expense";

export const ACCOUNTS: Record<AccountId, { name: string; kind: AccountKind }> = {
  cash: { name: "Cash", kind: "asset" },
  receivables: { name: "Accounts receivable", kind: "asset" },
  inventory: { name: "Inventory", kind: "asset" },
  equipment: { name: "Equipment, at cost", kind: "asset" },
  accumDep: { name: "Accumulated depreciation", kind: "contra-asset" },
  payables: { name: "Accounts payable", kind: "liability" },
  loan: { name: "Bank loan", kind: "liability" },
  commonStock: { name: "Common stock", kind: "equity" },
  retainedEarnings: { name: "Retained earnings", kind: "equity" },
  revenue: { name: "Revenue", kind: "revenue" },
  cogs: { name: "Cost of goods sold", kind: "expense" },
  depreciation: { name: "Depreciation expense", kind: "expense" },
  interest: { name: "Interest expense", kind: "expense" },
  tax: { name: "Income tax expense", kind: "expense" },
};

const INCOME_ACCOUNTS: AccountId[] = ["revenue", "cogs", "depreciation", "interest", "tax"];

export type Balances = Record<AccountId, number>;
export type Side = "debit" | "credit";
export type Line = { account: AccountId; side: Side; amount: number };

export type Txn = {
  id: string;
  title: string;
  /** What happened, in plain words. */
  text: string;
  lines: Line[];
  /** What to notice once it's posted. */
  notice: string;
};

export const COMPANY = "Brightwork Robotics";

/** The opening balance sheet, debit-positive. Assets 440 = liabilities 130 + equity 310. */
export const OPENING: Balances = {
  cash: 300,
  receivables: 0,
  inventory: 40,
  equipment: 120,
  accumDep: -20,
  payables: -30,
  loan: -100,
  commonStock: -250,
  retainedEarnings: -60,
  revenue: 0,
  cogs: 0,
  depreciation: 0,
  interest: 0,
  tax: 0,
};

/** The hypothetical tax rate used in transaction 9. */
export const TAX_RATE = 0.2;

const dr = (account: AccountId, amount: number): Line => ({ account, side: "debit", amount });
const cr = (account: AccountId, amount: number): Line => ({ account, side: "credit", amount });

export const TXNS: Txn[] = [
  {
    id: "equity",
    title: "Raise equity",
    text: "Investors buy newly issued shares for $500k in cash.",
    lines: [dr("cash", 500), cr("commonStock", 500)],
    notice:
      "Cash and equity rise together, and nothing reaches the income statement: raising money isn't earning it. The cash flow statement files it under financing.",
  },
  {
    id: "borrow",
    title: "Borrow",
    text: "A bank lends the company $200k, repayable in three years.",
    lines: [dr("cash", 200), cr("loan", 200)],
    notice:
      "Borrowed cash is a liability, not income. The interest will be an expense later; the principal never touches the income statement.",
  },
  {
    id: "inventory",
    title: "Buy inventory on credit",
    text: "Suppliers ship $300k of parts, payable in 60 days.",
    lines: [dr("inventory", 300), cr("payables", 300)],
    notice:
      "No cash moved, yet two lines of the cash flow statement did: building inventory used $300k of operating cash and the unpaid bill supplied $300k. They cancel. The supplier is financing the inventory.",
  },
  {
    id: "sale",
    title: "Sell on credit",
    text: "The company ships robots billed at $600k, due in 30 days. The robots cost $250k of inventory to build.",
    lines: [dr("receivables", 600), cr("revenue", 600), dr("cogs", 250), cr("inventory", 250)],
    notice:
      "Net income rises $350k and cash doesn't move. The indirect method starts from the $350k of profit, subtracts the $600k still owed by customers and adds back the $250k of inventory used: cash from operations for this sale is zero. Profit isn't cash.",
  },
  {
    id: "collect",
    title: "Collect receivables",
    text: "Customers pay $450k of what they owe.",
    lines: [dr("cash", 450), cr("receivables", 450)],
    notice:
      "Cash arrives with no new profit, because the revenue was recognized when the robots shipped. On the cash flow statement, the drag from receivables shrinks by $450k.",
  },
  {
    id: "pay-suppliers",
    title: "Pay suppliers",
    text: "The company pays $250k of its bills to suppliers.",
    lines: [dr("payables", 250), cr("cash", 250)],
    notice:
      "An operating cash outflow with no expense: the cost of the parts reached the income statement as cost of goods sold when the robots were sold, not when the bill was paid.",
  },
  {
    id: "equipment",
    title: "Buy equipment for cash",
    text: "The company pays $240k for a new assembly line.",
    lines: [dr("equipment", 240), cr("cash", 240)],
    notice:
      "Capital spending goes onto the balance sheet as an asset, not onto the income statement. It reaches profit slowly, through depreciation. On the cash flow statement it is investing, which is why free cash flow subtracts it.",
  },
  {
    id: "depreciation",
    title: "Record depreciation",
    text: "The equipment wears out: $40k of depreciation for the year.",
    lines: [dr("depreciation", 40), cr("accumDep", 40)],
    notice:
      "Profit falls $40k and cash doesn't move. The cash flow statement adds the $40k back to net income, because no cash left. That add-back is why EBITDA and cash flow differ from profit.",
  },
  {
    id: "interest-tax",
    title: "Pay interest and tax",
    text: "The company pays $15k of interest on its $300k loan (5% for the year) and $59k of income tax (an assumed 20% of its $295k pretax income).",
    lines: [dr("interest", 15), dr("tax", 59), cr("cash", 74)],
    notice:
      "Both are expenses and both are paid in cash, so profit and cash fall together. Under US GAAP, interest paid counts as an operating cash flow even though the loan itself is financing.",
  },
  {
    id: "dividend",
    title: "Pay a dividend",
    text: "The board pays shareholders a $50k dividend in cash.",
    lines: [dr("retainedEarnings", 50), cr("cash", 50)],
    notice:
      "A dividend is a distribution to owners, not an expense, so net income doesn't change. Retained earnings and cash fall, and the cash flow statement records the payment under financing. A buyback would look the same, except the debit would go to treasury stock.",
  },
];

/** A transaction's lines with edited amounts (break mode), or as scripted. */
export function withAmounts(t: Txn, amounts?: readonly number[]): Line[] {
  return t.lines.map((l, i) => ({ ...l, amount: amounts?.[i] ?? l.amount }));
}

export function post(b: Balances, lines: readonly Line[]): Balances {
  const next = { ...b };
  for (const l of lines) next[l.account] += l.side === "debit" ? l.amount : -l.amount;
  return next;
}

export function postAll(entries: readonly (readonly Line[])[], from: Balances = OPENING): Balances {
  return entries.reduce<Balances>((b, lines) => post(b, lines), from);
}

export function totals(lines: readonly Line[]) {
  let debits = 0;
  let credits = 0;
  for (const l of lines) {
    if (l.side === "debit") debits += l.amount;
    else credits += l.amount;
  }
  return { debits, credits, diff: debits - credits, balanced: Math.abs(debits - credits) < 1e-9 };
}

// ----- The statements -----

export type Row = { id: string; label: string; value: number; total?: boolean; sub?: boolean };

export type Check = {
  assets: number;
  liabilities: number;
  equity: number;
  /** Assets − (liabilities + equity): zero when the books balance. */
  gap: number;
  cfo: number;
  cfi: number;
  cff: number;
  /** CFO + CFI + CFF. */
  cfTotal: number;
  cashStart: number;
  cashNow: number;
  /** Change in the cash account on the balance sheet since the start of the period. */
  deltaCash: number;
  /** cfTotal − deltaCash: zero when the cash flow statement ties to the balance sheet. */
  cashGap: number;
};

export type Statements = { bs: Row[]; is: Row[]; cf: Row[]; check: Check };

const natural = (b: Balances, a: AccountId) =>
  ACCOUNTS[a].kind === "asset" || ACCOUNTS[a].kind === "contra-asset" || ACCOUNTS[a].kind === "expense" ? b[a] : -b[a];

/**
 * The balance sheet (now), the income statement and the cash flow statement (period to date, from
 * the opening balances). The cash flow statement uses the indirect method: it starts from net income
 * and is built only from the non-cash accounts, so it agrees with the cash account exactly when every
 * entry balances.
 */
export function statements(b: Balances, opening: Balances = OPENING): Statements {
  // Income statement: revenue and expenses since the start of the period.
  const revenue = -(b.revenue - opening.revenue);
  const cogs = -(b.cogs - opening.cogs);
  const dep = -(b.depreciation - opening.depreciation);
  const interest = -(b.interest - opening.interest);
  const tax = -(b.tax - opening.tax);
  const gross = revenue + cogs;
  const ebit = gross + dep;
  const pretax = ebit + interest;
  const netIncome = pretax + tax;

  // Balance sheet. Retained earnings include this period's net income: the link between the two.
  const assets = b.cash + b.receivables + b.inventory + b.equipment + b.accumDep;
  const liabilities = natural(b, "payables") + natural(b, "loan");
  const retained = natural(b, "retainedEarnings") + INCOME_ACCOUNTS.reduce((s, a) => s - (b[a] - opening[a]), 0);
  const equity = natural(b, "commonStock") + retained;

  // Cash flow statement: each non-cash account's change, with the sign that turns it into cash.
  const d = (a: AccountId) => b[a] - opening[a];
  const addBack = -d("accumDep");
  const dReceivables = -d("receivables");
  const dInventory = -d("inventory");
  const dPayables = -d("payables");
  const cfo = netIncome + addBack + dReceivables + dInventory + dPayables;
  const capex = -d("equipment");
  const cfi = capex;
  const borrowing = -d("loan");
  const shares = -d("commonStock");
  const dividends = -d("retainedEarnings");
  const cff = borrowing + shares + dividends;
  const cfTotal = cfo + cfi + cff;
  const deltaCash = b.cash - opening.cash;

  return {
    bs: [
      { id: "cash", label: "Cash", value: b.cash },
      { id: "receivables", label: "Accounts receivable", value: b.receivables },
      { id: "inventory", label: "Inventory", value: b.inventory },
      { id: "equipment", label: "Equipment, at cost", value: b.equipment },
      { id: "accumDep", label: "Accumulated depreciation", value: b.accumDep, sub: true },
      { id: "assets", label: "Total assets", value: assets, total: true },
      { id: "payables", label: "Accounts payable", value: natural(b, "payables") },
      { id: "loan", label: "Bank loan", value: natural(b, "loan") },
      { id: "liabilities", label: "Total liabilities", value: liabilities, total: true },
      { id: "commonStock", label: "Common stock", value: natural(b, "commonStock") },
      { id: "retainedEarnings", label: "Retained earnings", value: retained },
      { id: "equity", label: "Total equity", value: equity, total: true },
      { id: "le", label: "Total liabilities and equity", value: liabilities + equity, total: true },
    ],
    is: [
      { id: "revenue", label: "Revenue", value: revenue },
      { id: "cogs", label: "Cost of goods sold", value: cogs },
      { id: "gross", label: "Gross profit", value: gross, total: true },
      { id: "depreciation", label: "Depreciation", value: dep },
      { id: "ebit", label: "Operating income (EBIT)", value: ebit, total: true },
      { id: "interest", label: "Interest expense", value: interest },
      { id: "pretax", label: "Pretax income", value: pretax, total: true },
      { id: "tax", label: "Income tax", value: tax },
      { id: "netIncome", label: "Net income", value: netIncome, total: true },
    ],
    cf: [
      { id: "netIncome", label: "Net income", value: netIncome },
      { id: "addBack", label: "Add back depreciation", value: addBack, sub: true },
      { id: "dReceivables", label: "Less increase in receivables", value: dReceivables, sub: true },
      { id: "dInventory", label: "Less increase in inventory", value: dInventory, sub: true },
      { id: "dPayables", label: "Plus increase in payables", value: dPayables, sub: true },
      { id: "cfo", label: "Cash from operations (CFO)", value: cfo, total: true },
      { id: "capex", label: "Purchases of equipment", value: capex },
      { id: "cfi", label: "Cash from investing (CFI)", value: cfi, total: true },
      { id: "borrowing", label: "Borrowing", value: borrowing },
      { id: "shares", label: "Shares issued", value: shares },
      { id: "dividends", label: "Dividends paid", value: dividends },
      { id: "cff", label: "Cash from financing (CFF)", value: cff, total: true },
      { id: "netChange", label: "Net change in cash", value: cfTotal, total: true },
      { id: "cashStart", label: "Cash at start of period", value: opening.cash },
      { id: "cashEnd", label: "Cash at end of period", value: opening.cash + cfTotal, total: true },
    ],
    check: {
      assets,
      liabilities,
      equity,
      gap: assets - (liabilities + equity),
      cfo,
      cfi,
      cff,
      cfTotal,
      cashStart: opening.cash,
      cashNow: b.cash,
      deltaCash,
      cashGap: cfTotal - deltaCash,
    },
  };
}

const EPS = 1e-9;

/** Rows whose value moved between two versions of the same statement, with the change. */
export function rowChanges(before: readonly Row[], after: readonly Row[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const r of after) {
    const prev = before.find((x) => x.id === r.id)?.value ?? 0;
    if (Math.abs(r.value - prev) > EPS) out.set(r.id, r.value - prev);
  }
  return out;
}

export type StatementId = "bs" | "is" | "cf";
export type CashMove = "up" | "down" | "same";

/** Which statements an entry touched (any line moved), and which way cash went. */
export function effects(before: Statements, after: Statements): { statements: Record<StatementId, boolean>; cash: CashMove } {
  const dCash = after.check.cashNow - before.check.cashNow;
  return {
    statements: {
      bs: rowChanges(before.bs, after.bs).size > 0,
      is: rowChanges(before.is, after.is).size > 0,
      cf: rowChanges(before.cf, after.cf).size > 0,
    },
    cash: dCash > EPS ? "up" : dCash < -EPS ? "down" : "same",
  };
}

export const isBalanced = (c: Check) => Math.abs(c.gap) < EPS && Math.abs(c.cashGap) < EPS;

/** "$1,250k", "−$40k". */
export function money(v: number): string {
  const a = Math.abs(v);
  if (a < EPS) return "$0";
  const s = a.toLocaleString("en-US", { maximumFractionDigits: a % 1 === 0 ? 0 : 1 });
  return `${v < -EPS ? "−" : ""}$${s}k`;
}

const sideWord = (s: Side) => (s === "debit" ? "debit" : "credit");

/**
 * Says where an edited entry breaks the books: which lines differ from the script, by how much
 * debits and credits disagree, and how that shows up on the balance sheet and the cash flow
 * statement. Empty when the posted entry is the scripted one.
 */
export function diagnose(t: Txn, posted: readonly Line[], before: Statements, after: Statements): string {
  const edits = t.lines
    .map((l, i) => ({ l, to: posted[i]?.amount ?? l.amount }))
    .filter(({ l, to }) => Math.abs(l.amount - to) > EPS)
    .map(({ l, to }) =>
      to === 0
        ? `you dropped the ${sideWord(l.side)} to ${ACCOUNTS[l.account].name} (${money(l.amount)})`
        : `you changed the ${sideWord(l.side)} to ${ACCOUNTS[l.account].name} from ${money(l.amount)} to ${money(to)}`,
    );
  if (edits.length === 0) return "";
  const what = edits.join(" and ");
  const tot = totals(posted);
  if (tot.balanced) {
    return `This entry still balances (debits and credits are both ${money(tot.debits)}), so both checks pass, even though ${what}. Double entry catches one-sided mistakes, not wrong amounts: a balanced entry with the wrong numbers sails through.`;
  }
  const larger = tot.diff > 0 ? "debits" : "credits";
  const gap = after.check.gap;
  const cfStep = after.check.cfTotal - before.check.cfTotal;
  const cashStep = after.check.cashNow - before.check.cashNow;
  const bsText =
    gap > 0
      ? `Assets now exceed liabilities plus equity by ${money(gap)}.`
      : `Liabilities plus equity now exceed assets by ${money(-gap)}.`;
  const cfText =
    `The cash flow statement is built from the non-cash accounts, so it reports a ${money(cfStep)} change in cash for this entry, ` +
    `while the cash account itself moved ${money(cashStep)}: the statement no longer ties to the balance sheet.`;
  return `Out of balance: ${what}. The entry's debits are ${money(tot.debits)} and its credits ${money(tot.credits)}, so the ${larger} are ${money(Math.abs(tot.diff))} larger. ${bsText} ${cfText} Fix it by making debits equal credits, or restore the entry.`;
}
