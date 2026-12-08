# Small Business Scorecard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A public Research page that scores about 60 small-business trades in Utah, Nevada and Colorado on loan failures, growth beyond population, crowding and resale, from a JSON snapshot built out of public data.

**Architecture:** A new `biz_er.scorecard` package in `us-business-er` reads the SBA 7(a) ingest output and Census bulk files, computes per-trade metrics and rule-based tags, and writes `small-business-scorecard.json`. The JSON is copied into the portfolio's `src/data/`, validated at build time, and rendered by an Astro page with an inline-SVG chart above a sortable, sector-grouped table.

**Tech Stack:** Python 3.13, DuckDB, PyArrow, pytest, ruff (`uv`); Astro 7, Tailwind 4, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-07-small-business-scorecard-design.md` (approved 2026-12-07).

## Global Constraints

- Aggregate numbers only: no business names or IDs in the page, the JSON or committed docs.
- Every new download needs Tanner's yes first, with its name, source and size. The Census API needs a key, so use the bulk files on www2.census.gov.
- SBA loans come from `BIZ_ER_DATA/interim/sba7a/{UT,NV,CO}.parquet`, with no linked records. Years are calendar years on `ApprovalDate`; geography is the borrower's state.
- Write-off rate: loans approved 2010–2019, `CHGOFF / (P I F + CHGOFF + EXEMPT)`, with Wilson 95% ranges. A new/established split is shown only with 30+ loans in each group, counting the whole denominator.
- Trade list: 4-digit NAICS codes with 100+ SBA loans approved 2010–2019 and finished or active, after mapping codes to the 2023 CBP vintage. Accept the count the rules give.
- Purchases: `Change of Ownership` loans approved 2018–2025 (8 full years), per 1,000 employer locations (CBP 2023) per year; median `GrossApproval`. Cancelled loans (`CANCLD`) don't count (my call: no loan was made).
- Growth: CBP **state** files, 2013 vs 2023, with population = the sum of county rows; per-resident change = `(E23/P23)/(E13/P13) − 1`, for locations and for jobs, pooled and per state.
- Suppressed jobs: if any state's jobs cell for a trade is suppressed in either year, the pooled jobs numbers, pay and the Consolidating and Fragmenting tags are blank, with a note. Location numbers still compute.
- Pay per job: `payroll × 1,000 / jobs` (payroll is in $1,000s), in 2023 dollars. The real change uses CPI-U annual averages 2013 = 232.957 and 2023 = 304.702 (BLS series CUUR0000SA0), kept as constants; no download.
- Median purchase loan is in nominal dollars and labeled so on the page.
- Solo share: `nonemployer firms / (nonemployer firms + CBP 2023 state locations)`; `null` where Census doesn't publish the trade.
- County crowding: CBP 2023 **county** files, counties with 25,000+ residents, `(county locations / county pop) ÷ (state locations / state pop)`, where state totals sum all of that state's county rows.
- Codes without a one-to-one 2013 → 2023 bridge: loan numbers stay; growth is blank with the note "Industry code changed between 2013 and 2023"; no chart dot.
- Tag rules, exactly:
  - **Buy, don't start:** new rate ≥ 2× established, two-proportion p < 0.05, 30+ loans in each group.
  - **Growing:** per-resident change ≥ +15%.
  - **Shrinking:** ≤ −10%.
  - **Consolidating:** ≤ +5%, and jobs per location up ≥ 15%.
  - **Fragmenting:** ≥ +20%, and jobs per location down.
  - **Often sold:** purchases per 1,000 locations in the top quarter of trades.
- Chart:
  - x label "Growth in businesses beyond population growth, 2013–23";
  - y label "New businesses' loans written off";
  - a line under the chart saying 0 means the trade kept pace with population, with the real figure;
  - dot color = the first of Buy, don't start → Shrinking → Consolidating → Fragmenting → Growing → Often sold → none.
- Page:
  - route `/research/small-business-scorecard`;
  - title "Small Business Scorecard";
  - eyebrow "Scorecard · Utah, Nevada, Colorado".
- Methods limits, all stated on the page:
  - SBA borrowers are not all businesses;
  - Census counts only businesses with employees;
  - growth is net, not survival;
  - dollars are adjusted with CPI-U;
  - this is not financial advice.
- No new npm dependencies and no new Python runtime dependencies. A one-off `uv run --with openpyxl` conversion is allowed.
- Python: type hints, dataclasses, `pathlib`, context managers; functions under 50 lines; files under 400 lines; no mutation of inputs.
- Portfolio logic lives in `src/lib/scorecard.mjs` with JSDoc types. The spec named `scorecard.ts`, but every node-tested lib on `main` is `.mjs`, and `node --test` runs it on Node 22 and 24 with no flags.
- Commits: conventional format, ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **A trade with under 30 new-business loans.** The split, Buy-don't-start and the chart dot are all absent, and the trade is listed under the chart. It is never shown as a 0% rate. Test in Task 5 and Task 7.
2. **Old NAICS codes** (such as the pre-2012 restaurant codes 722110 and 722211). They land in today's restaurant trade (7225), not dropped. Test in Task 2.
3. **Suppressed CBP job cells** (2013 `empflag` set, or an `emp_nf` of `D`, `S` or `N`), in one state only. The pooled jobs metrics are `null` with a note, never 0 and never a two-state total, and location metrics still compute. Test in Task 4.
4. **Any business name or loan ID reaching the JSON.** A privacy test walks every string. Test in Task 6.
5. **JavaScript off, dark mode and phone width.** The table shows in sector order and is readable; chart labels don't overlap. Checked in Task 11.

---

### Task 1: Workspaces, inputs and tracking

**Files:**
- Create: `BIZ_ER_DATA/external/scorecard-inputs/` (move `census-spike/` here)
- Create: `us-business-er/src/biz_er/scorecard/data/naics_{from}_{to}.csv`
- Create: portfolio `docs/superpowers/specs/2026-12-07-small-business-scorecard-design.md`, `docs/superpowers/plans/2026-12-07-small-business-scorecard.md` (copied from the old worktree)

- [ ] **Step 1: Make two worktrees from `origin/main`.** Use superpowers:using-git-worktrees.
  - `us-business-er`: branch `claude/small-business-scorecard`. Local `main` is stale; `origin/main` has `cli.py` and `ingest/`.
  - Portfolio: branch `feature/small-business-scorecard`. `origin/main` has the publication-style Research page. The layoffs tracker branch is not merged; don't build on it.
- [ ] **Step 2: Copy the spec and this plan into the portfolio worktree.** Commit: `docs: small business scorecard design and plan`.
- [ ] **Step 3: Onigiri.**
  - Add story under PORT-26: "The Small Business Scorecard is live on Research".
    - Body: "Done when: the scorecard page is live with Tanner's approval of the page and trade names."
    - Tasks: Tasks 7–10, then "Review: Tanner approves the scorecard page and trade names".
  - Add story under ER-56: "A public-data scorecard snapshot is built and tested".
    - Body: "Done when: the scorecard JSON is built from public data with tests and Tanner approves the trade list."
    - Tasks: Tasks 2–6, then "Review: Tanner approves the trade list and tag counts".
  - Both projects already have 4 stories in progress. Ask Tanner which to pause or finish before setting either new story to `working`.
- [ ] **Step 4: Ask Tanner to approve the downloads.** For each, give the name, source and size from `curl -sI` `content-length`.
  - `cbp13st.zip`, `cbp23st.zip` (www2.census.gov/programs-surveys/cbp/datasets/{year}/).
  - The latest Nonemployer Statistics state file (www2.census.gov/programs-surveys/nonemployer-statistics/datasets/).
  - The NAICS concordance workbooks that are needed (census.gov/naics/concordances).
  - The one-off `openpyxl` install via `uv run --with openpyxl`.
  - Wait for a yes.
- [ ] **Step 5: Download into `BIZ_ER_DATA/external/scorecard-inputs/`** and run `file` on each.
  - Expected: zip or CSV or XLSX, never HTML. The 2024 CBP file currently returns an HTML page.
- [ ] **Step 6: Confirm the 2023 CBP file's NAICS vintage.**
  - From the file layout documentation, or by checking that 2022-only codes (for example `4552`) are absent and 2017 codes (for example `4481`) are present.
  - Record it in the module docstring of Task 2.
- [ ] **Step 7: Convert only the concordances that link each NAICS vintage in the SBA codes to that vintage.**
  - Older vintages map forward; any newer vintage (2022 codes on recent loans) maps backward.
  - CBP 2013 uses NAICS 2012, so the 2012 → CBP-2023-vintage file also serves the growth bridge.
  - Write two-column CSVs (`from_code,to_code`, 6-digit) with a one-off `uv run --with openpyxl python <script>` kept in the scratchpad.
  - Commit the CSVs: `chore(scorecard): add Census NAICS concordances`.

### Task 2: NAICS mapping

**Files:**
- Create: `src/biz_er/scorecard/__init__.py`, `src/biz_er/scorecard/naics.py`
- Test: `tests/test_scorecard_naics.py`

**Interfaces:**
- Produces:
  - `load_concordance(path: Path) -> dict[str, frozenset[str]]`
  - `to_vintage(code: str, chain: Sequence[Mapping[str, frozenset[str]]], valid: frozenset[str], weight: Mapping[str, int]) -> tuple[str, bool] | None` returns the 4-digit code and whether the code split across more than one 4-digit successor.
  - `bridged(code4: str, concordance: Mapping[str, frozenset[str]]) -> bool`

- [ ] **Step 1: Write the failing tests**

```python
def test_valid_code_keeps_its_four_digits():
    assert to_vintage("722511", [], frozenset({"722511"}), {}) == ("7225", False)

