// System diagram: step a title through the platform
{
  const system = document.getElementById('system');
  const note = document.getElementById('systemNote');
  const notes = {
    match: 'Both decisions match, so the result is recorded and feeds the dashboards.',
    differ: 'The decisions differ, so an issue is raised automatically and the result is still recorded.'
  };
  const nodes = [...system.querySelectorAll('.node')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let timers = [];

  const show = (outcome, play) => {
    timers.forEach(clearTimeout);
    timers = [];
    system.querySelectorAll('[data-set]').forEach(b =>
      b.setAttribute('aria-pressed', String(b.dataset.set === outcome)));
    note.textContent = notes[outcome];
    nodes.forEach(n => {
      n.classList.remove('on');
      n.classList.toggle('off', Boolean(n.dataset.only) && n.dataset.only !== outcome);
    });
    if (!play || calm.matches) return;
    for (let step = 1; step <= 5; step++) {
      timers.push(setTimeout(() => nodes.forEach(n =>
        n.classList.toggle('on', Number(n.dataset.step) === step && !n.classList.contains('off'))
      ), (step - 1) * 550));
    }
  };

  system.querySelectorAll('[data-set]').forEach(b =>
    b.addEventListener('click', () => show(b.dataset.set, true)));
  show('match', false);
}

// Accuracy estimate: Wilson 95% interval, scaled to full volume
{
  const field = id => document.getElementById(id);
  const inputs = ['dVolume', 'dSample', 'dDefects'].map(field);
  const out = field('demoOut');
  const pct = x => (x * 100).toFixed(1) + '%';
  const count = x => Math.round(x).toLocaleString('en');

  const estimate = () => {
    const [volume, sample, defects] = inputs.map(i => i.value === '' ? NaN : Number(i.value));
    if (![volume, sample, defects].every(Number.isInteger) || sample < 1 || defects < 0 || defects > sample || sample > volume) {
      out.textContent = 'Use whole numbers, with disagreements no higher than decisions checked, and decisions checked no higher than model decisions.';
      return;
    }
    const z = 1.96;
    const rate = defects / sample;
    const base = 1 + z * z / sample;
    const mid = (rate + z * z / (2 * sample)) / base;
    const half = z / base * Math.sqrt(rate * (1 - rate) / sample + z * z / (4 * sample * sample));
    const low = Math.max(0, mid - half);
    const high = Math.min(1, mid + half);
    const headline = document.createElement('strong');
    headline.textContent = pct(1 - rate) + ' agreement';
    out.replaceChildren(headline,
      `Likely between ${pct(1 - high)} and ${pct(1 - low)}. That is about ${count(volume * rate)} disagreements at full volume, with a range of ${count(volume * low)} to ${count(volume * high)}.`);
  };
  inputs.forEach(i => i.addEventListener('input', estimate));
  estimate();
}

// Highlight the current section in the navigation
{
  const links = [...document.querySelectorAll('.nav nav a')];
  const spy = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const link = links.find(l => l.hash === '#' + entry.target.id);
      if (entry.isIntersecting) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }, { rootMargin: '-30% 0px -69% 0px' });
  links.forEach(l => spy.observe(document.querySelector(l.hash)));
}
