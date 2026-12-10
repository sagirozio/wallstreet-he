"""Israel housing page data (housing.json): the dwellings price index, rent, the consumer price index and the average monthly wage, all from the
Central Bureau of Statistics (CBS) public API.
- price indices, api.cbs.gov.il: 40010 dwellings prices (two-month periods, the month is the period's second month), 120460 rent (private, public and
  long-term regulated rent, a CPI item), 120010 CPI. With coef=true every value comes also on the 1993-average base, so one series runs across base changes.
- time series, apis.cbs.gov.il: 613004 average monthly wage per employee post, all employees, seasonally adjusted, current prices (National Insurance data).
Run: python scripts/housing.py  (writes housing.json; prints the last values)."""
import json, urllib.request, datetime, sys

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
    D["asOf"] = datetime.date.today().isoformat()
    D["src"] = {"dw": "הלמ\"ס, מדד מחירי דירות (קוד 40010)", "rent": "הלמ\"ס, שכר דירה במדד המחירים לצרכן (קוד 120460)", "cpi": "הלמ\"ס, מדד המחירים לצרכן (קוד 120010)", "wage": "הלמ\"ס לפי המוסד לביטוח לאומי, שכר חודשי ממוצע למשרת שכיר, מנוכה עונתיות (סדרה 613004)"}
    json.dump(D, open("housing.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    for k in ("dw", "rent", "cpi", "wage"): print(k, len(D[k]), D[k][0], D[k][-1])

if __name__ == "__main__":
    main()