def test_valid_code_is_never_remapped():
    chain = [{"722511": frozenset({"999999"})}]
    assert to_vintage("722511", chain, frozenset({"722511"}), {}) == ("7225", False)

def test_old_restaurant_codes_reach_7225():
    chain = [{"722110": frozenset({"722511"}), "722211": frozenset({"722513"})}]
    valid = frozenset({"722511", "722513"})
    assert to_vintage("722110", chain, valid, {}) == ("7225", False)
    assert to_vintage("722211", chain, valid, {}) == ("7225", False)

def test_codes_pass_through_maps_that_lack_them():
    chain = [{"111111": frozenset({"222222"})}, {"722110": frozenset({"722511"})}]
    assert to_vintage("722110", chain, frozenset({"722511"}), {}) == ("7225", False)

def test_split_goes_to_the_successor_with_most_locations_then_lowest_code():
    chain = [{"454111": frozenset({"455219", "459999"})}]
    valid = frozenset({"455219", "459999"})
    assert to_vintage("454111", chain, valid, {"4552": 10, "4599": 3}) == ("4552", True)
    assert to_vintage("454111", chain, valid, {"4552": 3, "4599": 3}) == ("4552", True)

def test_unmapped_code_is_none():
    assert to_vintage("999999", [], frozenset({"722511"}), {}) is None

