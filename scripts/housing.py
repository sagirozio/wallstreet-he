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
import pathlib
# the hand-typed numbers below live in manual.json (one place for every number a person must update, with the day it was last checked)
_M = json.loads((pathlib.Path(__file__).resolve().parent.parent / "manual.json").read_text(encoding="utf-8"))

# CBS quarterly averages, typed in by hand when a new quarter is published (mid-month press release "שינוי במחירי שוק הדירות" and the rent survey).
# price: average transaction price, free market (no government subsidy), 1-6 rooms. rent: average monthly rent, free-market rentals.
# Q3 2026: 2,286,700 and 5,132 (CBS release of 15.11.2026, as reported by Maariv, ice, Bizportal and moneyplan).
ANCHOR = _M["housing_anchor"]["value"]
# The median monthly wage per employee: National Insurance wage report (twice a year), typed in by hand. Half of the employees earn less.
MEDIAN = _M["housing_median"]["value"]
# Average interest on new mortgages, fixed-rate unlinked track (Bank of Israel monthly report), typed in by hand: the default of the page's investment calculator.
MORT = _M["housing_mort"]["value"]
# What borrowers do in practice: Bank of Israel figures, typed in by hand from publications that quote them (no API this script can reach).
# loan: the average new mortgage (June 2026, Bizportal 25.8.2026). yrs: the average term without balloon loans (27 for 2024 by the Bank of Israel, ice 5.2025;
# 26.9 in Bizportal 8.2026; 27 in Calcalist 7.2026). ltv: the average share the bank finances (2024, unchanged in the first half of 2025). pay / pay19: the
# average first monthly payment in 2025 and in 2019 (State Comptroller, June 2026). pti30 / pti30_19: the share of new mortgages whose payment is above 30% of
# the household's disposable income, 2025 and 2019 (Bizportal 25.8.2026).
REAL = _M["housing_real"]["value"]      # own / rent: share of households that own the dwelling they live in, or rent it; rentPaid: the average rent renting households paid