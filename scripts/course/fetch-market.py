#!/usr/bin/env python3
"""
Fills the course's market figures, all on one as-of date, in content/course/data/:

  apple.json   market.sharePrice, market.beta, market.impliedVol, market.riskFreeRate,
               market.equityRiskPremium
  macro.json   the FRED series (DGS10, DGS2, DFF, CPIAUCSL as a change from a year earlier, UNRATE)
  peers.json   each peer's marketCap (closing price x diluted shares from its 10-K)

Sources:
  FRED (Federal Reserve Bank of St. Louis) API            needs FRED_API_KEY
  Financial Modeling Prep end-of-day prices               needs FMP_API_KEY
  Cboe VXAPL index history (30-day implied volatility of Apple options)
  Aswath Damodaran's implied equity risk premium by month (ERPbymonth.xlsx)

Standard library only. Run after fetch-sec.py, which keeps the values this script writes:

    FRED_API_KEY=... FMP_API_KEY=... python3 scripts/course/fetch-market.py [YYYY-MM-DD]

The as-of date defaults to AS_OF below. Use the last trading day of a month: beta is measured on
month-end prices, and Damodaran's estimate for the first of the next month is computed from that
day's close.
"""

from __future__ import annotations

import csv
import datetime as dt
import io
import json
import os
import re
import sys
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path
from xml.etree import ElementTree

AS_OF = "2026-11-30"
DATA = Path(__file__).resolve().parents[2] / "content" / "course" / "data"
UA = "Course data build"

FRED_SERIES = {
    # FRED id: units transformation (lin = as published, pc1 = percent change from a year earlier)
    "DGS10": "lin",
    "DGS2": "lin",
    "DFF": "lin",
    "CPIAUCSL": "pc1",
    "UNRATE": "lin",
}
VXAPL_CSV = "https://cdn.cboe.com/api/global/us_indices/daily_prices/VXAPL_History.csv"
ERP_XLSX = "https://pages.stern.nyu.edu/~adamodar/pc/implprem/ERPbymonth.xlsx"
# Labels that name what the source measures, in place of fetch-sec.py's placeholders.
LABELS = {
    "market.sharePrice": "AAPL closing share price",
    "market.impliedVol": "AAPL 30-day implied volatility (Cboe VXAPL index)",
    "market.riskFreeRate": "10-year U.S. Treasury yield",
}
SOURCES = {
    "market-fmp": {
        "title": "Financial Modeling Prep, end-of-day stock and index prices",
        "url": "https://site.financialmodelingprep.com/developer/docs",
    },
    "market-cboe": {
        "title": "Cboe, Apple VIX index (VXAPL), the 30-day implied volatility of Apple options",
        "url": "https://www.cboe.com/us/indices/dashboard/vxapl/",
    },
    # Same title and link as macro.json's DGS10, so a page that uses both credits FRED once.
    "market-fred-dgs10": {"title": "FRED series DGS10", "url": "https://fred.stlouisfed.org/series/DGS10"},
    "market-damodaran": {
        "title": "Aswath Damodaran (NYU Stern), implied equity risk premium for the S&P 500, by month",
        "url": "https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/implpr.html",
    },
}


def get(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=90) as r:
        return r.read()


def need(name: str) -> str:
    value = os.environ.get(name)
    if not value:
        sys.exit(f"Set {name} first (see the docstring).")
    return value


def long_date(d: dt.date) -> str:
    return f"{d:%b} {d.day}, {d.year}"


def month(day: str) -> str:
    return f"{dt.date.fromisoformat(day):%B %Y}"


# --- FRED ---------------------------------------------------------------------------------------


def fred(series: str, units: str, as_of: str, key: str) -> tuple[str, float, list[str]]:
    """The latest value on or before as_of, its date, and the later dates FRED shows as missing."""
    q = urllib.parse.urlencode(
        {
            "series_id": series,
            "api_key": key,
            "file_type": "json",
            "observation_end": as_of,
            "sort_order": "desc",
            "limit": 40,
            "units": units,
        }
    )
    obs = json.loads(get(f"https://api.stlouisfed.org/fred/series/observations?{q}"))["observations"]
    missing = []
    for o in obs:
        if o["value"] != ".":
            return o["date"], round(float(o["value"]), 2), missing
        missing.append(o["date"])
    raise SystemExit(f"FRED {series}: no value on or before {as_of}")


# --- Prices (Financial Modeling Prep) -----------------------------------------------------------


def fmp(path: str, key: str, **params: str) -> list[dict]:
    q = urllib.parse.urlencode({**params, "apikey": key})
    return json.loads(get(f"https://financialmodelingprep.com/stable/{path}?{q}"))


