/*
 * modules.js — module definitions and randomized practice-question generators
 * for the RAPP1003 Statistics Tutor. Exposes window.TutorModules.
 *
 * A generator returns a question object:
 * {
 *   title:    short heading,
 *   context:  HTML describing the scenario (data, givens),
 *   parts:    [ { label, type: 'num', answer, tol?, decimals?, mistakes?: [{ value, msg }] }
 *             | { label, type: 'mc', options: [..], answer: index, explain? } ],
 *   hint:     HTML,
 *   solution: [HTML step, ...]
 * }
 * Numeric parts are marked correct when |given - answer| <= tol
 * (default: the larger of 0.01 and 1% of |answer|).
 */
(function (root) {
  'use strict';
  const S = root.Stats;
  const { randInt, pick, shuffle, round, fmt } = S;

  const DECISION = ['Reject H₀', 'Fail to reject H₀'];
  const list = (a) => a.join(', ');
  const table = (head, rows) =>
    '<table class="data"><thead><tr>' + head.map((h) => `<th>${h}</th>`).join('') + '</tr></thead><tbody>' +
    rows.map((r) => '<tr>' + r.map((c) => `<td>${c}</td>`).join('') + '</tr>').join('') + '</tbody></table>';

  /** Build a multiple-choice part from a correct answer and distractors (shuffled). */
  function mc(label, correct, distractors, explain) {
    const options = shuffle([correct, ...distractors]);
    return { label, type: 'mc', options, answer: options.indexOf(correct), explain };
  }
  function decisionPart(reject, label) {
    return { label: label || 'Decision at α = .05', type: 'mc', options: DECISION, answer: reject ? 0 : 1 };
  }
  /** Re-run fn until it returns a non-null value (used to avoid borderline cases). */
  function retry(fn) {
    for (let i = 0; i < 500; i++) { const q = fn(); if (q) return q; }
    throw new Error('generator failed');
  }
  const randData = (n, lo, hi) => Array.from({ length: n }, () => randInt(lo, hi));

  // =====================================================================
  // Module 1 — Frequency distributions
  // =====================================================================
  const m1 = [
    function frequencyTable() {
      const ctx = pick([
        { what: 'the number of cups of coffee each student drank yesterday', lo: 0, hi: 5 },
        { what: 'satisfaction ratings (1 = very poor, 5 = very good) from a client survey', lo: 1, hi: 5 },
        { what: 'the number of books each participant read last month', lo: 0, hi: 6 },
        { what: 'the number of emergency-room visits per patient last year', lo: 0, hi: 4 },
      ]);
      const n = pick([20, 20, 25]);
      const data = randData(n, ctx.lo, ctx.hi);
      const values = []; for (let v = ctx.lo; v <= ctx.hi; v++) values.push(v);
      const f = values.map((v) => data.filter((d) => d === v).length);
      const vi = randInt(1, values.length - 2), v = values[vi];
      const cum = f.slice(0, vi + 1).reduce((s, x) => s + x, 0);
      const rel = (f[vi] / n) * 100;
      let c = 0;
      const rows = values.map((val, i) => { c += f[i]; return [val, f[i], fmt((f[i] / n) * 100, 1) + '%', c]; });
      return {
        title: 'Building a frequency distribution',
        context: `<p>A researcher recorded ${ctx.what} (<em>n</em> = ${n}):</p><p class="dataline">${list(data)}</p>`,
        parts: [
          { label: `Frequency (f) of the value ${v}`, type: 'num', answer: f[vi], tol: 0 },
          { label: `Relative frequency of ${v}, as a percentage`, type: 'num', answer: rel, tol: 0.15, unit: '%' },
          { label: `Cumulative frequency up to and including ${v}`, type: 'num', answer: cum, tol: 0 },
        ],
        hint: 'Tally each value. Relative frequency = f ÷ n × 100. Cumulative frequency adds up the frequencies from the lowest value to the value in question.',
        solution: [
          'Frequency distribution:' + table(['Value', 'f', 'Relative %', 'Cumulative f'], rows),
          `Relative frequency of ${v} = ${f[vi]} ÷ ${n} × 100 = ${fmt(rel, 1)}%`,
        ],
      };
    },
    function levelsAndCharts() {
      const bank = [
        ['Temperature in degrees Celsius', 'Interval', 'continuous'],
        ['Postal code', 'Nominal', 'categorical'],
        ['Annual income in dollars', 'Ratio', 'continuous'],
        ['Satisfaction rating (very poor to very good)', 'Ordinal', 'categorical'],
        ['Hair colour', 'Nominal', 'categorical'],
        ['Finishing place in a race (1st, 2nd, 3rd …)', 'Ordinal', 'categorical'],
        ['Reaction time in milliseconds', 'Ratio', 'continuous'],
        ['Province of residence', 'Nominal', 'categorical'],
        ['Weight in kilograms', 'Ratio', 'continuous'],
        ['Education level (high school, diploma, degree)', 'Ordinal', 'categorical'],
        ['Year of birth', 'Interval', 'continuous'],
        ['Blood type', 'Nominal', 'categorical'],
      ];
      const [a, b] = shuffle(bank);
      const levels = ['Nominal', 'Ordinal', 'Interval', 'Ratio'];
      const chartFor = (x) => (x[2] === 'categorical' ? 'Bar graph' : 'Histogram');
      return {
        title: 'Levels of measurement and choosing a chart',
        context: `<p>Consider two variables: <strong>${a[0]}</strong> and <strong>${b[0]}</strong>.</p>`,
        parts: [
          mc(`Level of measurement of “${a[0]}”`, a[1], levels.filter((l) => l !== a[1])),
          mc(`Level of measurement of “${b[0]}”`, b[1], levels.filter((l) => l !== b[1])),
          mc(`Best chart to display the distribution of “${a[0]}”`, chartFor(a), [chartFor(a) === 'Bar graph' ? 'Histogram' : 'Bar graph', 'Pie chart with 3-D effect']),
        ],
        hint: 'Nominal = named categories; ordinal = ordered categories; interval = equal intervals but no true zero; ratio = equal intervals with a true zero. Categories use bar graphs (with gaps); continuous measures use histograms (bars touch).',
        solution: [
          `${a[0]}: <strong>${a[1]}</strong>. ${b[0]}: <strong>${b[1]}</strong>.`,
          `A ${chartFor(a).toLowerCase()} suits ${a[2]} data. Avoid 3-D effects — they distort the relative size of the bars or slices.`,
        ],
      };
    },
  ];

  // =====================================================================
  // Module 2 — Central tendency
  // =====================================================================
  const m2 = [
    function meanMedianMode() {
      return retry(() => {
        const n = randInt(7, 11);
        const data = randData(n - 1, 10, 60);
        data.push(pick(data)); // guarantee at least one repeat
        const md = S.modes(data);
        if (md.length !== 1) return null;
        const shuffled = shuffle(data);
        const s = S.sorted(data), m = S.mean(data), med = S.median(data);
        const mid = n % 2 ? `the middle (${(n + 1) / 2}th) value` : `the average of the ${n / 2}th and ${n / 2 + 1}th values`;
        return {
          title: 'Mean, median and mode',
          context: `<p>Minutes spent waiting for a clinic appointment (<em>n</em> = ${n}):</p><p class="dataline">${list(shuffled)}</p>`,
          parts: [
            { label: 'Mean (2 decimals)', type: 'num', answer: m },
            { label: 'Median', type: 'num', answer: med, tol: 0.01, mistakes: [{ value: shuffled[Math.floor(n / 2)], msg: 'That is the middle value of the unsorted list — sort the data first.' }] },
            { label: 'Mode', type: 'num', answer: md[0], tol: 0 },
          ],
          hint: 'Mean = ΣX ÷ n. For the median, sort the values first. The mode is the most frequent value.',
          solution: [
            `ΣX = ${S.sum(data)}; mean = ${S.sum(data)} ÷ ${n} = <strong>${fmt(m)}</strong>`,
            `Sorted: ${list(s)}. The median is ${mid} = <strong>${fmt(med)}</strong>.`,
            `The value ${md[0]} occurs most often, so the mode = <strong>${md[0]}</strong>.`,
          ],
        };
      });
    },
    function addRemoveValue() {
      const n = randInt(8, 20), m = randInt(55, 85);
      const add = Math.random() < 0.5;
      const x = add ? randInt(30, 100) : randInt(30, 100);
      const total = n * m;
      const newMean = add ? (total + x) / (n + 1) : (total - x) / (n - 1);
      return {
        title: 'Working with means',
        context: `<p>The mean grade of ${n} students on a test is ${m}. ${add
          ? `A late student writes the test and scores ${x}.`
          : `One student, who scored ${x}, withdraws from the course and the grade is removed.`}</p>`,
        parts: [
          { label: 'Sum of the original grades (ΣX)', type: 'num', answer: total, tol: 0 },
          { label: `New mean of the ${add ? n + 1 : n - 1} grades (2 decimals)`, type: 'num', answer: newMean,
            mistakes: [{ value: (m + x) / 2, msg: 'Averaging the old mean with the new score ignores how many scores are in the group. Work with the total instead.' }] },
        ],
        hint: 'Mean × n gives the total. Change the total and n, then divide again.',
        solution: [
          `ΣX = ${m} × ${n} = ${total}`,
          `New mean = (${total} ${add ? '+' : '−'} ${x}) ÷ ${add ? n + 1 : n - 1} = <strong>${fmt(newMean)}</strong>`,
        ],
      };
    },
  ];

  // =====================================================================
  // Module 3 — Dispersion
  // =====================================================================
  const m3 = [
    function rangeVarianceSD() {
      const n = randInt(5, 8);
      const data = randData(n, 2, 30);
      const m = S.mean(data);
      const dev = data.map((v) => [v, fmt(v - m), fmt((v - m) ** 2)]);
      const ss = S.ss(data);
      return {
        title: 'Range, variance and standard deviation',
        context: `<p>Number of hours of sleep lost by ${n} night-shift workers over a week:</p><p class="dataline">${list(data)}</p>`,
        parts: [
          { label: 'Range', type: 'num', answer: Math.max(...data) - Math.min(...data), tol: 0 },
          { label: 'Population variance (σ²), treating these as the whole population', type: 'num', answer: S.popVar(data),
            mistakes: [{ value: S.sampVar(data), msg: 'You divided by n − 1. The population variance divides by N.' }] },
          { label: 'Population standard deviation (σ)', type: 'num', answer: S.popSD(data),
            mistakes: [{ value: S.sampSD(data), msg: 'That is the sample SD (n − 1). The population SD divides by N.' }, { value: S.popVar(data), msg: 'That is the variance — take the square root.' }] },
          { label: 'Sample standard deviation (s), treating these as a sample', type: 'num', answer: S.sampSD(data),
            mistakes: [{ value: S.popSD(data), msg: 'You divided by n. The sample SD divides by n − 1.' }] },
        ],
        hint: 'Find the mean, subtract it from every value, square the deviations and add them (SS). Variance = SS ÷ N (population) or SS ÷ (n − 1) (sample). SD = √variance.',
        solution: [
          `Range = ${Math.max(...data)} − ${Math.min(...data)} = ${Math.max(...data) - Math.min(...data)}`,
          `Mean = ${S.sum(data)} ÷ ${n} = ${fmt(m, 4)}` + table(['X', 'X − mean', '(X − mean)²'], dev),
          `SS = ${fmt(ss, 4)}`,
          `σ² = ${fmt(ss, 4)} ÷ ${n} = <strong>${fmt(S.popVar(data))}</strong>; σ = <strong>${fmt(S.popSD(data))}</strong>`,
          `s² = ${fmt(ss, 4)} ÷ ${n - 1} = ${fmt(S.sampVar(data))}; s = <strong>${fmt(S.sampSD(data))}</strong>`,
        ],
      };
    },
  ];

  // =====================================================================
  // Module 4 — Standardized scores
  // =====================================================================
  const m4 = [
    function zScores() {
      const mu = randInt(50, 80), sd = randInt(5, 15);
      const x = mu + randInt(-2 * sd, 2 * sd);
      const z = (x - mu) / sd;
      const z2 = round(pick([-1.5, -1.2, -0.8, -0.5, 0.4, 0.75, 1.25, 1.6, 2.1]), 2);
      const x2 = mu + z2 * sd;
      return {
        title: 'Calculating z-scores and raw scores',
        context: `<p>Scores on a health-literacy test have a mean of ${mu} and a standard deviation of ${sd}.</p>`,
        parts: [
          { label: `z-score for a raw score of ${x} (2 decimals)`, type: 'num', answer: z, tol: 0.01,
            mistakes: [{ value: (mu - x) / sd, msg: 'Check the sign: z = (X − μ) ÷ σ.' }] },
          { label: `Raw score for a person with z = ${z2}`, type: 'num', answer: x2, tol: 0.05 },
          { label: `T-score (mean 50, SD 10) for the raw score of ${x}`, type: 'num', answer: 50 + 10 * z, tol: 0.1 },
        ],
        hint: 'z = (X − μ) ÷ σ. Rearranged: X = μ + zσ. A T-score is 50 + 10z.',
        solution: [
          `z = (${x} − ${mu}) ÷ ${sd} = <strong>${fmt(z)}</strong>`,
          `X = ${mu} + (${z2})(${sd}) = <strong>${fmt(x2)}</strong>`,
          `T = 50 + 10(${fmt(z, 4)}) = <strong>${fmt(50 + 10 * z, 1)}</strong>`,
        ],
      };
    },
    function compareScores() {
      return retry(() => {
        const a = { name: 'Statistics', mu: randInt(55, 75), sd: randInt(6, 12) };
        const b = { name: 'Research Methods', mu: randInt(60, 80), sd: randInt(5, 14) };
        a.x = a.mu + randInt(-5, 20); b.x = b.mu + randInt(-5, 20);
        a.z = (a.x - a.mu) / a.sd; b.z = (b.x - b.mu) / b.sd;
        if (Math.abs(a.z - b.z) < 0.15) return null;
        const better = a.z > b.z ? a.name : b.name;
        return {
          title: 'Comparing scores on different tests',
          context: '<p>A student wrote two tests:</p>' + table(['Test', 'Student score', 'Class mean', 'Class SD'],
            [[a.name, a.x, a.mu, a.sd], [b.name, b.x, b.mu, b.sd]]),
          parts: [
            { label: `z-score on ${a.name}`, type: 'num', answer: a.z, tol: 0.01 },
            { label: `z-score on ${b.name}`, type: 'num', answer: b.z, tol: 0.01 },
            mc('On which test did the student do better relative to the class?', better, [better === a.name ? b.name : a.name]),
          ],
          hint: 'Raw scores on different tests can’t be compared directly. Convert each to a z-score.',
          solution: [
            `${a.name}: z = (${a.x} − ${a.mu}) ÷ ${a.sd} = ${fmt(a.z)}`,
            `${b.name}: z = (${b.x} − ${b.mu}) ÷ ${b.sd} = ${fmt(b.z)}`,
            `The higher z-score is on <strong>${better}</strong>.`,
          ],
        };
      });
    },
  ];

  // =====================================================================
  // Module 5 — Standard normal curve and percentiles
  // =====================================================================
  const m5 = [
    function areasAndPercentiles() {
      return retry(() => {
        const mu = randInt(90, 110), sd = randInt(10, 16);
        const x1 = mu + randInt(-sd, Math.round(1.8 * sd));
        const z1 = round((x1 - mu) / sd, 2);
        const lo = mu - randInt(Math.round(0.3 * sd), Math.round(1.5 * sd));
        const hi = mu + randInt(Math.round(0.3 * sd), Math.round(1.5 * sd));
        const zl = round((lo - mu) / sd, 2), zh = round((hi - mu) / sd, 2);
        const pct = pick([10, 20, 25, 75, 80, 90, 95]);
        const zp = round(S.normInv(pct / 100), 2);
        const xp = mu + zp * sd;
        const below = S.normCdf(z1) * 100;
        const between = (S.normCdf(zh) - S.normCdf(zl)) * 100;
        return {
          title: 'Areas under the normal curve',
          context: `<p>Scores on a standardized cognitive test are normally distributed with μ = ${mu} and σ = ${sd}. Use the z table (round z to 2 decimals).</p>`,
          parts: [
            { label: `z-score for a score of ${x1}`, type: 'num', answer: z1, tol: 0.01 },
            { label: `Percentile rank of a score of ${x1} (percentage scoring below)`, type: 'num', answer: below, tol: 0.3, unit: '%',
              mistakes: [{ value: 100 - below, msg: 'That is the area above the score. A percentile rank is the area below.' }] },
            { label: `Percentage of people scoring between ${lo} and ${hi}`, type: 'num', answer: between, tol: 0.3, unit: '%' },
            { label: `Score at the ${pct}th percentile`, type: 'num', answer: xp, tol: 0.3 },
          ],
          hint: 'Convert each score to z. The table gives the area below z. For "between", subtract the smaller area from the larger. For a percentile, find the z with that area below it, then X = μ + zσ.',
          solution: [
            `z = (${x1} − ${mu}) ÷ ${sd} = ${fmt(z1)}; area below = ${fmt(S.normCdf(z1), 4)} → <strong>${fmt(below)}%</strong>`,
            `z(${lo}) = ${fmt(zl)}, area ${fmt(S.normCdf(zl), 4)}; z(${hi}) = ${fmt(zh)}, area ${fmt(S.normCdf(zh), 4)}; between = <strong>${fmt(between)}%</strong>`,
            `The z with ${pct}% below is ${fmt(zp)}; X = ${mu} + (${fmt(zp)})(${sd}) = <strong>${fmt(xp)}</strong>`,
          ],
        };
      });
    },
  ];

  // =====================================================================
  // Module 6 — Correlation and regression
  // =====================================================================
  const m6 = [
    function correlationRegression() {
      return retry(() => {
        const n = 6;
        const slope = pick([-3, -2, -1.5, 1, 1.5, 2, 3]);
        const x = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, n).sort((a, b) => a - b);
        const y = x.map((v) => Math.max(1, Math.round(20 + slope * v + randInt(-4, 4))));
        const r = S.pearson(x, y);
        if (!isFinite(r) || Math.abs(r) < 0.3) return null;
        const { a, b } = S.regression(x, y);
        const x0 = randInt(2, 9);
        const strength = Math.abs(r) >= 0.7 ? 'strong' : Math.abs(r) >= 0.4 ? 'moderate' : 'weak';
        const dir = r > 0 ? 'positive' : 'negative';
        const all = ['strong', 'moderate', 'weak'].flatMap((s) => ['positive', 'negative'].map((d) => `A ${s} ${d} relationship`));
        const correct = `A ${strength} ${dir} relationship`;
        const sums = { sx: S.sum(x), sy: S.sum(y), sxy: S.sum(x.map((v, i) => v * y[i])), sxx: S.sum(x.map((v) => v * v)), syy: S.sum(y.map((v) => v * v)) };
        return {
          title: 'Pearson correlation and simple regression',
          context: '<p>Weekly hours of exercise (X) and resting heart-rate change score (Y) for six participants:</p>' +
            table(['Participant', 'X', 'Y'], x.map((v, i) => [i + 1, v, y[i]])),
          parts: [
            { label: 'Pearson r (3 decimals)', type: 'num', answer: r, tol: 0.005 },
            mc('How would you describe this relationship?', correct, shuffle(all.filter((o) => o !== correct)).slice(0, 3)),
            { label: 'Regression slope b', type: 'num', answer: b, tol: 0.02 },
            { label: 'Regression intercept a', type: 'num', answer: a, tol: 0.05 },
            { label: `Predicted Y when X = ${x0}`, type: 'num', answer: a + b * x0, tol: 0.1 },
          ],
          hint: 'Compute ΣX, ΣY, ΣXY, ΣX² and ΣY². r = [nΣXY − ΣXΣY] ÷ √([nΣX² − (ΣX)²][nΣY² − (ΣY)²]). b = [nΣXY − ΣXΣY] ÷ [nΣX² − (ΣX)²]; a = mean Y − b × mean X. In Excel: CORREL, SLOPE, INTERCEPT.',
          solution: [
            `ΣX = ${sums.sx}, ΣY = ${sums.sy}, ΣXY = ${sums.sxy}, ΣX² = ${sums.sxx}, ΣY² = ${sums.syy}, n = ${n}`,
            `r = (${n}×${sums.sxy} − ${sums.sx}×${sums.sy}) ÷ √[(${n}×${sums.sxx} − ${sums.sx}²)(${n}×${sums.syy} − ${sums.sy}²)] = <strong>${fmt(r, 3)}</strong> (${strength}, ${dir})`,
            `b = (${n}×${sums.sxy} − ${sums.sx}×${sums.sy}) ÷ (${n}×${sums.sxx} − ${sums.sx}²) = <strong>${fmt(b, 3)}</strong>`,
            `a = ${fmt(sums.sy / n, 3)} − (${fmt(b, 3)})(${fmt(sums.sx / n, 3)}) = <strong>${fmt(a, 3)}</strong>`,
            `Ŷ = ${fmt(a, 3)} + (${fmt(b, 3)})(${x0}) = <strong>${fmt(a + b * x0)}</strong>`,
          ],
        };
      });
    },
  ];

  // =====================================================================
  // Module 7 — Probability
  // =====================================================================
  const m7 = [
    function twoOutcomeDraws() {
      const ctx = pick([
        { place: 'A hospital ward has', unit: 'patients', yes: 'vaccinated', no: 'not vaccinated' },
        { place: 'A clinic list has', unit: 'clients', yes: 'a smoker', no: 'a non-smoker' },
        { place: 'A research sample has', unit: 'participants', yes: 'in the treatment group', no: 'in the control group' },
        { place: 'A pharmacy bin has', unit: 'vials', yes: 'defective', no: 'not defective' },
      ]);
      const N = randInt(12, 30), k = randInt(4, N - 4);
      const p = k / N, q = 1 - p;
      const both = (k / N) * ((k - 1) / (N - 1));
      const neither = ((N - k) / N) * ((N - k - 1) / (N - 1));
      const one = 1 - both - neither;
      return {
        title: 'Two-outcome events: drawing without replacement',
        context: `<p>${ctx.place} ${N} ${ctx.unit}: ${k} are ${ctx.yes} and ${N - k} are ${ctx.no}. Each one is either ${ctx.yes} or ${ctx.no} — there are only two outcomes.</p>` +
          '<p>Give probabilities as decimals (4 decimals).</p>',
        parts: [
          { label: `P(one randomly chosen is ${ctx.yes})`, type: 'num', answer: p, tol: 0.001 },
          { label: `P(one randomly chosen is ${ctx.no})`, type: 'num', answer: q, tol: 0.001 },
          { label: `Two are chosen at random (without replacement): P(both are ${ctx.yes})`, type: 'num', answer: both, tol: 0.001,
            mistakes: [{ value: p * p, msg: 'That assumes replacement. After the first pick there is one fewer in that group and one fewer in total.' }] },
          { label: `P(neither is ${ctx.yes})`, type: 'num', answer: neither, tol: 0.001,
            mistakes: [{ value: q * q, msg: 'That assumes replacement. Update both counts for the second pick.' }] },
          { label: `P(exactly one of the two is ${ctx.yes})`, type: 'num', answer: one, tol: 0.001,
            mistakes: [{ value: p * (1 - p), msg: 'That is only one order (yes then no). Exactly one can happen in two orders — add both, or use 1 − P(both) − P(neither).' }] },
        ],
        hint: 'With two outcomes, P(no) = 1 − P(yes). Without replacement, multiply the first probability by the updated second probability. The three results for two picks (both, neither, exactly one) add to 1.',
        solution: [
          `P(${ctx.yes}) = ${k} ÷ ${N} = <strong>${fmt(p, 4)}</strong>; P(${ctx.no}) = 1 − ${fmt(p, 4)} = <strong>${fmt(q, 4)}</strong>`,
          `P(both) = (${k}/${N}) × (${k - 1}/${N - 1}) = <strong>${fmt(both, 4)}</strong>`,
          `P(neither) = (${N - k}/${N}) × (${N - k - 1}/${N - 1}) = <strong>${fmt(neither, 4)}</strong>`,
          `P(exactly one) = 1 − ${fmt(both, 4)} − ${fmt(neither, 4)} = <strong>${fmt(one, 4)}</strong> (or 2 × (${k}/${N}) × (${N - k}/${N - 1}))`,
        ],
      };
    },
    function independentTrials() {
      const ctx = pick([
        { lead: (pc) => `A medication relieves symptoms in ${pc}% of patients.`, who: 'patients', yes: 'responds', none: 'none respond', each: 'Each patient either responds or does not.' },
        { lead: (pc) => `A rapid test gives a positive result for ${pc}% of people screened.`, who: 'people', yes: 'tests positive', none: 'none test positive', each: 'Each result is either positive or negative.' },
        { lead: (pc) => `${pc}% of patients miss their follow-up appointment.`, who: 'patients', yes: 'misses', none: 'none miss', each: 'Each patient either misses the appointment or attends.' },
        { lead: () => 'A fair coin lands heads with probability 0.5.', who: 'tosses', yes: 'is heads', none: 'none are heads', coin: true, each: 'Each toss is either heads or tails.' },
      ]);
      const p = ctx.coin ? 0.5 : pick([0.2, 0.3, 0.4, 0.6, 0.7, 0.8]);
      const n = 3, q = 1 - p;
      const lead = ctx.lead(round(p * 100));
      return {
        title: 'Independent two-outcome trials',
        context: `<p>${lead} Three ${ctx.who} are observed independently. ${ctx.each}</p><p>Give probabilities as decimals (4 decimals).</p>`,
        parts: [
          { label: `P(all three: each one ${ctx.yes})`, type: 'num', answer: p ** n, tol: 0.001 },
          { label: `P(${ctx.none})`, type: 'num', answer: q ** n, tol: 0.001,
            mistakes: [{ value: 1 - p ** n, msg: 'That is P(not all three), which includes one or two. "None" means every one fails: (1 − p)³.' }] },
          { label: 'P(only the first one does, the other two do not)', type: 'num', answer: p * q * q, tol: 0.001 },
          { label: 'P(exactly one of the three, in any order)', type: 'num', answer: 3 * p * q * q, tol: 0.001,
            mistakes: [{ value: p * q * q, msg: 'That is one particular order. Exactly one can happen in 3 orders, so multiply by 3.' }] },
          { label: 'P(at least one of the three)', type: 'num', answer: 1 - q ** n, tol: 0.001,
            mistakes: [{ value: 3 * p, msg: 'Adding the probabilities double-counts the overlaps. Use 1 − P(none).' }] },
        ],
        hint: 'For independent events multiply. "None" = (1 − p)³. "Exactly one" = number of orders × the probability of one order. "At least one" = 1 − P(none).',
        solution: [
          `P(all three) = ${p}³ = <strong>${fmt(p ** n, 4)}</strong>`,
          `P(none) = ${round(q, 2)}³ = <strong>${fmt(q ** n, 4)}</strong>`,
          `P(first only) = ${p} × ${round(q, 2)} × ${round(q, 2)} = <strong>${fmt(p * q * q, 4)}</strong>`,
          `P(exactly one) = 3 × ${fmt(p * q * q, 4)} = <strong>${fmt(3 * p * q * q, 4)}</strong>`,
          `P(at least one) = 1 − ${fmt(q ** n, 4)} = <strong>${fmt(1 - q ** n, 4)}</strong>`,
        ],
      };
    },
    function binomial() {
      const n = randInt(5, 10), p = pick([0.1, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6]);
      const k = randInt(1, n - 1);
      const pmf = (j) => S.choose(n, j) * p ** j * (1 - p) ** (n - j);
      const pk = pmf(k);
      let cum = 0; for (let j = 0; j <= k; j++) cum += pmf(j);
      const p0 = pmf(0);
      return {
        title: 'The binomial distribution',
        context: `<p>A screening test returns a positive result for ${round(p * 100)}% of patients, and each result is either positive or negative. ${n} patients are screened independently.</p><p>Give probabilities as decimals (4 decimals).</p>`,
        parts: [
          { label: 'Expected number of positive results (μ = np)', type: 'num', answer: n * p, tol: 0.01 },
          { label: 'Standard deviation of the number of positives (σ = √(np(1 − p)))', type: 'num', answer: Math.sqrt(n * p * (1 - p)), tol: 0.01,
            mistakes: [{ value: n * p * (1 - p), msg: 'That is the variance — take the square root.' }] },
          { label: `P(exactly ${k} positive results)`, type: 'num', answer: pk, tol: 0.001,
            mistakes: [{ value: p ** k * (1 - p) ** (n - k), msg: `You left out the number of combinations, C(${n}, ${k}) = ${S.choose(n, k)}.` }] },
          { label: `P(${k} or fewer positive results)`, type: 'num', answer: cum, tol: 0.002,
            mistakes: [{ value: cum - pk, msg: `"${k} or fewer" includes ${k} itself.` }, { value: 1 - cum, msg: 'That is P(more than ' + k + ').' }] },
          { label: 'P(at least one positive result)', type: 'num', answer: 1 - p0, tol: 0.001 },
        ],
        hint: 'P(X = k) = C(n, k) pᵏ (1 − p)ⁿ⁻ᵏ. "k or fewer" adds P(0) through P(k). "At least one" = 1 − P(none). In Excel: BINOM.DIST(k, n, p, FALSE) for exactly k, TRUE for k or fewer.',
        solution: [
          `μ = ${n} × ${p} = <strong>${fmt(n * p)}</strong>; σ = √(${n} × ${p} × ${round(1 - p, 2)}) = <strong>${fmt(Math.sqrt(n * p * (1 - p)), 3)}</strong>`,
          `P(X = ${k}) = C(${n},${k}) × ${p}^${k} × ${round(1 - p, 2)}^${n - k} = ${S.choose(n, k)} × ${fmt(p ** k, 6)} × ${fmt((1 - p) ** (n - k), 6)} = <strong>${fmt(pk, 4)}</strong>`,
          'P(X ≤ ' + k + ') = ' + Array.from({ length: k + 1 }, (_, j) => fmt(pmf(j), 4)).join(' + ') + ` = <strong>${fmt(cum, 4)}</strong>`,
          `P(X ≥ 1) = 1 − ${round(1 - p, 2)}^${n} = 1 − ${fmt(p0, 4)} = <strong>${fmt(1 - p0, 4)}</strong>`,
        ],
      };
    },
    function conditional() {
      const tp = randInt(20, 60), fn = randInt(3, 15), fp = randInt(20, 80), tn = randInt(300, 800);
      const N = tp + fn + fp + tn;
      return {
        title: 'Two binary variables: joint and conditional probability',
        context: '<p>A new rapid test was evaluated on a group of patients. Both variables are binary: the test is positive or negative, and the patient has the condition or not.</p>' +
          table(['', 'Has condition', 'No condition', 'Total'], [
            ['Test positive', tp, fp, tp + fp], ['Test negative', fn, tn, fn + tn], ['Total', tp + fn, fp + tn, N]]) +
          '<p>Give probabilities as decimals (4 decimals).</p>',
        parts: [
          { label: 'P(has condition)', type: 'num', answer: (tp + fn) / N, tol: 0.001 },
          { label: 'P(test positive AND has condition)', type: 'num', answer: tp / N, tol: 0.001 },
          { label: 'P(test positive | has condition) — sensitivity', type: 'num', answer: tp / (tp + fn), tol: 0.001 },
          { label: 'P(test negative | no condition) — specificity', type: 'num', answer: tn / (fp + tn), tol: 0.001 },
          { label: 'P(has condition | test positive)', type: 'num', answer: tp / (tp + fp), tol: 0.001,
            mistakes: [{ value: tp / (tp + fn), msg: 'That is P(positive | condition). Here the given (the "|") is a positive test, so divide by the total who tested positive.' }] },
        ],
        hint: 'Joint probability: cell ÷ grand total. Conditional P(A | B): restrict to the row or column for B, then cell ÷ that total.',
        solution: [
          `P(condition) = ${tp + fn} ÷ ${N} = <strong>${fmt((tp + fn) / N, 4)}</strong>`,
          `P(positive and condition) = ${tp} ÷ ${N} = <strong>${fmt(tp / N, 4)}</strong>`,
          `Sensitivity = ${tp} ÷ ${tp + fn} = <strong>${fmt(tp / (tp + fn), 4)}</strong>; specificity = ${tn} ÷ ${fp + tn} = <strong>${fmt(tn / (fp + tn), 4)}</strong>`,
          `P(condition | positive) = ${tp} ÷ ${tp + fp} = <strong>${fmt(tp / (tp + fp), 4)}</strong>`,
        ],
      };
    },
  ];

  // =====================================================================
  // Module 8 — Introduction to SPSS (concept bank)
  // =====================================================================
  const spssBank = [
    ['In SPSS, where do you define a variable’s name, label, value labels and measurement level?', 'Variable View', ['Data View', 'Output Viewer', 'Syntax Editor']],
    ['In SPSS Data View, each row represents…', 'One case (e.g., one participant)', ['One variable', 'One value label', 'One analysis']],
    ['You coded gender as 1 = Female, 2 = Male, 3 = Another identity. Where do you tell SPSS what the codes mean?', 'Value Labels in Variable View', ['Variable Label in Data View', 'Compute Variable', 'Missing Values in Output']],
    ['Which menu path produces a frequency table and bar chart?', 'Analyze → Descriptive Statistics → Frequencies', ['Transform → Compute Variable', 'Data → Sort Cases', 'Graphs → Chart Builder → Scatter']],
    ['You need a new variable TOTAL = Q1 + Q2 + Q3. Which command do you use?', 'Transform → Compute Variable', ['Analyze → Compare Means', 'Data → Define Variable Properties', 'Transform → Recode into Same Variables']],
    ['Which SPSS measurement level should you assign to "satisfaction (1 = very poor to 5 = very good)"?', 'Ordinal', ['Nominal', 'Scale', 'String']],
    ['SPSS uses the term "Scale" for which levels of measurement?', 'Interval and ratio', ['Nominal and ordinal', 'Ordinal only', 'Any numeric variable']],
    ['A participant skipped a question and you entered 99. How do you stop SPSS including 99 in the mean?', 'Declare 99 as a user-missing value in Variable View', ['Delete the variable', 'Change the variable type to String', 'Sort the cases by that variable']],
    ['Which procedure gives the mean, standard deviation, minimum and maximum for several scale variables at once?', 'Analyze → Descriptive Statistics → Descriptives', ['Analyze → Descriptive Statistics → Crosstabs', 'Transform → Rank Cases', 'Data → Split File']],
    ['SPSS data files are saved with which extension?', '.sav', ['.spv', '.sps', '.xlsx']],
    ['The results of your analyses appear in which window (saved as .spv)?', 'Output Viewer', ['Data Editor', 'Variable View', 'Syntax Editor']],
    ['Which procedure produces a two-way contingency table with a chi-square test?', 'Analyze → Descriptive Statistics → Crosstabs', ['Analyze → Compare Means → Means', 'Analyze → Correlate → Bivariate', 'Transform → Compute Variable']],
  ];
  const m8 = [
    function spssConcepts() {
      const qs = shuffle(spssBank).slice(0, 4);
      return {
        title: 'SPSS fundamentals',
        context: '<p>Answer these questions about creating and managing an SPSS data file.</p>',
        parts: qs.map(([q, a, d]) => mc(q, a, d)),
        hint: 'Variable View defines variables; Data View holds cases in rows. Transform creates or changes variables; Analyze runs statistics.',
        solution: qs.map(([q, a]) => `${q} → <strong>${a}</strong>`),
      };
    },
  ];

  // =====================================================================
  // Module 9 — Hypothesis testing and chi-square
  // =====================================================================
  function chiOneWay() {
    return retry(() => {
      const k = randInt(3, 5);
      const labels = ['Walk-in', 'Phone', 'Online', 'Referral', 'Email'].slice(0, k);
      const N = k * randInt(12, 30);
      const E = N / k;
      const obs = Array(k).fill(0);
      const w = labels.map(() => 1 + Math.random() * 0.8);
      const ws = w.reduce((s, v) => s + v, 0);
      let left = N;
      for (let i = 0; i < k - 1; i++) { obs[i] = Math.round((N * w[i]) / ws); left -= obs[i]; }
      obs[k - 1] = left;
      if (obs.some((o) => o <= 0)) return null;
      const chi = obs.reduce((s, o) => s + (o - E) ** 2 / E, 0);
      const df = k - 1, crit = S.chiCrit(0.05, df);
      if (Math.abs(chi - crit) < 0.3) return null;
      const reject = chi > crit;
      return {
        title: 'One-way (goodness-of-fit) chi-square',
        context: `<p>A clinic wants to know whether patients are equally likely to book appointments through each of ${k} channels. Bookings for one month (<em>N</em> = ${N}):</p>` +
          table(labels, [obs]) + '<p>H₀: bookings are spread equally across channels. α = .05.</p>',
        parts: [
          { label: 'Expected frequency for each channel', type: 'num', answer: E, tol: 0.01 },
          { label: 'χ² statistic', type: 'num', answer: chi, tol: Math.max(0.02, chi * 0.01) },
          { label: 'Degrees of freedom', type: 'num', answer: df, tol: 0, mistakes: [{ value: k, msg: 'df for a one-way chi-square is the number of categories minus 1.' }] },
          { label: 'Critical value of χ² (α = .05)', type: 'num', answer: crit, tol: 0.01 },
          decisionPart(reject),
        ],
        hint: 'E = N ÷ k. χ² = Σ (O − E)² ÷ E. df = k − 1. Reject H₀ if χ² is greater than the critical value. In Excel: CHISQ.INV.RT(0.05, df).',
        solution: [
          `E = ${N} ÷ ${k} = ${fmt(E)}`,
          table(['Channel', 'O', 'E', '(O − E)² / E'], labels.map((l, i) => [l, obs[i], fmt(E), fmt((obs[i] - E) ** 2 / E, 3)])),
          `χ² = <strong>${fmt(chi, 3)}</strong>, df = ${df}, critical value = ${fmt(crit, 3)}`,
          reject ? `${fmt(chi, 3)} > ${fmt(crit, 3)}: <strong>reject H₀</strong>. Bookings are not spread equally.` : `${fmt(chi, 3)} ≤ ${fmt(crit, 3)}: <strong>fail to reject H₀</strong>. No evidence that bookings differ by channel.`,
        ],
      };
    });
  }
  function chiTwoWay() {
    return retry(() => {
      const cols = pick([['Yes', 'No'], ['Low', 'Medium', 'High']]);
      const rows = ['Program A', 'Program B'];
      const O = rows.map(() => cols.map(() => randInt(8, 45)));
      const R = O.map((r) => r.reduce((s, v) => s + v, 0));
      const C = cols.map((_, j) => O[0][j] + O[1][j]);
      const N = R[0] + R[1];
      const E = O.map((r, i) => r.map((_, j) => (R[i] * C[j]) / N));
      if (E.flat().some((e) => e < 5)) return null;
      const chi = O.flat().reduce((s, o, idx) => { const e = E.flat()[idx]; return s + (o - e) ** 2 / e; }, 0);
      const df = (rows.length - 1) * (cols.length - 1), crit = S.chiCrit(0.05, df);
      if (Math.abs(chi - crit) < 0.3) return null;
      const reject = chi > crit;
      const q = cols.length === 2 ? 'completed the program (Yes/No)' : 'reported low, medium or high engagement';
      return {
        title: 'Two-way chi-square (test of independence)',
        context: `<p>Participants in two programs ${q}:</p>` +
          table(['', ...cols, 'Total'], [...rows.map((r, i) => [r, ...O[i], R[i]]), ['Total', ...C, N]]) +
          '<p>H₀: the outcome is independent of program. α = .05.</p>',
        parts: [
          { label: `Expected frequency for Program A, ${cols[0]}`, type: 'num', answer: E[0][0], tol: 0.02 },
          { label: 'χ² statistic', type: 'num', answer: chi, tol: Math.max(0.03, chi * 0.015) },
          { label: 'Degrees of freedom', type: 'num', answer: df, tol: 0 },
          { label: 'Critical value of χ² (α = .05)', type: 'num', answer: crit, tol: 0.01 },
          decisionPart(reject),
        ],
        hint: 'E = (row total × column total) ÷ N for each cell. χ² = Σ (O − E)² ÷ E over every cell. df = (rows − 1)(columns − 1).',
        solution: [
          `E(Program A, ${cols[0]}) = ${R[0]} × ${C[0]} ÷ ${N} = ${fmt(E[0][0], 3)}`,
          'Expected frequencies:' + table(['', ...cols], rows.map((r, i) => [r, ...E[i].map((e) => fmt(e, 2))])),
          `χ² = <strong>${fmt(chi, 3)}</strong>, df = (2 − 1)(${cols.length} − 1) = ${df}, critical value = ${fmt(crit, 3)}`,
          reject ? `<strong>Reject H₀</strong>: the outcome is related to program.` : `<strong>Fail to reject H₀</strong>: no evidence of a relationship.`,
        ],
      };
    });
  }
  function hypothesisLogic() {
    const bank = [
      ['A Type I error is…', 'Rejecting H₀ when H₀ is actually true', ['Failing to reject H₀ when H₀ is false', 'Using the wrong test', 'A calculation mistake']],
      ['A Type II error is…', 'Failing to reject H₀ when H₀ is actually false', ['Rejecting H₀ when H₀ is true', 'Setting α too low', 'Using a one-tailed test']],
      ['The alpha level (α = .05) is…', 'The probability of a Type I error we are willing to accept', ['The probability that H₀ is true', 'The probability of a Type II error', 'The effect size']],
      ['If p = .03 and α = .05, you should…', 'Reject H₀', ['Fail to reject H₀', 'Accept H₁ as proven', 'Increase α']],
      ['The null hypothesis states that…', 'There is no effect or no difference in the population', ['The researcher’s prediction is true', 'The sample mean equals zero', 'The result is significant']],
      ['Why do we say "fail to reject H₀" rather than "accept H₀"?', 'A non-significant result does not prove H₀ is true', ['Because H₀ is always false', 'Because α is too high', 'Because SPSS uses that wording']],
      ['Falsification (Popper) means a scientific hypothesis must be…', 'Capable of being shown false by evidence', ['Proven true by a single study', 'Supported by expert opinion', 'Stated as a null hypothesis']],
    ];
    const qs = shuffle(bank).slice(0, 3);
    return {
      title: 'The logic of hypothesis testing',
      context: '<p>Answer these questions about the logic of hypothesis testing.</p>',
      parts: qs.map(([q, a, d]) => mc(q, a, d)),
      hint: 'We assume H₀ is true and ask how unlikely our result would be. If it is less likely than α, we reject H₀.',
      solution: qs.map(([q, a]) => `${q} → <strong>${a}</strong>`),
    };
  }
  const m9 = [chiOneWay, chiTwoWay, hypothesisLogic];

  // =====================================================================
  // Module 10 — CLT and the z-test
  // =====================================================================
  const m10 = [
    function zTest() {
      return retry(() => {
        const mu = randInt(60, 120), sigma = randInt(8, 20), n = pick([16, 25, 36, 49, 64, 81, 100]);
        const tails = pick([1, 2]);
        const se = sigma / Math.sqrt(n);
        const dir = pick([1, -1]);
        const xbar = round(mu + dir * se * (0.5 + Math.random() * 2.5), 1);
        const z = (xbar - mu) / se;
        const crit = S.zCrit(0.05, tails);
        const stat = tails === 2 ? Math.abs(z) : dir * z;
        if (Math.abs(stat - crit) < 0.1) return null;
        const reject = stat > crit;
        const p = tails === 2 ? 2 * (1 - S.normCdf(Math.abs(z))) : 1 - S.normCdf(stat);
        const h1 = tails === 2 ? 'the mean differs from' : dir > 0 ? 'the mean is greater than' : 'the mean is less than';
        return {
          title: 'The Central Limit Theorem and the z-test',
          context: `<p>Systolic blood pressure in the population has μ = ${mu} and σ = ${sigma}. A random sample of ${n} patients on a new diet has a mean of ${xbar}.</p>` +
            `<p>H₁: ${h1} ${mu} (${tails === 2 ? 'two' : 'one'}-tailed). α = .05.</p>`,
          parts: [
            { label: 'Mean of the sampling distribution of the mean (μₓ̄)', type: 'num', answer: mu, tol: 0 },
            { label: 'Standard error of the mean (σₓ̄)', type: 'num', answer: se, tol: 0.01,
              mistakes: [{ value: sigma / n, msg: 'Divide σ by the square root of n, not by n.' }] },
            { label: 'z statistic', type: 'num', answer: z, tol: 0.02 },
            { label: 'Critical z (positive value)', type: 'num', answer: crit, tol: 0.01,
              mistakes: [{ value: S.zCrit(0.05, 3 - tails), msg: tails === 2 ? 'That is the one-tailed critical value. A two-tailed test splits α across both tails.' : 'That is the two-tailed value. A one-tailed test puts all of α in one tail.' }] },
            decisionPart(reject),
          ],
          hint: 'By the CLT, sample means are normally distributed with mean μ and standard error σ ÷ √n. z = (x̄ − μ) ÷ SE. Critical z at α = .05: 1.96 (two-tailed), 1.645 (one-tailed).',
          solution: [
            `μₓ̄ = μ = ${mu}; SE = ${sigma} ÷ √${n} = ${sigma} ÷ ${Math.sqrt(n)} = <strong>${fmt(se, 3)}</strong>`,
            `z = (${xbar} − ${mu}) ÷ ${fmt(se, 3)} = <strong>${fmt(z)}</strong>`,
            `Critical z (${tails}-tailed, α = .05) = ${fmt(crit, 3)}; p ≈ ${fmt(p, 4)}`,
            reject ? '<strong>Reject H₀</strong>.' : '<strong>Fail to reject H₀</strong>.',
          ],
        };
      });
    },
  ];

  // =====================================================================
  // Module 11 — t-test: single mean and paired means
  // =====================================================================
  function tParts(t, df, tails, reject, extra) {
    return [
      ...extra,
      { label: 't statistic', type: 'num', answer: t, tol: Math.max(0.02, Math.abs(t) * 0.01) },
      { label: 'Degrees of freedom', type: 'num', answer: df, tol: 0, mistakes: [{ value: df + 1, msg: 'Remember to subtract: df = n − 1 for this test.' }] },
      { label: `Critical t (${tails}-tailed, α = .05, positive value)`, type: 'num', answer: S.tCrit(0.05, df, tails), tol: 0.01,
        mistakes: [{ value: S.tCrit(0.05, df, 3 - tails), msg: `That is the ${3 - tails}-tailed value.` }] },
      decisionPart(reject),
    ];
  }
  const m11 = [
    function oneSampleT() {
      return retry(() => {
        const n = randInt(6, 10), mu0 = pick([36.8, 98, 120, 70]);
        const scale = mu0 === 36.8 ? 0.4 : mu0 === 98 ? 6 : mu0 === 120 ? 10 : 8;
        const dec = mu0 === 36.8 ? 1 : 0;
        const shift = (Math.random() - 0.3) * scale * 1.5;
        const data = Array.from({ length: n }, () => round(mu0 + shift + (Math.random() - 0.5) * 2 * scale, dec));
        const m = S.mean(data), s = S.sampSD(data), se = s / Math.sqrt(n), t = (m - mu0) / se, df = n - 1;
        if (!isFinite(t)) return null;
        const crit = S.tCrit(0.05, df, 2);
        if (Math.abs(Math.abs(t) - crit) < 0.15) return null;
        const reject = Math.abs(t) > crit;
        const what = { 36.8: 'body temperature (°C)', 98: 'oxygen saturation (%)', 120: 'systolic blood pressure', 70: 'resting heart rate' }[mu0];
        return {
          title: 'The t-test for a single mean',
          context: `<p>A nurse measures ${what} for ${n} patients on a new medication:</p><p class="dataline">${list(data)}</p>` +
            `<p>The accepted population mean is ${mu0}; σ is unknown. Test H₀: μ = ${mu0} (two-tailed, α = .05).</p>`,
          parts: tParts(t, df, 2, reject, [
            { label: 'Sample mean', type: 'num', answer: m, tol: 0.01 },
            { label: 'Sample standard deviation (s)', type: 'num', answer: s, tol: Math.max(0.01, s * 0.01),
              mistakes: [{ value: S.popSD(data), msg: 'Use n − 1 for a sample SD.' }] },
            { label: 'Estimated standard error (s ÷ √n)', type: 'num', answer: se, tol: Math.max(0.005, se * 0.01) },
          ]),
          hint: 'We use t, not z, because σ is estimated by s. t = (x̄ − μ) ÷ (s ÷ √n), df = n − 1. In Excel: T.INV.2T(0.05, df).',
          solution: [
            `x̄ = ${fmt(m, 3)}; s = ${fmt(s, 3)}; SE = ${fmt(s, 3)} ÷ √${n} = ${fmt(se, 3)}`,
            `t = (${fmt(m, 3)} − ${mu0}) ÷ ${fmt(se, 3)} = <strong>${fmt(t, 3)}</strong>, df = ${df}`,
            `Critical t = ±${fmt(crit, 3)}. ${reject ? '<strong>Reject H₀</strong>.' : '<strong>Fail to reject H₀</strong>.'}`,
          ],
        };
      });
    },
    function pairedT() {
      return retry(() => {
        const n = randInt(6, 9);
        const effect = pick([-6, -4, -3, -2, 2, 3]);
        const before = randData(n, 20, 40);
        const after = before.map((b) => Math.max(0, b + effect + randInt(-5, 5)));
        const d = after.map((a, i) => a - before[i]);
        const md = S.mean(d), sd = S.sampSD(d);
        if (sd === 0) return null;
        const se = sd / Math.sqrt(n), t = md / se, df = n - 1;
        const crit = S.tCrit(0.05, df, 2);
        if (Math.abs(Math.abs(t) - crit) < 0.15) return null;
        const reject = Math.abs(t) > crit;
        return {
          title: 'The t-test for dependent (paired) means',
          context: '<p>Anxiety scores for the same participants before and after a mindfulness program:</p>' +
            table(['Participant', 'Before', 'After'], before.map((b, i) => [i + 1, b, after[i]])) +
            '<p>Use D = After − Before. Test H₀: μ<sub>D</sub> = 0 (two-tailed, α = .05).</p>',
          parts: tParts(t, df, 2, reject, [
            { label: 'Mean difference (D̄)', type: 'num', answer: md, tol: 0.01 },
            { label: 'Standard deviation of the differences (s<sub>D</sub>)', type: 'num', answer: sd, tol: Math.max(0.01, sd * 0.01) },
          ]),
          hint: 'Work with the difference scores only: t = D̄ ÷ (s<sub>D</sub> ÷ √n), df = n − 1 (n = number of pairs).',
          solution: [
            `Differences: ${list(d)}`,
            `D̄ = ${fmt(md, 3)}; s<sub>D</sub> = ${fmt(sd, 3)}; SE = ${fmt(sd, 3)} ÷ √${n} = ${fmt(se, 3)}`,
            `t = ${fmt(md, 3)} ÷ ${fmt(se, 3)} = <strong>${fmt(t, 3)}</strong>, df = ${df}, critical t = ±${fmt(crit, 3)}`,
            reject ? '<strong>Reject H₀</strong>: scores changed significantly.' : '<strong>Fail to reject H₀</strong>.',
          ],
        };
      });
    },
  ];

  // =====================================================================
  // Module 12 — t-test for independent means
  // =====================================================================
  const m12 = [
    function independentT() {
      return retry(() => {
        const n1 = randInt(5, 8), n2 = randInt(5, 8);
        const diff = pick([0, 3, 5, 8]);
        const g1 = randData(n1, 20, 40);
        const g2 = randData(n2, 20 + diff, 40 + diff);
        const m1v = S.mean(g1), m2v = S.mean(g2);
        const v1 = S.sampVar(g1), v2 = S.sampVar(g2);
        const df = n1 + n2 - 2;
        const sp2 = ((n1 - 1) * v1 + (n2 - 1) * v2) / df;
        const se = Math.sqrt(sp2 * (1 / n1 + 1 / n2));
        const t = (m1v - m2v) / se;
        const crit = S.tCrit(0.05, df, 2);
        if (Math.abs(Math.abs(t) - crit) < 0.15) return null;
        const reject = Math.abs(t) > crit;
        return {
          title: 'The t-test for two independent samples',
          context: '<p>Days to recovery for patients receiving standard care (Group 1) or a new physiotherapy protocol (Group 2):</p>' +
            `<p><strong>Group 1</strong> (n = ${n1}): ${list(g1)}<br><strong>Group 2</strong> (n = ${n2}): ${list(g2)}</p>` +
            '<p>Test H₀: μ₁ = μ₂ (two-tailed, α = .05), assuming equal variances.</p>',
          parts: [
            { label: 'Mean of Group 1', type: 'num', answer: m1v, tol: 0.01 },
            { label: 'Mean of Group 2', type: 'num', answer: m2v, tol: 0.01 },
            { label: 'Pooled variance (s²<sub>p</sub>)', type: 'num', answer: sp2, tol: Math.max(0.02, sp2 * 0.01) },
            { label: 'Standard error of the difference', type: 'num', answer: se, tol: Math.max(0.01, se * 0.01) },
            { label: 't statistic (Group 1 − Group 2)', type: 'num', answer: t, tol: Math.max(0.02, Math.abs(t) * 0.01) },
            { label: 'Degrees of freedom', type: 'num', answer: df, tol: 0,
              mistakes: [{ value: n1 + n2 - 1, msg: 'For independent samples, df = n₁ + n₂ − 2.' }] },
            { label: 'Critical t (two-tailed, α = .05, positive value)', type: 'num', answer: crit, tol: 0.01 },
            decisionPart(reject),
          ],
          hint: 's²<sub>p</sub> = [(n₁ − 1)s₁² + (n₂ − 1)s₂²] ÷ (n₁ + n₂ − 2). SE = √[s²<sub>p</sub>(1/n₁ + 1/n₂)]. t = (x̄₁ − x̄₂) ÷ SE.',
          solution: [
            `x̄₁ = ${fmt(m1v, 3)}, s₁² = ${fmt(v1, 3)}; x̄₂ = ${fmt(m2v, 3)}, s₂² = ${fmt(v2, 3)}`,
            `s²<sub>p</sub> = [(${n1 - 1})(${fmt(v1, 3)}) + (${n2 - 1})(${fmt(v2, 3)})] ÷ ${df} = <strong>${fmt(sp2, 3)}</strong>`,
            `SE = √[${fmt(sp2, 3)} × (1/${n1} + 1/${n2})] = <strong>${fmt(se, 3)}</strong>`,
            `t = (${fmt(m1v, 3)} − ${fmt(m2v, 3)}) ÷ ${fmt(se, 3)} = <strong>${fmt(t, 3)}</strong>, df = ${df}, critical t = ±${fmt(crit, 3)}`,
            reject ? '<strong>Reject H₀</strong>: recovery time differs between groups.' : '<strong>Fail to reject H₀</strong>.',
          ],
        };
      });
    },
    function chooseTest() {
      const bank = [
        ['Compare the proportion of smokers across three age groups.', 'Two-way chi-square', ['Independent-means t-test', 'Paired t-test', 'One-sample t-test']],
        ['Compare blood pressure before and after treatment in the same patients.', 'Paired (dependent) t-test', ['Independent-means t-test', 'z-test', 'One-way chi-square']],
        ['Compare exam scores of two separate classes.', 'Independent-means t-test', ['Paired t-test', 'One-way chi-square', 'Pearson correlation']],
        ['Test whether a sample mean differs from a known population mean when σ is known.', 'z-test', ['One-sample t-test', 'Paired t-test', 'Two-way chi-square']],
        ['Test whether a sample mean differs from a known population mean when σ is unknown.', 'One-sample t-test', ['z-test', 'Independent-means t-test', 'One-way chi-square']],
        ['Test whether patients prefer one of four clinic locations equally.', 'One-way chi-square', ['Two-way chi-square', 'Independent-means t-test', 'Pearson correlation']],
        ['Measure the strength of the linear relationship between age and reaction time.', 'Pearson correlation', ['Paired t-test', 'Two-way chi-square', 'z-test']],
      ];
      const qs = shuffle(bank).slice(0, 3);
      return {
        title: 'Choosing the right test',
        context: '<p>Pick the most appropriate analysis for each research question.</p>',
        parts: qs.map(([q, a, d]) => mc(q, a, d)),
        hint: 'Categories/counts → chi-square. Means: one group vs. a known value → z (σ known) or t (σ unknown); same people twice → paired t; two separate groups → independent t.',
        solution: qs.map(([q, a]) => `${q} → <strong>${a}</strong>`),
      };
    },
  ];

  // =====================================================================
  // Module definitions
  // =====================================================================
  const modules = [
    { id: 1, title: 'Frequency Distributions', objective: 'Evaluate basic methods of visually displaying data distributions and avoid distortion in charts and graphs.', gens: m1 },
    { id: 2, title: 'Measures of Central Tendency', objective: 'Calculate and assess measures of central tendency used to describe sets of data.', gens: m2 },
    { id: 3, title: 'Measures of Data Dispersion', objective: 'Calculate and assess measures of dispersion used to describe distributions of data.', gens: m3 },
    { id: 4, title: 'Standardized Scores', objective: 'Standardize and transform scores.', gens: m4 },
    { id: 5, title: 'The Standard Normal Curve', objective: 'Use z-scores and the standard normal curve to find areas and percentiles.', gens: m5 },
    { id: 6, title: 'Correlation and Simple Regression', objective: 'Explain and calculate correlation and simple regression.', gens: m6 },
    { id: 7, title: 'Probability Theory', objective: 'Apply probability theory to two-outcome (binary) events, including the binomial distribution.', gens: m7 },
    { id: 8, title: 'Introduction to SPSS', objective: 'Create and manage an SPSS data file.', gens: m8 },
    { id: 9, title: 'Hypothesis Testing and Chi-Square', objective: 'Explain the logic of hypothesis testing and complete one-way and two-way chi-square tests.', gens: m9 },
    { id: 10, title: 'Hypothesis Testing with Sample Means', objective: 'Apply the Central Limit Theorem and the z-test.', gens: m10 },
    { id: 11, title: 't-test: Single Mean and Paired Means', objective: 'Complete t-tests for a single mean and for dependent (paired) means.', gens: m11 },
    { id: 12, title: 't-test: Two Independent Samples', objective: 'Complete the t-test for two independent sample means and choose the appropriate test.', gens: m12 },
  ];
  modules.push({ id: 13, title: 'Review', objective: 'Mixed practice from Modules 1–12.', gens: [], review: true });

  /**
   * Mark a student's answer for one part.
   * Returns { correct, blank?, message, answer } where `message` never gives the answer away
   * (so the student can try again) and `answer` is the correct answer as display text.
   */
  function markPart(part, raw) {
    if (part.type === 'mc') {
      const answer = part.options[part.answer];
      const idx = raw === '' || raw == null ? -1 : Number(raw);
      if (idx < 0) return { correct: false, blank: true, message: 'No answer selected.', answer };
      return idx === part.answer
        ? { correct: true, message: 'Correct.', answer }
        : { correct: false, message: 'Not quite. Re-read the question and think about which option fits best.', answer };
    }
    const answer = fmt(part.answer, Number.isInteger(part.answer) ? 0 : Math.abs(part.answer) < 1 ? 4 : 3) + (part.unit || '');
    const txt = String(raw ?? '').trim().replace(/,/g, '').replace(/%$/, '');
    if (txt === '') return { correct: false, blank: true, message: 'No answer entered.', answer };
    const v = Number(txt);
    if (!isFinite(v)) return { correct: false, message: 'Please enter a number (use a decimal point, e.g. 12.35).', answer };
    const tol = part.tol != null ? part.tol : Math.max(0.01, Math.abs(part.answer) * 0.01);
    if (Math.abs(v - part.answer) <= tol + 1e-9) return { correct: true, message: 'Correct.', answer };
    for (const m of part.mistakes || []) {
      if (Math.abs(m.value - part.answer) > tol && Math.abs(v - m.value) <= Math.max(tol, Math.abs(m.value) * 0.01)) {
        return { correct: false, message: m.msg, answer };
      }
    }
    if (part.answer !== 0 && Math.abs(v + part.answer) <= tol) {
      return { correct: false, message: 'Right size, wrong sign. Check the order of subtraction.', answer };
    }
    if (part.unit === '%' && Math.abs(v * 100 - part.answer) <= tol) {
      return { correct: false, message: 'You entered a proportion; this asks for a percentage (multiply by 100).', answer };
    }
    if (Math.abs(v - part.answer) <= Math.max(tol * 5, Math.abs(part.answer) * 0.05)) {
      return { correct: false, message: 'Close, but not within rounding. Avoid rounding until the final step.', answer };
    }
    return { correct: false, message: 'Not quite. Check your working, or open the hint.', answer };
  }

  function generate(moduleId) {
    let mod = modules.find((m) => m.id === moduleId);
    if (mod.review) mod = pick(modules.filter((m) => !m.review));
    const q = pick(mod.gens)();
    q.fromModule = mod.id;
    return q;
  }

  root.TutorModules = { modules, generate, markPart, _generators: { m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m11, m12 } };
})(typeof window !== 'undefined' ? window : globalThis);