def test_bridge_fails_when_any_code_crosses_the_four_digit_boundary():
    same = {"811111": frozenset({"811111"}), "811112": frozenset({"811114"})}
    moved = {"443142": frozenset({"449210"}), "443111": frozenset({"443111"})}
    assert bridged("8111", same) is True
    assert bridged("4431", moved) is False
```

- [ ] **Step 2:** Run `uv run pytest tests/test_scorecard_naics.py -q`. Expected: FAIL, the module is not found.
- [ ] **Step 3: Implement `naics.py`.**
  - A code already in `valid` returns at once.
  - Otherwise `to_vintage` applies each map in `chain` in order; codes a map doesn't key pass through. It stops once every code is in `valid`.
  - It then picks the successor 4-digit code with the highest `weight`, breaking ties by the lowest code.
  - `bridged` is False if any key or value starting with `code4` maps across to another 4-digit prefix.
- [ ] **Step 4:** Run the tests. Expected: PASS. Run `uv run ruff check src tests`.
- [ ] **Step 5:** Commit: `feat(scorecard): map NAICS codes across vintages`.

### Task 3: SBA loan metrics

**Files:**
- Create: `src/biz_er/scorecard/stats.py`, `src/biz_er/scorecard/sba.py`
- Test: `tests/test_scorecard_sba.py`

**Interfaces:**
- Consumes: `to_vintage` (Task 2), partially applied as a `Callable[[str], tuple[str, bool] | None]`.
- Produces:
  - `wilson(k: int, n: int, z: float = 1.96) -> tuple[float, float]`, which raises `ValueError` when `n == 0`.
  - `two_proportion_p(k1: int, n1: int, k2: int, n2: int) -> float`, two-sided with a pooled z via `math.erfc`.
  - `@dataclass(frozen=True) Loan(code4: str, year: int, status: str, age: str | None, amount: float, split: bool = False)`.
  - `age_group(value: str | None) -> str | None`, returning `"new"`, `"established"`, `"purchase"` or `None`.
  - `load_loans(paths: Sequence[Path], to_code4: Callable[[str], tuple[str, bool] | None]) -> tuple[Loan, ...]`.
  - `@dataclass(frozen=True) Rate(k: int, n: int, rate: float, low: float, high: float)`.
  - `@dataclass(frozen=True) TradeLoans(all: Rate, new: Rate | None, established: Rate | None, p_value: float | None, reassigned: int)`, where `reassigned` counts the trade's loans that reached it through a split.
  - `write_offs(loans, years=(2010, 2019)) -> dict[str, TradeLoans]`.
  - `purchases(loans, years=(2018, 2025)) -> dict[str, tuple[int, float]]`, giving the count and the median amount.

- [ ] **Step 1: Write the failing tests** (build `Loan` tuples by hand; one test writes a tiny parquet for `load_loans`):

```python
def test_wilson_and_two_proportion_known_values():
    assert wilson(5, 10) == pytest.approx((0.2366, 0.7634), abs=1e-4)
    assert wilson(0, 10) == pytest.approx((0.0, 0.2775), abs=1e-4)
    assert two_proportion_p(30, 100, 10, 100) == pytest.approx(0.000407, abs=2e-5)
    assert two_proportion_p(5, 10, 5, 10) == pytest.approx(1.0)
    with pytest.raises(ValueError):
        wilson(0, 0)

