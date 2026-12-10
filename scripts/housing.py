"""Israel housing page data (housing.json): the dwellings price index, rent, the consumer price index and the average monthly wage, all from the
Central Bureau of Statistics (CBS) public API.
- price indices, api.cbs.gov.il: 40010 dwellings prices (two-month periods; the month is the period's FIRST month: 8 = August-September), 120460 rent (private, public and
  long-term regulated rent, a CPI item), 120010 CPI. With coef=true every value comes also on the 1993-average base, so one series runs across base changes.
- time series, apis.cbs.gov.il: 613004 average monthly wage per employee post, all employees, seasonally adjusted, current prices (National Insurance data).
- 70000 new dwellings price index: the API has it from 11-2018 only, on one base (a request that starts earlier answers HTTP 500).
- supply and sales, apis.cbs.gov.il (original data, not seasonally adjusted): new dwellings left for sale at the end of the month (574362) and months of supply
  (574500), both from 2019; dwellings sold in the month: new (574361), second-hand (574064), new with a government subsidy (574354, from 2019);
  by quarter (the period is the quarter's last month): dwellings started (974272), completed (974280), under active construction at the end of the quarter (574320).
- households (yearly survey, apis.cbs.gov.il): average net and gross money income a month and earners per household, all households (407997, 407969, 407955).
- ANCHOR: the CBS averages in shekels of one quarter (they are not in the API): the page moves them to the other quarters by the indices.
Run: python scripts/housing.py  (writes housing.json; prints the last values)."""
import json, urllib.request, datetime, sys

# CBS quarterly averages, typed in by hand when a new quarter is published (mid-month press release "שינוי במחירי שוק הדירות" and the rent survey).
# price: average transaction price, free market (no government subsidy), 1-6 rooms. rent: average monthly rent, free-market rentals.
# Q3 2026: 2,286,700 and 5,132 (CBS release of 15.11.2026, as reported by Maariv, ice, Bizportal and moneyplan).
ANCHOR = {"q": "2026-Q3", "price": 2286700, "rent": 5132}
# The median monthly wage per employee: National Insurance wage report (twice a year), typed in by hand. Half of the employees earn less.
MEDIAN = {"v": 10586, "period": "ינואר–יוני 2025"}
# Average interest on new mortgages, fixed-rate unlinked track (Bank of Israel monthly report), typed in by hand: the default of the page's investment calculator.
MORT = {"rate": 4.62, "asOf": "2026-08"}

# What borrowers do in practice: Bank of Israel figures, typed in by hand from publications that quote them (no API this script can reach).
# loan: the average new mortgage (June 2026, Bizportal 25.8.2026). yrs: the average term without balloon loans (27 for 2024 by the Bank of Israel, ice 5.2025;
# 26.9 in Bizportal 8.2026; 27 in Calcalist 7.2026). ltv: the average share the bank finances (2024, unchanged in the first half of 2025). pay / pay19: the
# average first monthly payment in 2025 and in 2019 (State Comptroller, June 2026). pti30 / pti30_19: the share of new mortgages whose payment is above 30% of
# the household's disposable income, 2025 and 2019 (Bizportal 25.8.2026).
REAL = {"loan": 1100000, "loanAsOf": "יוני 2026", "yrs": 27, "ltv": 53, "ltvAsOf": "2024", "pay": 5776, "pay19": 4200, "payAsOf": "2025", "pti30": 47, "pti30_19": 32,
        "own": 62.5, "rent": 32.7, "ownAsOf": "2024",   # own / rent: share of households that own the dwelling they live in, or rent it (household survey 2024)
        "rentPaid": 3924, "rentPaidAsOf": "2024"}        # the average monthly rent that renting households paid (the same survey)
# All households, household expenditure survey (yearly): average net money income a month, gross money income, earners in the household
HH = {"net": 407997, "gross": 407969, "earn": 407955}
# The newest survey, typed in by hand while the API does not have its year yet (2024 survey, CBS release 315/2026 of 13.10.2026)
HH_TYPED = {"y": 2024, "net": 22555, "gross": 27173, "earn": 1.5}

def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "wallstreeter.co.il housing page", "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=90) as r:
        return json.loads(r.read().decode("utf-8-sig"))

