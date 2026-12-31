# NYC 311 resolution analysis

Where do New York City's 311 requests get stuck? Requests opened July to September 2026, extracted 31 December 2026.

- `sql/` cleaning rules, quality checks and analysis
- `load.py` loads the raw CSV into SQLite
- `build.py` runs the SQL, reconciles totals and writes `data.js`
- `check.py` recomputes the headline numbers from the CSV without SQL
- `index.html`, `dashboard.css`, `dashboard.js` the page

To rebuild, export these columns for that period from [NYC Open Data](https://data.cityofnewyork.us/d/erm2-nwe9) to `raw/nyc_311_2026_q3.csv`: unique_key, created_date, closed_date, agency, complaint_type, borough, status, open_data_channel_type. Then run `load.py`, `build.py` and `check.py`. Python 3 only, no packages. The city updates records, so a later export will give slightly different numbers.