def test_age_groups():
    assert age_group("Startup, Loan Funds will Open Business") == "new"
    assert age_group("New Business or 2 years or less") == "new"
    assert age_group("Less than 3 years old but at least 2") == "established"
    assert age_group("Existing or more than 2 years old") == "established"
    assert age_group("Change of Ownership") == "purchase"
    assert age_group("Unanswered") is None and age_group(None) is None

def test_write_off_denominator_includes_active_and_skips_cancelled_and_other_years():
    loans = [L("CHGOFF", 2010, split=True), L("P I F", 2019), L("EXEMPT", 2015), L("CANCLD", 2012), L("CHGOFF", 2009), L("CHGOFF", 2020)]
    t = write_offs(loans)["8111"]
    assert (t.all.k, t.all.n, t.reassigned) == (1, 3, 1)

def test_split_needs_30_in_each_group():
    new, est = "New, Less than 1 Year old", "Existing, 5 or more years"
    short = write_offs([L("CHGOFF", 2012, age=new)] * 29 + [L("P I F", 2012, age=est)] * 40)["8111"]
    assert short.new is None and short.established is None and short.p_value is None
    full = write_offs([L("CHGOFF", 2012, age=new)] * 9 + [L("P I F", 2012, age=new)] * 21
                      + [L("CHGOFF", 2012, age=est)] * 3 + [L("EXEMPT", 2012, age=est)] * 27)["8111"]
    assert (full.new.k, full.new.n, full.established.k, full.established.n) == (9, 30, 3, 30)
    assert full.p_value == pytest.approx(two_proportion_p(9, 30, 3, 30))

def test_purchases_count_and_median_in_window():
    rows = [(2017, "P I F", 9.0), (2018, "P I F", 100.0), (2025, "EXEMPT", 300.0), (2026, "P I F", 5.0), (2020, "CANCLD", 7.0)]
    loans = [L(s, y, age="Change of Ownership", amount=a) for y, s, a in rows]
    assert purchases(loans)["8111"] == (2, 200.0)

def test_load_loans_parses_dates_amounts_and_maps_codes(tmp_path): ...
    # parquet with ApprovalDate "2015-03-02", GrossApproval "150000.00" and "$1,250.50",
    # one code mapping to None (dropped); asserts the Loan values
```

  `L(status, year, age=None, amount=0.0, code4="8111", split=False)` is a small helper in the test file.

- [ ] **Step 2:** Run `uv run pytest tests/test_scorecard_sba.py -q`. Expected: FAIL.
- [ ] **Step 3: Implement `stats.py` and `sba.py`.**
  - `load_loans` reads the columns `NaicsCode, ApprovalDate, LoanStatus, BusinessAge, GrossApproval` with DuckDB.
  - It strips `$` and `,` from amounts.
- [ ] **Step 4:** Run the tests and ruff. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(scorecard): SBA write-off and purchase metrics`.

### Task 4: Census metrics

**Files:**
- Create: `src/biz_er/scorecard/census.py`
- Test: `tests/test_scorecard_census.py`

