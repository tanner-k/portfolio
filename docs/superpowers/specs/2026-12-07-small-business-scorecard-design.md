# Small Business Scorecard — design

Date: 2026-12-07. Status: approved 2026-12-07 ("Approve design").

## Why

People who want to start or buy a small business ask the same questions: which kinds of business last, which are growing, how crowded the market is, and whether buying an established business is safer than starting one. Public data can answer these at the level of a trade ("auto repair", "dental offices"), but nobody puts the answers side by side for a local market.

Tanner's portfolio Research section is about "what helps people turn an idea into a business". This page fits there: a public scorecard of about 60 trades in Utah, Nevada and Colorado, the three states already loaded in `us-business-er`.

Success: a reader can find a trade, see how often its businesses fail, whether it is growing faster than the population, how crowded it is by county, and how often businesses in it change hands, with every number backed by a source and a range, and every tag backed by a printed rule.

## Goals

- One public Research page on the portfolio: a chart of trades above a sortable table, grouped by sector, with rule-based tags and county crowding.
- About 60 specific trades (4-digit NAICS), each with at least 100 finished SBA loans across the three states.
- Columns: loan write-offs for new vs established businesses (with 95% ranges); growth in locations and jobs beyond population growth, 2013–2023; jobs per location; pay per job in 2023 dollars; how often businesses sell and the typical purchase loan; share of solo operators; tags.
- A methods section: sources and years, each tag's rule, and the limits of the data.

## Non-goals

- The lead list of named businesses. It stays out of the public page (a private file later, if wanted).
- Any use of the linked (entity-resolved) records. Every number comes from public files.
- Per-county scorecards or a "look up my town" tool (a later step if readers want it).
- States beyond Utah, Nevada and Colorado.
- An automatic refresh. The sources update about once a year; the snapshot is refreshed by hand.

## Anti-goals (failure even if it "works")

- The page names, or lets a reader identify, any specific business.
- A tag or number reads as investment or financial advice, or a tag has no printed rule.
- A rate is shown without its range, or from too few loans to mean anything.
- Nominal and inflation-adjusted dollars are mixed without saying so.
- Net growth in locations is presented as survival.

## Constraints

| Item | Fact |
|---|---|
| Portfolio stack | Astro 7, Tailwind 4, no client framework; GitHub Pages; site base path `/portfolio` |
| Existing pattern | `/research/layoffs-tracker`: build-time data, inline-SVG charts (`TrackerChart.astro`), build fails on bad data |
| Data code | `us-business-er` (private repo) |
| SBA loans | The ingest output `BIZ_ER_DATA/interim/sba7a/{UT,NV,CO}.parquet`: every 7(a) loan whose borrower state is UT, NV or CO, approved October 1999 through September 2026 (the same rows as the prepared records, with plain columns) |
| Census files on hand | County Business Patterns county files for 2013 and 2023, county population estimates (2010–2019 and 2020–2025), in `BIZ_ER_DATA/external/census-spike/` |
| Downloads | Every new file needs Tanner's yes first, with its name, source and size |
| Privacy | Aggregate numbers only; no business names in the page, the JSON or committed docs |
| Census API | Now requires a key; use the bulk files on www2.census.gov instead |

## Approaches considered

**Where the data comes from**

| Option | Summary | Verdict |
|---|---|---|
| A. Snapshot file | A `us-business-er` command writes `small-business-scorecard.json`; it is committed to the portfolio and read at build | **Chosen by Tanner.** Smallest; sources change yearly |
| B. Public data repo | A new public repo downloads the files on a schedule and publishes `latest.json`, like the layoffs tracker | Left for later, if showing the code to reviewers becomes worth the extra work |

**Page layout** (mockups shown 2026-12-07)

| Option | Summary | Verdict |
|---|---|---|
| A. Sortable table | One row per trade, grouped by sector; row opens county crowding | Becomes the lower half of C |
| B. Cards with tag filters | A card per trade; detail page per trade | Not chosen |
| C. Chart, then table | Scatter of trades (growth across, new-business write-offs up), then table A | **Chosen by Tanner**, with the new x-axis label |

## Test run (2026-12-07)

An 8-trade test with the 2013 and 2023 Census files showed the data is worth it. Population in the three states grew 15%; business locations grew 24%.