def close_on(symbol: str, day: str, key: str) -> float:
    rows = fmp("historical-price-eod/full", key, symbol=symbol, **{"from": day, "to": day})
    if not rows or rows[0]["date"] != day:
        raise SystemExit(f"No {symbol} close on {day}: is it a trading day?")
    return rows[0]["close"]


def month_ends(rows: list[dict], field: str) -> dict[str, float]:
    """Last price in each calendar month, keyed "YYYY-MM"."""
    out: dict[str, tuple[str, float]] = {}
    for r in rows:
        m = r["date"][:7]
        if m not in out or r["date"] > out[m][0]:
            out[m] = (r["date"], r[field])
    return {m: v for m, (_, v) in out.items()}


def beta(as_of: dt.date, key: str) -> tuple[float, str, str]:
    start = dt.date(as_of.year - 5, as_of.month, 1) - dt.timedelta(days=10)
    span = {"from": start.isoformat(), "to": as_of.isoformat()}
    stock = month_ends(fmp("historical-price-eod/dividend-adjusted", key, symbol="AAPL", **span), "adjClose")
    index = month_ends(fmp("historical-price-eod/full", key, symbol="^GSPC", **span), "close")
    months = sorted(set(stock) & set(index))[-61:]
    if len(months) < 61:
        raise SystemExit(f"Beta needs 61 month-ends, found {len(months)}")
    rs = [stock[b] / stock[a] - 1 for a, b in zip(months, months[1:])]
    rm = [index[b] / index[a] - 1 for a, b in zip(months, months[1:])]
    ms, mm = sum(rs) / len(rs), sum(rm) / len(rm)
    cov = sum((x - ms) * (y - mm) for x, y in zip(rs, rm))
    var = sum((y - mm) ** 2 for y in rm)
    return round(cov / var, 2), months[0], months[-1]


# --- Cboe VXAPL ---------------------------------------------------------------------------------


def vxapl(as_of: dt.date) -> float:
    want = f"{as_of:%m/%d/%Y}"
    for row in csv.DictReader(io.StringIO(get(VXAPL_CSV).decode())):
        if row["DATE"] == want:
            return round(float(row["CLOSE"]) / 100, 4)
    raise SystemExit(f"No VXAPL close on {as_of}")


# --- Damodaran's implied ERP (a small .xlsx reader, standard library only) ----------------------

NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}


def xlsx_rows(data: bytes, sheet_name: str) -> tuple[list[dict[str, str]], dt.date]:
    """A sheet's cell values by column letter, and the date that day number 0 stands for."""
    z = zipfile.ZipFile(io.BytesIO(data))
    shared = []
    if "xl/sharedStrings.xml" in z.namelist():
        for si in ElementTree.fromstring(z.read("xl/sharedStrings.xml")).findall("m:si", NS):
            shared.append("".join(t.text or "" for t in si.iter(f"{{{NS['m']}}}t")))
    book = ElementTree.fromstring(z.read("xl/workbook.xml"))
    rels = ElementTree.fromstring(z.read("xl/_rels/workbook.xml.rels"))
    target = {r.get("Id"): r.get("Target") for r in rels}
    rid = next(
        s.get("{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id")
        for s in book.find("m:sheets", NS)
        if s.get("name") == sheet_name
    )
    pr = book.find("m:workbookPr", NS)
    # Workbooks saved by Excel for Mac may count days from 1904 rather than 1900.
    date1904 = pr is not None and pr.get("date1904") in ("1", "true")
    epoch = dt.date(1904, 1, 1) if date1904 else dt.date(1899, 12, 30)
    path = "xl/" + target[rid].lstrip("/").removeprefix("xl/")
    rows = []
    for row in ElementTree.fromstring(z.read(path)).iter(f"{{{NS['m']}}}row"):
        cells = {}
        for c in row.findall("m:c", NS):
            v = c.find("m:v", NS)
            if v is None:
                continue
            col = re.match(r"[A-Z]+", c.get("r")).group(0)
            cells[col] = shared[int(v.text)] if c.get("t") == "s" else v.text
        rows.append(cells)
    return rows, epoch


def damodaran_erp(as_of: dt.date) -> tuple[float, dt.date]:
    rows, epoch = xlsx_rows(get(ERP_XLSX), "Historical ERP")
    header = next(r for r in rows if r.get("A") == "Start of month")
    col = next(c for c, v in header.items() if v == "ERP (T12m)")
    best = None
    for r in rows:
        try:
            day = epoch + dt.timedelta(days=int(float(r["A"])))
        except (KeyError, ValueError):
            continue
        # The estimate for the 1st of a month uses the previous month's last close.
        if day <= as_of + dt.timedelta(days=4) and r.get(col):
            best = (round(float(r[col]), 4), day)
    if not best:
        raise SystemExit("No Damodaran ERP row on or before the as-of date")
    return best