**Interfaces:**
- Produces:
  - `@dataclass(frozen=True) Cbp(est: int, emp: int | None, payroll: int | None)`, where `None` means suppressed or not numeric.
  - `read_cbp(zip_path: Path, states: Collection[str]) -> dict[tuple[str, str, str], Cbp]`.
    - The key is `(state_fips, county_fips, code)`. State files have no county column; use `"000"`.
    - The code is 4-digit (`7225//` → `"7225"`) or 6-digit, plus `"all"` for `------`.
    - State files break rows out by legal form; keep only `lfo == "-"` (all forms) when the column exists.
  - `read_population(path: Path, year: int, states: Collection[str]) -> dict[tuple[str, str], int]`.
    - Uses county rows only (`SUMLEV == "050"`) and the `POPESTIMATE{year}` column; the key is `(state_fips, county_fips)`.
  - `read_nonemployer(path: Path, states: Collection[str]) -> dict[tuple[str, str], int]`, keyed by `(state_fips, code4)`; keep only all-legal-form rows if the file breaks them out.
  - `pool(cells: Iterable[Cbp]) -> Cbp` sums the cells; `emp` or `payroll` is `None` if any cell's is.
  - `@dataclass(frozen=True) Growth(locations: float | None, per_resident: float | None, jobs_per_resident: float | None, jobs_per_location: tuple[float | None, float | None], pay_per_job: float | None, real_pay_change: float | None, note: str | None)`.
  - `growth(start: Cbp, end: Cbp, pop: tuple[int, int], cpi: tuple[float, float]) -> Growth`.
  - `NO_BRIDGE: Growth`, all `None`, with the note "Industry code changed between 2013 and 2023".
  - `@dataclass(frozen=True) CountyRatio(state: str, name: str, ratio: float, locations: int)`.
  - `crowding(county_est: Mapping[tuple[str, str], int], county_pop: Mapping[tuple[str, str], int], names: Mapping[tuple[str, str], str], min_pop: int = 25_000) -> tuple[CountyRatio, ...]`.
    - The ratio compares each county with its own state, sorted by ratio.

- [ ] **Step 1: Write the failing tests.** Write tiny CBP CSVs inside zips in `tmp_path`, using the real 2013 and 2023 headers (`empflag` in 2013 only):

```python
def test_cbp_codes_and_suppression(tmp_path):
    rows = read_cbp(zip_2013(tmp_path), {"49"})
    assert rows[("49", "035", "7225")] == Cbp(1757, 33359, 485301)
    assert rows[("49", "035", "8111")].emp is None      # empflag "A", emp 0
    assert ("49", "035", "72251") not in rows           # 5-digit rows skipped
    assert rows[("49", "035", "all")].est == 29886

def test_state_file_keeps_all_legal_forms_only_and_reads_2023_flags(tmp_path):
    rows = read_cbp(state_zip_2023(tmp_path), {"49"})   # rows for lfo "-" and "C"; one emp_nf "D"
    assert rows[("49", "000", "7225")] == Cbp(5400, 98000, 2_100_000)   # the "-" row, not the "C" row
    assert rows[("49", "000", "2131")].emp is None

def test_pool_blanks_jobs_if_any_state_is_suppressed():
    assert pool([Cbp(10, 50, 900), Cbp(5, 20, 300)]) == Cbp(15, 70, 1200)
    assert pool([Cbp(10, 50, 900), Cbp(5, None, None)]) == Cbp(15, None, None)

def test_growth_formula_and_blank_jobs():
    g = growth(Cbp(100, 500, 10_000), Cbp(150, 900, 27_000), (1000, 1200), (232.957, 304.702))
    assert g.per_resident == pytest.approx(0.25) and g.locations == pytest.approx(0.5)
    assert g.jobs_per_resident == pytest.approx(0.5)
    assert g.jobs_per_location == (5.0, 6.0) and g.pay_per_job == pytest.approx(30_000)
    assert g.real_pay_change == pytest.approx(30_000 / (20_000 * 304.702 / 232.957) - 1)
    blank = growth(Cbp(100, None, None), Cbp(150, 900, 27_000), (1000, 1200), (232.957, 304.702))
    assert blank.per_resident == pytest.approx(0.25) and blank.jobs_per_resident is None
    assert blank.jobs_per_location == (None, None) and blank.pay_per_job is None and blank.note

def test_crowding_ratio_skips_small_counties():
    est = {("49", "001"): 10, ("49", "003"): 30, ("49", "005"): 1}
    pop = {("49", "001"): 100_000, ("49", "003"): 100_000, ("49", "005"): 5_000}
    out = crowding(est, pop, {k: k[1] for k in pop})
    assert [c.name for c in out] == ["001", "003"]
    assert out[0].ratio == pytest.approx((10 / 100_000) / (41 / 205_000))

def test_population_reads_county_rows_only(tmp_path): ...
```

- [ ] **Step 2:** Run `uv run pytest tests/test_scorecard_census.py -q`. Expected: FAIL.
- [ ] **Step 3: Implement `census.py`.**
  - Read with the `csv` module through `zipfile`, using `latin-1` encoding.
  - `emp` is `None` when the 2013 `empflag` is non-empty, `emp_nf` is `D`, `S` or `N`, or `emp` is not numeric. `payroll` follows `ap_nf` the same way.
  - Any jobs-based value is `None` when either year's `emp` is `None`; payroll likewise for pay.
