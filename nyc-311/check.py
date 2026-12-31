"""Recompute headline numbers straight from the CSV, without SQL, and compare with data.js."""
import csv, json, math, pathlib
from collections import defaultdict
from datetime import datetime
here = pathlib.Path(__file__).parent
data = json.loads((here / 'data.js').read_text(encoding='utf-8')[len('window.NYC311 = '):-2])
groups = defaultdict(list); strict = defaultdict(int); loose = defaultdict(int); n = 0
trees = {'overgrown tree/branches', 'damaged tree', 'root/sewer/sidewalk condition', 'dead/dying tree'}
tree_late = 0
late_type = defaultdict(lambda: [0, 0])
with open(here / 'raw' / 'nyc_311_2026_q3.csv', encoding='utf-8', newline='') as f:
    for r in csv.DictReader(f):
        n += 1
        opened, closed = r['created_date'], r['closed_date']
        gap = (datetime.fromisoformat(closed) - datetime.fromisoformat(opened)).total_seconds() / 86400 if closed else None
        if r['status'] == 'Closed' and (gap is None or gap < 0): continue
        d = gap if r['status'] == 'Closed' else math.inf
        for key in (('All', 'All'), (r['agency'], 'All'), ('All', r['borough'])): groups[key].append(d)
        if r['agency'] != 'NYPD': groups[('not NYPD', 'All')].append(d)
        late = d > 90
        strict[r['agency']] += late
        # sensitivity: trust the close date even when the status says otherwise
        loose[r['agency']] += (gap is None or gap > 90)
        t = r['complaint_type'].strip().lower()
        if late and r['agency'] == 'DPR' and t in trees: tree_late += 1
        if r['agency'] == 'DPR' and t == 'maintenance or facility':
            late_type[r['borough']][0] += late; late_type[r['borough']][1] += 1
bad = 0
for (a, b), v in groups.items():
    if a == 'not NYPD': continue
    v.sort()
    got = [v[(len(v) + 1) // 2 - 1], v[(len(v) * 9 + 9) // 10 - 1]]
    for g, s in zip(got, data['resolution'][f'{a}|{b}']):
        ok = (s is None and g > 90) or (s is not None and abs(g - s) < 2e-4)
        if not ok: bad += 1; print('MISMATCH', a, b, g, s)
js_late = defaultdict(int)
for row in data['buckets']: js_late[data['agencies'][row[0]]] += row[7]
bad += sum(js_late[a] != strict[a] for a in strict)
print('rows', n, '| groups checked', len(groups) - 1, '| mismatches', bad)
T, L = sum(strict.values()), sum(loose.values()); total = len(groups[('All', 'All')])
x = sorted(groups[('not NYPD', 'All')])
print(f"late {T} = {T/total:.2%}; Parks {strict['DPR']/T:.1%} of late, {len(groups[('DPR','All')])/total:.1%} of volume; NYPD {len(groups[('NYPD','All')])/total:.1%} of volume")
print(f"median hours: all {groups[('All','All')][(total+1)//2-1]*24:.1f}; without NYPD {x[(len(x)+1)//2-1]:.2f} days")
print(f"four tree complaints: {tree_late} = {tree_late/T:.1%} of late")
print(f"sensitivity, trusting close dates: late {L} = {L/total:.2%}; Parks {loose['DPR']/L:.1%} of late")
print('park maintenance late share:', {k: (v[0], v[1], round(100*v[0]/v[1], 1)) for k, v in late_type.items()})
