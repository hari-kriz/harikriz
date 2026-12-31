"""Run the SQL files and write data.js for the page. Usage: python build.py (after load.py)"""
import json, pathlib, sqlite3
from concurrent.futures import ThreadPoolExecutor
here = pathlib.Path(__file__).parent
db = here / 'raw' / 'nyc311.db'
sql = {p.stem: p.read_text(encoding='utf-8') for p in sorted((here / 'sql').glob('*.sql'))}

con = sqlite3.connect(db)
con.executescript(sql['01_clean'])
con.close()

def run(name):
    c = sqlite3.connect(db); c.row_factory = sqlite3.Row
    return [dict(r) for r in c.execute(sql[name])]

names = ['02_quality', '03_resolution', '04_buckets', '05_weekly', '06_borough_mix']
with ThreadPoolExecutor(3) as pool:
    quality, resolution, buckets, weekly, mix = pool.map(run, names)
quality = quality[0]

# Reconcile before writing anything
known = quality['total_rows'] - quality['closed_before_opened'] - quality['closed_without_date']
assert sum(r['requests'] for r in buckets) == known
assert all(r['requests'] == r['within_1d'] + r['d1_to_7'] + r['d7_to_30'] + r['d30_to_90'] + r['over_90'] for r in buckets)
assert next(r['requests'] for r in resolution if r['agency'] == r['borough'] == 'All') == known

agencies = sorted({r['agency'] for r in buckets})
boroughs = sorted({r['borough'] for r in buckets})
complaints = sorted({r['complaint'] for r in buckets})
weeks = sorted({r['week_start'] for r in weekly})
A, B, C, W = ({v: i for i, v in enumerate(x)} for x in (agencies, boroughs, complaints, weeks))
data = {
    'agencies': agencies, 'boroughs': boroughs, 'complaints': complaints, 'weeks': weeks, 'quality': quality,
    # agency, complaint, borough, then the five speed buckets
    'buckets': [[A[r['agency']], C[r['complaint']], B[r['borough']], r['within_1d'], r['d1_to_7'],
                 r['d7_to_30'], r['d30_to_90'], r['over_90']] for r in buckets],
    'weekly': [[W[r['week_start']], A[r['agency']], B[r['borough']], r['requests']] for r in weekly],
    'resolution': {f"{r['agency']}|{r['borough']}": [r['median_days'] and round(r['median_days'], 4),
                                                   r['p90_days'] and round(r['p90_days'], 4)] for r in resolution},
    'mix': [[r['borough'], round(r['raw_pct'], 2), round(r['expected_pct'], 2)] for r in mix],
    'sql': {k: v for k, v in sql.items() if k in ('01_clean', '03_resolution', '06_borough_mix')},
}
out = here / 'data.js'
out.write_text('window.NYC311 = ' + json.dumps(data, separators=(',', ':')) + ';\n', encoding='utf-8')
print('wrote', out.name, out.stat().st_size // 1024, 'KB;', known, 'requests with known timing')
