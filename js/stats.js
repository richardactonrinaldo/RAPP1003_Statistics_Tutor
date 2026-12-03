/*
 * stats.js — statistics helpers for the RAPP1003 Statistics Tutor.
 * Plain browser script (no build step). Exposes window.Stats.
 */
(function (root) {
  'use strict';

  // ---------- descriptive ----------
  const sum = (a) => a.reduce((s, v) => s + v, 0);
  const mean = (a) => sum(a) / a.length;
  const sorted = (a) => [...a].sort((x, y) => x - y);
  function median(a) {
    const s = sorted(a), n = s.length, m = Math.floor(n / 2);
    return n % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }
  function modes(a) {
    const c = new Map();
    a.forEach((v) => c.set(v, (c.get(v) || 0) + 1));
    const max = Math.max(...c.values());
    return [...c.entries()].filter(([, f]) => f === max).map(([v]) => v).sort((x, y) => x - y);
  }
  const ss = (a) => { const m = mean(a); return sum(a.map((v) => (v - m) ** 2)); };
  const popVar = (a) => ss(a) / a.length;
  const sampVar = (a) => ss(a) / (a.length - 1);
  const popSD = (a) => Math.sqrt(popVar(a));
  const sampSD = (a) => Math.sqrt(sampVar(a));

  function pearson(x, y) {
    const n = x.length;
    const sx = sum(x), sy = sum(y);
    const sxy = sum(x.map((v, i) => v * y[i]));
    const sxx = sum(x.map((v) => v * v)), syy = sum(y.map((v) => v * v));
    return (n * sxy - sx * sy) / Math.sqrt((n * sxx - sx * sx) * (n * syy - sy * sy));
  }
  function regression(x, y) {
    const n = x.length;
    const sx = sum(x), sy = sum(y);
    const sxy = sum(x.map((v, i) => v * y[i]));
    const sxx = sum(x.map((v) => v * v));
    const b = (n * sxy - sx * sy) / (n * sxx - sx * sx);
    return { b, a: sy / n - b * (sx / n) };
  }

  // ---------- special functions ----------
  function erf(x) {
    // Abramowitz & Stegun 7.1.26 refined with a series for small |x|
    const sign = x < 0 ? -1 : 1;
    x = Math.abs(x);
    if (x < 3) {
      // Maclaurin series, converges well for |x| < 3
      let term = x, s = x, n = 0;
      while (Math.abs(term) > 1e-16 * Math.abs(s)) {
        n++;
        term *= (-x * x) / n;
        s += term / (2 * n + 1);
        if (n > 200) break;
      }
      return sign * (2 / Math.sqrt(Math.PI)) * s;
    }
    const t = 1 / (1 + 0.3275911 * x);
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return sign * y;
  }
  const normCdf = (z) => 0.5 * (1 + erf(z / Math.SQRT2));

  function normInv(p) {
    // Acklam's algorithm
    if (p <= 0) return -Infinity;
    if (p >= 1) return Infinity;
    const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
    const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
    const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
    const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
    const pl = 0.02425;
    let q, r;
    if (p < pl) {
      q = Math.sqrt(-2 * Math.log(p));
      return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    }
    if (p > 1 - pl) {
      q = Math.sqrt(-2 * Math.log(1 - p));
      return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    }
    q = p - 0.5; r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }

  function lgamma(x) {
    const g = 7;
    const coef = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
      -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgamma(1 - x);
    x -= 1;
    let a = coef[0];
    const t = x + g + 0.5;
    for (let i = 1; i < g + 2; i++) a += coef[i] / (x + i);
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
  }

  function betacf(a, b, x) {
    const MAXIT = 300, EPS = 3e-14, FPMIN = 1e-300;
    const qab = a + b, qap = a + 1, qam = a - 1;
    let c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    d = 1 / d;
    let h = d;
    for (let m = 1; m <= MAXIT; m++) {
      const m2 = 2 * m;
      let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d;
      const del = d * c;
      h *= del;
      if (Math.abs(del - 1) < EPS) break;
    }
    return h;
  }
  function ibeta(x, a, b) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    if (x < (a + 1) / (a + b + 2)) return bt * betacf(a, b, x) / a;
    return 1 - bt * betacf(b, a, 1 - x) / b;
  }

  function gammaP(a, x) {
    if (x <= 0) return 0;
    if (x < a + 1) {
      let ap = a, s = 1 / a, del = s;
      for (let n = 0; n < 500; n++) {
        ap++; del *= x / ap; s += del;
        if (Math.abs(del) < Math.abs(s) * 1e-15) break;
      }
      return s * Math.exp(-x + a * Math.log(x) - lgamma(a));
    }
    // continued fraction for Q
    const FPMIN = 1e-300;
    let b = x + 1 - a, c = 1 / FPMIN, d = 1 / b, h = d;
    for (let i = 1; i < 500; i++) {
      const an = -i * (i - a);
      b += 2;
      d = an * d + b; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = b + an / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d;
      const del = d * c;
      h *= del;
      if (Math.abs(del - 1) < 1e-15) break;
    }
    return 1 - Math.exp(-x + a * Math.log(x) - lgamma(a)) * h;
  }

  function tCdf(t, df) {
    const x = df / (df + t * t);
    const tail = 0.5 * ibeta(x, df / 2, 0.5);
    return t >= 0 ? 1 - tail : tail;
  }
  const chiCdf = (x, df) => gammaP(df / 2, x / 2);

  function bisect(f, target, lo, hi) {
    for (let i = 0; i < 200; i++) {
      const mid = (lo + hi) / 2;
      if (f(mid) < target) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }
  const tInv = (p, df) => bisect((t) => tCdf(t, df), p, -1e3, 1e3);
  const chiInv = (p, df) => bisect((x) => chiCdf(x, df), p, 0, 1e4);

  /** critical t for alpha; tails = 1 or 2 (positive value) */
  const tCrit = (alpha, df, tails) => tInv(1 - alpha / tails, df);
  const zCrit = (alpha, tails) => normInv(1 - alpha / tails);
  const chiCrit = (alpha, df) => chiInv(1 - alpha, df);

  // ---------- combinatorics ----------
  function choose(n, k) {
    if (k < 0 || k > n) return 0;
    let r = 1;
    for (let i = 1; i <= k; i++) r = r * (n - k + i) / i;
    return Math.round(r);
  }

  // ---------- random + formatting ----------
  const randInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  function shuffle(a) {
    const b = [...a];
    for (let i = b.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [b[i], b[j]] = [b[j], b[i]];
    }
    return b;
  }
  const round = (v, d = 2) => Math.round((v + Number.EPSILON) * 10 ** d) / 10 ** d;
  /** format with up to d decimals, trailing zeros removed */
  const fmt = (v, d = 2) => String(round(v, d));

  root.Stats = {
    sum, mean, median, modes, sorted, ss, popVar, sampVar, popSD, sampSD, pearson, regression,
    erf, normCdf, normInv, lgamma, ibeta, gammaP, tCdf, chiCdf, tInv, chiInv, tCrit, zCrit, chiCrit,
    choose, randInt, pick, shuffle, round, fmt,
  };
})(typeof window !== 'undefined' ? window : globalThis);