def index(code, start="01-2000"):
    """monthly values on the 1993-average base, oldest first: [["YYYY-MM", value], ...]"""
    out, url = {}, f"https://api.cbs.gov.il/index/data/price?id={code}&format=json&download=false&lang=he&startPeriod={start}&coef=true&PageSize=500"
    while url:
        d = get(url)
        for m in d.get("month", []):
            for x in m["date"]:
                v = x["currBase"]["value"] if x["currBase"]["baseDesc"] == "1993 ממוצע" else next((p["value"] for p in (x.get("prevBase") or []) if p["baseDesc"] == "1993 ממוצע"), None)
                if v: out[f"{x['year']}-{x['month']:02d}"] = round(v, 3)
        url = (d.get("paging") or {}).get("next_url")
    return sorted(out.items())

def index_raw(code, start):
    """an index the API serves on one base only: [["YYYY-MM", value], ...]; a second base means a rebase the page cannot chain, so stop"""
    out, url, bases = {}, f"https://api.cbs.gov.il/index/data/price?id={code}&format=json&download=false&lang=he&startPeriod={start}&PageSize=500", set()
    while url:
        d = get(url)
        for m in d.get("month") or []:
            for x in m["date"]:
                bases.add(x["currBase"]["baseDesc"]); out[f"{x['year']}-{x['month']:02d}"] = x["currBase"]["value"]
        url = (d.get("paging") or {}).get("next_url")
    assert len(bases) == 1, ("more than one base", code, bases)
    return sorted(out.items())

SUPPLY = {"unsold": 574362, "msup": 574500, "new": 574361, "old": 574064, "sub": 574354, "st": 974272, "dn": 974280, "act": 574320}

def series(sid, start="01-2000"):
    out, page = {}, 1
    while True:
        d = get(f"https://apis.cbs.gov.il/series/data/list?id={sid}&format=json&download=false&lang=he&startPeriod={start}&Page={page}&PageSize=500")
        ds = d["DataSet"]; obs = [o for s in ds["Series"] for o in s.get("obs", [])]
        for o in obs:
            if o.get("Value") is not None: out[o["TimePeriod"]] = o["Value"]
        pg = ds.get("paging") or d.get("paging") or {}
        if not pg.get("next_url") or not obs: break
        page += 1
    return sorted(out.items())

def main():
    D = {"dw": index(40010), "rent": index(120460), "cpi": index(120010), "wage": series(613004)}
    for k, v in D.items():
        assert len(v) > 60, (k, len(v))   # a short series means the API answered something unexpected: keep the old file
    D["dwn"] = index_raw(70000, "11-2018")
    for k, sid in SUPPLY.items(): D[k] = series(sid, "01-2011")
    for k in ("dwn", *SUPPLY):
        assert len(D[k]) > 40, (k, len(D[k]))
    y, q = ANCHOR["q"].split("-Q"); m = (int(q) - 1) * 3 + 1
    assert all(f"{y}-{m + i:02d}" in dict(D["dw"]) for i in (0, 1)), "the anchor quarter is not in the dwellings index"
    hh = {k: series(sid)[-1] for k, sid in HH.items()}
    assert len({v[0] for v in hh.values()}) == 1 and hh["net"][1] > 5000, hh   # the three figures are of the same survey year
    D["hh"] = {"y": int(hh["net"][0][:4]), **{k: v[1] for k, v in hh.items()}}
    if HH_TYPED["y"] > D["hh"]["y"]: D["hh"] = HH_TYPED
    D["anchor"] = ANCHOR; D["median"] = MEDIAN; D["mort"] = MORT; D["real"] = REAL
    D["asOf"] = datetime.date.today().isoformat()
    D = json.loads(json.dumps(D))
    try: old = json.load(open("housing.json", encoding="utf-8"))
    except Exception: old = None
    D["src"] = {"dw": "הלמ\"ס, מדד מחירי דירות (קוד 40010)", "rent": "הלמ\"ס, שכר דירה במדד המחירים לצרכן (קוד 120460)", "cpi": "הלמ\"ס, מדד המחירים לצרכן (קוד 120010)", "wage": "הלמ\"ס לפי המוסד לביטוח לאומי, שכר חודשי ממוצע למשרת שכיר, מנוכה עונתיות (סדרה 613004)",
                "dwn": "הלמ\"ס, מדד מחירי דירות חדשות (קוד 70000)", "supply": "הלמ\"ס, דירות בעסקאות נדל\"ן, התחלות וגמר בנייה (סדרות " + ", ".join(str(v) for v in SUPPLY.values()) + ")"}
    if old and {k: v for k, v in old.items() if k != "asOf"} == {k: v for k, v in D.items() if k != "asOf"}:   # same data: keep the file and its date
        print("no change"); return
    json.dump(D, open("housing.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    for k in ("dw", "rent", "cpi", "wage", "dwn", *SUPPLY): print(k, len(D[k]), D[k][0], D[k][-1])

if __name__ == "__main__":
    main()