- [ ] **Step 4:** Run the tests and ruff. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(scorecard): Census growth and crowding metrics`.

### Task 5: Tags

**Files:**
- Create: `src/biz_er/scorecard/tags.py`
- Test: `tests/test_scorecard_tags.py`

**Interfaces:**
- Consumes: `TradeLoans` (Task 3) and `Growth` (Task 4).
- Produces:
  - `TAG_ORDER: tuple[str, ...] = ("Buy, don't start", "Shrinking", "Consolidating", "Fragmenting", "Growing", "Often sold")`.
  - `TAG_RULES: tuple[tuple[str, str], ...]`, each a tag and its rule sentence for the page.
  - `often_sold_cutoff(rates: Sequence[float]) -> float`, the upper quartile via `statistics.quantiles(n=4)[2]`.
  - `tags(loans: TradeLoans, growth: Growth | None, sold_rate: float | None, cutoff: float) -> tuple[str, ...]`, in `TAG_ORDER`.

- [ ] **Step 1: Write the failing tests.** Hand-built `TradeLoans` and `Growth` sit exactly on each threshold:
  - Growing at +0.15 yes and +0.1499 no.
  - Shrinking at −0.10 yes and −0.0999 no.
  - Consolidating at +0.05 with jobs per location +15% yes; at +0.0501 no.
  - Fragmenting at +0.20 with jobs per location falling yes; at +0.20 with jobs per location equal, no.
  - Buy, don't start: yes at a ratio of exactly 2.0 with p 0.01 and 30 loans in each group. No at 2.0 when either group has 29 loans (split is `None`). No at p 0.06.
  - `growth=None` or `per_resident=None` (the `NO_BRIDGE` case) means no Growing, Shrinking, Consolidating or Fragmenting.
  - `jobs_per_location` containing `None` means no Consolidating or Fragmenting, while Growing and Shrinking still apply.
  - Often sold at the cutoff yes, and below it no.
  - Salons case: Growing and Fragmenting together, returned in `TAG_ORDER`.
- [ ] **Step 2:** Run `uv run pytest tests/test_scorecard_tags.py -q`. Expected: FAIL.
- [ ] **Step 3:** Implement `tags.py`, with the rule sentences copied from Global Constraints.
- [ ] **Step 4:** Run the tests and ruff. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(scorecard): rule-based tags`.

### Task 6: Assemble the snapshot, names and CLI

**Files:**
- Create: `src/biz_er/scorecard/labels.py`, `src/biz_er/scorecard/build.py`
- Modify: `src/biz_er/cli.py` (add the `scorecard` command)
- Test: `tests/test_scorecard_build.py`

**Interfaces:**
- Consumes: Tasks 2–5.
- Produces the CLI `biz-er scorecard --states UT NV CO [--out PATH]`. The default `--out` is `BIZ_ER_DATA/scorecard/small-business-scorecard.json`.
- Produces `build_scorecard(inputs: ScorecardInputs) -> dict` and `write_scorecard(data: dict, out: Path) -> None`.
- `ScorecardInputs` is a frozen dataclass of input paths and CPI values.
- `labels.SECTORS: dict[str, str]` uses 2-digit plain names. `"31"`–`"33"`, `"44"`–`"45"` and `"48"`–`"49"` each share one name.
- `labels.TRADE_NAMES: dict[str, str]` holds a plain name per trade code.
- The JSON, `schema_version` 1, consumed by Tasks 7–10:

```json
{
  "schema_version": 1,
  "generated_at": "2026-12-07T00:00:00Z",
  "states": ["CO", "NV", "UT"],
  "years": {"loans": [2010, 2019], "purchases": [2018, 2025], "census": [2013, 2023], "solo": 2023},
  "population": {"start": 10942645, "end": 12572576, "change": 0.149},
  "sources": [{"name": "SBA 7(a) loan data", "detail": "FY2000–present FOIA file", "url": "https://data.sba.gov/"}],
  "tag_order": ["Buy, don't start", "Shrinking", "Consolidating", "Fragmenting", "Growing", "Often sold"],
  "tag_rules": [{"tag": "Growing", "rule": "Locations per resident up 15% or more, 2013–2023."}],
  "trades": [{
    "code": "8111", "name": "Auto repair", "sector": "Repair and personal services",
    "loans": {"all": {"k": 39, "n": 696, "rate": 0.056, "low": 0.041, "high": 0.076},
              "new": {"k": 17, "n": 177, "rate": 0.096, "low": 0.061, "high": 0.149},
              "established": {"k": 18, "n": 500, "rate": 0.036, "low": 0.023, "high": 0.056},
              "p_value": 0.002, "reassigned": 0},
    "purchases": {"count": 80, "per_1000_per_year": 1.5, "median_loan": 650000},
    "growth": {"locations": 0.19, "per_resident": 0.04, "jobs_per_resident": 0.31,
               "jobs_per_location": [5.7, 6.3], "pay_per_job": 52293, "real_pay_change": 0.18, "note": null},
    "by_state": {"CO": {"per_resident": 0.03, "jobs_per_resident": 0.2, "locations_end": 3433}},
    "solo_share": 0.41,
    "counties": [{"state": "CO", "name": "Denver County", "ratio": 1.12, "locations": 410}],
    "tags": ["Buy, don't start"]
  }]
}
```

  The values above are illustrative only. Any metric that can't be computed is `null`, and `new`/`established` are `null` below the split rule.