# --- Write --------------------------------------------------------------------------------------


def main() -> None:
    as_of_s = sys.argv[1] if len(sys.argv) > 1 else AS_OF
    as_of = dt.date.fromisoformat(as_of_s)
    fred_key, fmp_key = need("FRED_API_KEY"), need("FMP_API_KEY")
    on = f"on {long_date(as_of)}"

    # Macro series
    macro_path = DATA / "macro.json"
    macro = json.loads(macro_path.read_text())
    for sid, units in FRED_SERIES.items():
        day, value, missing = fred(sid, units, as_of_s, fred_key)
        s = macro["series"][sid]
        s.update({"value": value, "asOf": day, "status": "FRED"})
        s.pop("note", None)
        if units == "pc1" and missing:
            s["note"] = (
                f"FRED has no change from a year earlier for {', '.join(month(d) for d in missing)}, because "
                f"the index for the same month a year before is missing. {month(day)} is the latest month "
                "with one."
            )
        print(f"FRED {sid}: {value} ({day})")
    macro["_readme"] = (
        "Macro series used in the course, keyed by FRED series ID. Filled by "
        "scripts/course/fetch-market.py from the FRED API: each value is the latest observation on or "
        f"before the course's market as-of date ({as_of_s}), and asOf is that observation's date "
        "(the first of the month for monthly series). Lessons read these with <Macro k=\"DGS10\" /> or "
        "in <Calc> as macro.DGS10."
    )
    macro["marketAsOf"] = as_of_s
    macro_path.write_text(json.dumps(macro, indent=2) + "\n")

    # Apple market figures. Sources are named once per provider: a page's credits list each once.
    apple_path = DATA / "apple.json"
    apple = json.loads(apple_path.read_text())
    price = close_on("AAPL", as_of_s, fmp_key)
    b, first, last = beta(as_of, fmp_key)
    iv = vxapl(as_of)
    rf_day, rf = fred("DGS10", "lin", as_of_s, fred_key)[:2]
    erp, erp_day = damodaran_erp(as_of)
    m0 = dt.date.fromisoformat(first + "-01")
    m1 = dt.date.fromisoformat(last + "-01")
    for sid, source in SOURCES.items():
        apple["sources"][sid] = {**source, "filed": None}
    entries = {
        "market.sharePrice": (price, long_date(as_of), "market-fmp"),
        "market.beta": (
            b,
            f"60 monthly returns from {m0:%b %Y} to {m1:%b %Y}, dividend-adjusted, against the S&P 500 index "
            "(calculated for the course)",
            "market-fmp",
        ),
        "market.impliedVol": (iv, long_date(as_of), "market-cboe"),
        "market.riskFreeRate": (round(rf / 100, 4), long_date(dt.date.fromisoformat(rf_day)), "market-fred-dgs10"),
        "market.equityRiskPremium": (
            erp,
            f"estimate for {long_date(erp_day)}, from the trailing 12-month cash yield",
            "market-damodaran",
        ),
    }
    for key, (value, period, sid) in entries.items():
        f = apple["figures"][key]
        f.update({"value": value, "period": period, "asOf": as_of_s, "source": sid, "status": "MARKET"})
        if key in LABELS:
            f["label"] = LABELS[key]
        f.pop("howToSource", None)
        print(f"{key}: {value} ({period})")
    apple["marketAsOf"] = as_of_s
    apple_path.write_text(json.dumps(apple, indent=2) + "\n")

    # Peers: market value
    peers_path = DATA / "peers.json"
    peers = json.loads(peers_path.read_text())
    for ticker, co in peers["companies"].items():
        figs = co["figures"]
        shares = figs["dilutedShares"]["value"]
        close = close_on(ticker, as_of_s, fmp_key)
        figs["marketCap"] = {
            "value": round(close * shares),
            "unit": "USD",
            "asOf": as_of_s,
            "price": close,
            "period": f"closing price {on} times diluted shares from the 10-K",
            "status": "MARKET",
            "source": {k: v for k, v in SOURCES["market-fmp"].items()},
        }
        print(f"peer {ticker}: close {close}, market cap {figs['marketCap']['value']:,}")
    peers["marketAsOf"] = as_of_s
    peers["_readme"] = (
        "Fundamentals for the comps table, from each company's latest 10-K on SEC EDGAR, generated by "
        "scripts/course/fetch-sec.py. marketCap is a closing price on marketAsOf times diluted shares, "
        "filled by scripts/course/fetch-market.py."
    )
    peers_path.write_text(json.dumps(peers, indent=2) + "\n")


if __name__ == "__main__":
    main()