| Trade | Locations per resident, 2013→23 | Jobs per location | Written off: new / established |
|---|---:|---|---|
| Landscaping, janitorial, pest control | +15% | 8.3 → 9.0 | 16.8% / 3.8% |
| Fitness and recreation | +28% | 20.7 → 23.4 | 14.1% / 5.9% |
| Salons and barbers | +49% | 5.3 → 4.9 | 10.2% / 6.1% |
| Dentists | −6% | 6.2 → 7.6 | 4.2% / 3.6% |

The test used only finished loans (paid off or written off) as the denominator; the build changes that (see "My calls").

## How it works

### Data pipeline (`us-business-er`)

A module `biz_er.scorecard` with pure functions and tests, and a CLI command that writes the JSON. Inputs:

1. **SBA 7(a) loans** (`interim/sba7a/{state}.parquet`, read directly; no linked records):
   - `LoanStatus`: `P I F` (paid in full), `CHGOFF` (written off), `EXEMPT` (still active), `CANCLD`, `COMMIT`.
   - `BusinessAge`: new = `Startup, Loan Funds will Open Business`, `New, Less than 1 Year old`, `New Business or 2 years or less`; established = `Existing, 5 or more years`, `Existing or more than 2 years old`, `Less than N years old but at least M` (all 2+ years); `Change of Ownership` = a purchase. `Unanswered` and missing count only in the overall rate.
   - `NaicsCode` (6-digit; mixed NAICS vintages), `ApprovalDate`, `GrossApproval`.
2. **County Business Patterns** 2013 and 2023: locations (`est`), jobs (`emp`) and payroll (`ap`, $1,000s) by county and 4-digit NAICS (`naics` like `7225//`).
3. **County population estimates** for 2013 and 2023 (`SUMLEV = 050`).
4. **To download, each with Tanner's yes:** CBP state files for 2013 and 2023 (state totals, because county job counts are suppressed or noise-infused); Census Nonemployer Statistics by county and NAICS, latest year; Census NAICS concordance tables; BLS CPI-U annual averages for 2013 and 2023.

### Metrics per trade (three states pooled unless noted)

| Metric | Definition |
|---|---|
| Years | Calendar years on `ApprovalDate`, not SBA fiscal years. Geography is the borrower's state, as SBA reports it |
| Trade list | 4-digit NAICS codes with 100+ SBA loans approved 2010–2019 and finished or active, after mapping old codes to the CBP vintage. Accept the count the rules give (the test suggests about 60) rather than lowering cutoffs |
| Write-off rate | Loans approved 2010–2019: `CHGOFF / (P I F + CHGOFF + EXEMPT)`, overall, new and established, each with a Wilson 95% range. A new/established split is shown only with 30+ loans in each group, counting the whole denominator (about 50 trades qualify) |
| Growth beyond population | `(locations 2023 / population 2023) / (locations 2013 / population 2013) − 1`; also for jobs; per state as well as pooled |
| Jobs per location | 2013 and 2023, from state files |
| Pay per job | 2023 payroll / 2023 jobs, in 2023 dollars; 2013 adjusted with CPI-U for the change |
| Suppressed jobs | If any state's jobs cell for a trade is suppressed in either year, the jobs-based numbers (jobs growth, jobs per location, pay per job) and the Consolidating and Fragmenting tags are blank for that trade, with a note. Location numbers are unaffected |
| How often sold | Purchase loans approved in the 8 full calendar years 2018–2025, per 1,000 employer locations (CBP 2023), per year; median `GrossApproval` of those loans. Footnote: purchase loans can go to businesses with no employees, which CBP doesn't count |
| Solo operators | Nonemployer firms / (nonemployer firms + CBP locations), latest year, from the state-level file. Optional: blank where Census doesn't publish the trade |
| County crowding | Counties with 25,000+ residents: (county locations / county population) ÷ (state locations / state population), 2023. Locations only, so no job suppression applies |
| Industry codes | SBA codes come in several NAICS vintages. Map each to the 2023 CBP vintage with Census concordances, covering every vintage present. A code that splits goes to the successor 4-digit code with the most 2023 locations; the JSON reports how many loans were reassigned. CBP 2013 codes are bridged the same way; a trade whose code has no one-to-one bridge keeps its loan numbers but gets blank growth, a "code changed" note, and no dot on the chart |
| Sectors | Fixed list: 2-digit NAICS sectors with plain names (retail 44–45 and transport 48–49 each one sector) |

### Tags (rules printed on the page)