- [ ] **Step 1: Write the failing tests**, building a full synthetic input set in `tmp_path`.
  - The output has `schema_version` 1, the keys above and a trade list sorted by sector, then name.
  - A code with 99 loans in the write-off window is absent; one with 100 is present (`MIN_LOANS = 100`).
  - A trade with 29 new loans has `"new": null` and no Buy-don't-start tag.
  - A trade whose 2013 code has no bridge (`bridged` is False) keeps its `loans`, and its `growth` is `NO_BRIDGE`, with no Growing, Shrinking, Consolidating or Fragmenting tag.
  - A trade missing from `TRADE_NAMES` makes `build_scorecard` raise `KeyError` naming the code.
  - **Privacy:** walk every string in the JSON and assert that none equals a `BorrName` or `LocationID` from the fixture parquet. No key is in `{"BorrName", "LocationID", "unique_id", "BorrStreet"}`.
  - `main(["scorecard", "--states", "UT", "--out", str(path)])` writes the file.
- [ ] **Step 2:** Run `uv run pytest tests/test_scorecard_build.py -q`. Expected: FAIL.
- [ ] **Step 3: Implement `build.py` and the CLI command.**
  - The CPI values are constants in `build.py`, with the BLS series in a comment.
  - Growth and per-state numbers come from the state files (pooled with `pool`); crowding comes from the 2023 county files.
- [ ] **Step 4: Run on the real inputs.**
  - Expected: a `KeyError` for each code without a name. Write plain names for every trade in `TRADE_NAMES`, with the NAICS title kept in a comment, and rerun.
  - Print aggregates only: the trade count, trades with a split, counts per tag, trades without a bridge, and the largest `reassigned`.
- [ ] **Step 5:** Run the full suite `uv run pytest -q` and ruff. Expected: PASS.
- [ ] **Step 6:** Commit: `feat(scorecard): build the scorecard snapshot and CLI`.

### Task 7: Portfolio data and validator

