{
  const D = window.NYC311;
  const $ = id => document.getElementById(id);
  const names = {
    NYPD: 'Police', HPD: 'Housing', DSNY: 'Sanitation', DEP: 'Environment', DOT: 'Transportation', DPR: 'Parks',
    DOB: 'Buildings', DOHMH: 'Health', DHS: 'Homeless Services', TLC: 'Taxi and Limousine', DCWP: 'Consumer',
    OOS: 'Sheriff', EDC: 'Economic Dev.', OTI: 'Technology'
  };
  const state = { agency: 'All', borough: 'All' };
  const num = n => n.toLocaleString('en-US');
  const share = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : 'n/a';
  const title = s => s.toLowerCase().replace(/(^|\s)\w/g, c => c.toUpperCase());
  const sentence = s => s[0].toUpperCase() + s.slice(1);
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const duration = d => {
    if (d == null) return 'Over 90 days';
    if (d * 24 < 1.95) return Math.round(d * 1440) + ' min';
    if (d < 1.95) return (d * 24).toFixed(1) + ' hours';
    return d.toFixed(1) + ' days';
  };

  // Tooltip for hover and keyboard focus
  const tip = $('tip');
  const hint = (node, text) => {
    const show = () => {
      tip.textContent = text;
      tip.hidden = false;
      const r = node.getBoundingClientRect(), t = tip.getBoundingClientRect();
      tip.style.left = Math.max(8, Math.min(innerWidth - t.width - 8, r.left + r.width / 2 - t.width / 2)) + 'px';
      tip.style.top = (r.top - t.height - 6 < 8 ? r.bottom + 6 : r.top - t.height - 6) + 'px';
    };
    const hide = () => { tip.hidden = true; };
    node.addEventListener('mouseenter', show); node.addEventListener('focus', show);
    node.addEventListener('mouseleave', hide); node.addEventListener('blur', hide);
  };
  addEventListener('scroll', () => { tip.hidden = true; }, { passive: true });

  const bar = (tag, label, value, max, text, extra) => {
    const row = el(tag, 'bar');
    const track = el('span'), fill = el('i'), val = el('b', '', text + ' ');
    fill.style.width = (max ? 100 * value / max : 0) + '%';
    if (value > 0) fill.style.minWidth = '2px';
    track.append(fill);
    val.append(el('small', '', extra));
    row.append(el('span', '', label), track, val);
    return row;
  };

  const speeds = ['Within 1 day', '1 to 7 days', '7 to 30 days', '30 to 90 days', 'Not in 90 days'];

  const draw = () => {
    const a = D.agencies.indexOf(state.agency), b = D.boroughs.indexOf(state.borough);
    const inBorough = D.buckets.filter(r => b < 0 || r[2] === b);
    const rows = inBorough.filter(r => a < 0 || r[0] === a);
    const speed = [0, 0, 0, 0, 0];
    rows.forEach(r => speed.forEach((_, i) => { speed[i] += r[3 + i]; }));
    const total = speed.reduce((x, y) => x + y, 0);
    const where = state.borough === 'All' ? 'all boroughs' : title(state.borough);
    const who = state.agency === 'All' ? 'All agencies' : names[state.agency];
    const scope = who + ', ' + where;

    const [median, p90] = D.resolution[state.agency + '|' + state.borough] || [];
    $('kpis').replaceChildren(...[
      [num(total), 'requests with known timing'],
      [total ? duration(median) : 'n/a', 'median time to close'],
      [total ? duration(p90) : 'n/a', '9 in 10 closed within'],
      [share(speed[4], total), 'not closed in 90 days']
    ].map(([v, k]) => { const d = el('div'); d.append(el('dt', '', k), el('dd', '', v)); return d; }));

    // Agencies: always all of them, so the selection keeps its context
    const by = D.agencies.map((code, i) => {
      const mine = inBorough.filter(r => r[0] === i);
      return { code, late: mine.reduce((s, r) => s + r[7], 0), n: mine.reduce((s, r) => s + r[3] + r[4] + r[5] + r[6] + r[7], 0) };
    }).filter(x => x.n).sort((x, y) => y.late - x.late);
    const max = Math.max(...by.map(x => x.late));
    $('agencySub').textContent = `Count, and share of that agency's requests, ${where}. Select an agency to filter.`;
    const focused = document.activeElement && document.activeElement.dataset.code;
    $('agencyBars').replaceChildren(...by.map(x => {
      const row = bar('button', names[x.code], x.late, max, num(x.late), share(x.late, x.n));
      row.type = 'button';
      row.dataset.code = x.code;
      row.setAttribute('aria-pressed', String(state.agency === x.code));
      hint(row, `${names[x.code]} (${x.code}): ${num(x.late)} of ${num(x.n)} requests not closed in 90 days`);
      row.addEventListener('click', () => set({ agency: state.agency === x.code ? 'All' : x.code }));
      return row;
    }));
    if (focused) { const again = document.querySelector(`[data-code="${focused}"]`); if (again) again.focus(); }

    $('speedSub').textContent = scope;
    const top = Math.max(...speed);
    $('speedBars').replaceChildren(...speed.map((n, i) => {
      const row = bar('div', speeds[i], n, top, num(n), share(n, total));
      if (i === 4) row.classList.add('key');
      return row;
    }));

    const weeks = D.weeks.map((_, w) => D.weekly.reduce((s, r) =>
      s + (r[0] === w && (a < 0 || r[1] === a) && (b < 0 || r[2] === b) ? r[3] : 0), 0));
    const peak = Math.max(...weeks);
    const day = w => new Date(D.weeks[w] + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    const cols = $('weekCols');
    cols.replaceChildren(...weeks.map((n, w) => {
      const c = el('button'), fill = el('i');
      c.type = 'button';
      c.setAttribute('aria-label', `Week of ${day(w)}: ${num(n)} requests`);
      if (n === peak && peak && weeks.indexOf(peak) === w) c.append(el('span', '', num(n)));
      fill.style.height = (peak ? 82 * n / peak : 0) + '%';
      c.append(fill);
      hint(c, `Week of ${day(w)}: ${num(n)} requests`);
      return c;
    }));
    if (!cols.nextElementSibling) cols.after(el('div', 'cols-axis'));
    cols.nextElementSibling.replaceChildren(el('span', '', day(0)), el('span', '', day(D.weeks.length - 1)));

    const types = new Map();
    rows.forEach(r => {
      const key = r[0] + '|' + r[1];
      const t = types.get(key) || { agency: D.agencies[r[0]], name: D.complaints[r[1]], n: 0, week: 0, late: 0 };
      t.n += r[3] + r[4] + r[5] + r[6] + r[7]; t.week += r[3] + r[4]; t.late += r[7];
      types.set(key, t);
    });
    const list = [...types.values()].filter(t => t.late).sort((x, y) => y.late - x.late).slice(0, 10);
    $('tableSub').textContent = `Top 10: ${scope}`;
    const body = document.querySelector('#types tbody');
    body.replaceChildren(...list.map(t => {
      const tr = el('tr'), first = el('td', '', sentence(t.name));
      first.append(el('small', '', names[t.agency]));
      tr.append(first, ...[num(t.n), share(t.week, t.n), num(t.late), share(t.late, t.n)].map(v => el('td', '', v)));
      return tr;
    }));
    if (!list.length) {
      const tr = el('tr'), td = el('td', '', 'Every request in this selection closed within 90 days.');
      td.colSpan = 5; tr.append(td); body.append(tr);
    }
  };

  const set = change => {
    Object.assign(state, change);
    $('fAgency').value = state.agency;
    $('fBorough').value = state.borough;
    tip.hidden = true;
    draw();
  };

  const option = (value, text) => { const o = el('option', '', text); o.value = value; return o; };
  $('fAgency').append(option('All', 'All agencies'),
    ...[...D.agencies].sort((x, y) => names[x].localeCompare(names[y])).map(c => option(c, `${names[c]} (${c})`)));
  $('fBorough').append(option('All', 'All boroughs'), ...D.boroughs.map(x => option(x, title(x))));
  $('fAgency').addEventListener('change', e => set({ agency: e.target.value }));
  $('fBorough').addEventListener('change', e => set({ borough: e.target.value }));
  $('fReset').addEventListener('click', () => set({ agency: 'All', borough: 'All' }));

  // Borough share, actual against expected for its mix
  {
    const key = el('div', 'mix__key'), k1 = el('span'), k2 = el('span');
    k1.append(el('i', 'dot'), 'Actual share not closed in 90 days');
    k2.append(el('i', 'dot dot--hollow'), 'Expected for its mix of requests');
    key.append(k1, k2);
    const x = v => v * 10 + '%'; // axis runs 0 to 10%
    $('mix').append(key, ...D.mix.map(([name, raw, exp]) => {
      const row = el('div', 'mix__row'), line = el('div', 'mix__line');
      const join = el('u'), hollow = el('i', 'dot dot--hollow'), solid = el('i', 'dot');
      join.style.left = x(Math.min(raw, exp)); join.style.width = x(Math.abs(raw - exp));
      hollow.style.left = x(exp); solid.style.left = x(raw);
      line.append(join, hollow, solid);
      row.append(el('span', '', title(name)), line, el('span', '', `${raw.toFixed(1)}% vs ${exp.toFixed(1)}%`));
      return row;
    }));
  }

  {
    const q = D.quality;
    $('quality').append(
      `${num(q.closed_before_opened + q.closed_without_date)} requests had impossible or missing close times, so their timing is left out.`,
      el('small', '', `${num(q.close_date_but_not_closed)} had a close date but a status other than Closed; I counted them as not closed. There were ${q.duplicate_keys} duplicate IDs. ${num(q.borough_unspecified)} had no borough. Complaint names that differed only in capitals were merged.`));
    const labels = { '01_clean': 'Cleaning rules', '03_resolution': 'Median and 90th percentile, including open requests', '06_borough_mix': 'Borough performance adjusted for request mix' };
    Object.entries(labels).forEach(([k, text]) => {
      const d = el('details'), pre = el('pre');
      pre.tabIndex = 0;
      pre.append(el('code', '', D.sql[k]));
      d.append(el('summary', '', text), pre);
      $('queries').append(d);
    });
  }
  draw();
}