| Tag | Rule |
|---|---|
| Buy, don't start | New-business write-off rate at least 2× the established rate, the difference significant (two-proportion test, p < 0.05), 30+ loans in each group |
| Growing | Locations per resident up 15% or more, 2013–2023 |
| Shrinking | Locations per resident down 10% or more |
| Consolidating | Locations per resident up 5% or less, and jobs per location up 15% or more |
| Fragmenting | Locations per resident up 20% or more, and jobs per location down |
| Often sold | Purchases per 1,000 locations in the top quarter of trades |

A trade can carry several tags.

### Snapshot JSON

`small-business-scorecard.json`, written by the CLI and committed to the portfolio at `src/data/`. It holds `schema_version`, `generated_at`, the source files and years, the population totals, the tag rules as data, and one entry per trade: code, plain name, sector, the metrics above with counts and ranges, tags, and the large-county crowding ratios (state, county name, ratio, locations). No business-level data.

### Portfolio page

- Route `/research/small-business-scorecard`, linked from `research.astro` as a new article.
- Reads `src/data/small-business-scorecard.json` at build time through a new `src/lib/scorecard.ts` (types plus a validator, like `src/lib/tracker.ts`, but a local import instead of a fetch). A missing file, wrong `schema_version` or empty trade list fails the build.
- Header: eyebrow "Scorecard · Utah, Nevada, Colorado", title "Small Business Scorecard", and one sentence with a headline finding from the data.
- **Chart (inline SVG):** x = "Growth in businesses beyond population growth, 2013–23", with a line under it saying 0 means the trade kept pace with population (+15%); y = new businesses' loans written off. Dot color = the trade's first tag in the order Buy, don't start → Shrinking → Consolidating → Fragmenting → Growing → Often sold → none. Dots only; the ranges live in the table. Trades without a new-business rate or a growth number are left off the chart and listed under it.
- **Table:** grouped by sector, sortable by each column with a small inline script (the order works without JavaScript); each row opens its county crowding.
- **Methods:** sources and years, each tag rule, and the limits: SBA borrowers are not all businesses; Census counts only businesses with employees; growth is net (openings minus closings), not survival; dollars adjusted with CPI-U; this is not financial advice.
- The site's colors, fonts and light/dark tokens; the table is the text alternative to the chart.

### Testing

- `us-business-er`: unit tests for status and age grouping, write-off rates and ranges, the NAICS mapping, each tag rule at its threshold, and crowding ratios; a test that the JSON contains no business names or IDs.
- Portfolio: the build fails on a bad snapshot; check the page in the dev server in light and dark, at desktop and mobile widths.

## Decided by Tanner

- "Public report" — aggregate only; the lead list is out.
- "Scorecard first" — industry scorecard before any per-county lookup.
- "Specific trades" — about 60 trades with ranges, under sector headers.
- Census data, after a test: "Let's do a quick test on a sample", then "Yes, download".
- "Add rule-based tags".
- The page summary: "Looks right".
- "A: snapshot file".
- "Go with C, with the new axis label".

## My calls (flagged for review)

- **Write-off denominator** includes still-active loans (`EXEMPT`), not only finished ones. Leaving them out overstates failure for long loans. The test used finished loans only, so the published rates will be a little lower.
- **2010–2019 approvals** for failure rates: old enough to play out, and clear of the 2006–2008 crash (up to 47% written off in Nevada).
- **Tag thresholds** as in the table, including "flat" = up 5% or less, and a significance test for "Buy, don't start".
- **Plain trade names** written by hand for each code, with the NAICS code in small text; Tanner reviews them on the page.
- **County crowding** only for counties with 25,000+ residents, to avoid tiny-number swings.
- **Page title** "Small Business Scorecard" and route `/research/small-business-scorecard`.
- **Tracking** in Onigiri: the page under PORT, the data work under ER.
- **After the builder check:** SBA loans come from the ingest output (same rows as the prepared records); calendar years; borrower state; "Often sold" over employer locations with a footnote; split codes go to the largest successor; blank, noted numbers instead of dropped trades when codes or job counts can't be compared; solo operators optional; sectors are the 2-digit NAICS sectors.

## Left to the builder

- The JSON's exact field names, within the content listed above.
- How the county crowding opens in a table row, and how many counties it lists.
- Chart labeling: which dots carry text labels, and hover or focus labels for the rest, with no overlapping text.
- Confirming the NAICS vintage of the 2023 CBP file (retail codes such as 4481 still appear, which suggests NAICS 2017) and which concordance files that requires.
- Whether the headline sentence is computed or written from the final numbers.