**Files:**
- Create: `src/data/small-business-scorecard.json` (copied from Task 6's output), `src/lib/scorecard.mjs`
- Test: `tests/scorecard.test.mjs`

**Interfaces:**
- Consumes: the JSON schema in Task 6.
- Produces:
  - `validateScorecard(data) -> data`, which throws `Error('scorecard: <reason>')` on a wrong `schema_version`, an empty or missing `trades`, or a trade without `code`, `name` or `sector`.
  - `chartPoints(trades, tagOrder) -> { points: {code, name, x, y, tag}[], offChart: string[] }`.
    - `x = growth.per_resident`, `y = loans.new.rate`, and `tag` is the first match in `tagOrder`, or `null`.
    - A trade lacking either value goes to `offChart`, listed by name.
  - `sortTrades(trades, key, direction) -> trades[]`, a new array.
    - Keys: `name`, `new`, `established`, `per_resident`, `jobs_per_location`, `per_1000_per_year`, `solo_share`.
    - Nulls sort last in both directions.

- [ ] **Step 1: Write the failing tests** with `node:test` and `assert`.
  - `validateScorecard({schema_version: 2, trades: [{}]})` throws a message containing "schema_version".
  - An empty `trades` throws.
  - `chartPoints` puts a trade with `loans.new === null` in `offChart`.
  - The strongest tag is `"Buy, don't start"` when the tags are `["Growing", "Buy, don't start"]`.
  - `sortTrades` doesn't mutate its input and puts nulls last for both `asc` and `desc`.
- [ ] **Step 2:** Run `node --test tests/scorecard.test.mjs`. Expected: FAIL.
- [ ] **Step 3:** Implement `scorecard.mjs` with JSDoc types, and copy the JSON.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(research): scorecard snapshot and validator`.

### Task 8: Scorecard chart component

**Files:**
- Create: `src/components/ScorecardChart.astro`

**Interfaces:**
- Consumes: `chartPoints` (Task 7).
- Props: `{ points, offChart, populationChange: number }`.

- [ ] **Step 1: Build an inline-SVG scatter chart.**
  - For reference, read `git show feature/layoffs-tracker:src/components/TrackerChart.astro`. That branch isn't merged, so copy the approach, not the file.
  - Axis labels exactly as in Global Constraints, and a vertical line at x = 0.
  - Under the chart: "0 means the trade kept pace with population (+{populationChange as %})."
  - Dot colors by tag from the page's CSS custom properties, with a legend.
  - Each dot has a `<title>` with the trade name and both values.
  - The `offChart` names are listed below the chart.
  - Which dots carry text labels is the builder's call, with no overlapping text.
- [ ] **Step 2:** Run `npm run check`. Expected: no errors.
- [ ] **Step 3:** Commit: `feat(research): scorecard chart`.

### Task 9: Scorecard page

**Files:**
- Create: `src/pages/research/small-business-scorecard.astro`, `src/styles/scorecard.css`

**Interfaces:**
- Consumes: the JSON via `validateScorecard`, `ScorecardChart` (Task 8) and `sortTrades` (Task 7).
- Uses `PublicationLayout` (`section="research"`), as `research.astro` does.

- [ ] **Step 1: Header.**
  - The eyebrow and title from Global Constraints.
  - One headline sentence computed from the data: how many trades are tagged Buy, don't start, out of how many with a split.
- [ ] **Step 2: Chart, then the table.**
  - The table is grouped by sector, with columns: trade (plain name, with the NAICS code in small text), written off new / established (rate and range), growth beyond population, jobs per location 2013 → 2023, sold per 1,000 a year with the median purchase loan (headed "nominal $"), solo share, tags.
  - Column headers are `<button>`s that sort through a processed Astro `<script>` importing `sortTrades`. While sorted, sector headers are hidden.
  - Without JavaScript, the server-rendered order (sector, then name) stands.
  - Each trade row is followed by a full-width row holding a `<details>` element: "Crowding by county". It lists the 5 thinnest and 5 most crowded large counties, with ratio and state, and the count at 1.5× or more.
  - `null` renders as "—", with the growth `note` in small text.
- [ ] **Step 3: Methods.**
  - The sources with years and links, from the JSON.
  - Every tag rule, from `tag_rules`.
  - The limits list from Global Constraints.
  - The "Often sold" footnote about businesses without employees.
- [ ] **Step 4: Run the checks CI runs** (`.github/workflows/deploy.yml`).

```bash
npm run check && npm test
npm run build -- --base / --site https://portfolio.example
python3 tests/check-build.py --base / --site https://portfolio.example
python3 tests/check-metadata.py --base / --site https://portfolio.example
npm run build
python3 tests/check-build.py --base /portfolio --site https://tanner-k.github.io
python3 tests/check-metadata.py --base /portfolio --site https://tanner-k.github.io
```

  - Expected: all pass. Then make the build fail on purpose: temporarily set `schema_version` to 2, confirm `npm run build` fails, and restore it.
- [ ] **Step 5:** Commit: `feat(research): small business scorecard page`.

### Task 10: Research page entry

**Files:**
- Modify: `src/pages/research.astro` (runway stops and the Independent studies section)

- [ ] **Step 1: Add the runway stop** `{ id: 'scorecard-study', label: 'Small business scorecard', chapter: 'scorecard' }` after the Deere stop.
- [ ] **Step 2: Add the article.**
  - Add an `<article class="research-case-study" data-runway-chapter="scorecard">` in Independent studies, after Deere.
  - Contents: an `h3` "Small Business Scorecard", the headline sentence, two metrics read from the JSON (trades scored, and trades tagged Buy, don't start), and a link to the page via `sitePath`.
- [ ] **Step 3:** Run the Task 9 Step 4 commands. Expected: pass.
- [ ] **Step 4:** Commit: `feat(research): link the scorecard from Research`.

### Task 11: Visual check and review

- [ ] **Step 1: Check in the dev server.**
  - Start it through `.claude/launch.json` with `preview_start`.
  - Check `/portfolio/research/small-business-scorecard` and `/portfolio/research` in light and dark, at desktop and 375 px width, and with JavaScript disabled.
  - Confirm the Review Focus items 1 and 5.
- [ ] **Step 2: Fix any problems in the owning task's files**, rerun the Task 9 checks, and commit `fix(research): ...`.
- [ ] **Step 3: Send Tanner** screenshots of the chart, the table and one open county row, plus the trade-name list for review.
  - The Onigiri review tasks stay open until he approves.
