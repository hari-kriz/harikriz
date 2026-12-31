"""Load the raw CSV into SQLite. Usage: python load.py"""
import csv, sqlite3, pathlib
here = pathlib.Path(__file__).parent
db = here / 'raw' / 'nyc311.db'
db.unlink(missing_ok=True)
con = sqlite3.connect(db)
con.execute('PRAGMA journal_mode=OFF'); con.execute('PRAGMA synchronous=OFF')
con.execute('''CREATE TABLE raw_requests (unique_key TEXT, created_date TEXT, closed_date TEXT,
  agency TEXT, complaint_type TEXT, borough TEXT, status TEXT, channel TEXT)''')
with open(here / 'raw' / 'nyc_311_2026_q3.csv', encoding='utf-8', newline='') as f:
    rows = csv.reader(f); next(rows)
    con.executemany('INSERT INTO raw_requests VALUES (?,?,?,?,?,?,?,?)', rows)
con.commit()
print('rows loaded:', con.execute('SELECT count(*) FROM raw_requests').fetchone()[0])
