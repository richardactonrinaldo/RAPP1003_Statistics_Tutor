/* Run with: node test/run-tests.js */
'use strict';
require('../js/stats.js');
require('../js/modules.js');
const S = globalThis.Stats;
const T = globalThis.TutorModules;

let failures = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { failures++; console.error('FAIL:', msg); } }
const near = (a, b, tol) => Math.abs(a - b) <= tol;

// ---- distribution functions against printed table values ----
ok(near(S.normCdf(1.96), 0.9750, 1e-4), 'normCdf(1.96)');
ok(near(S.normCdf(-1), 0.1587, 1e-4), 'normCdf(-1)');
ok(near(S.zCrit(0.05, 2), 1.960, 1e-3), 'z crit two-tailed');
ok(near(S.zCrit(0.05, 1), 1.645, 1e-3), 'z crit one-tailed');
[[1, 12.706], [5, 2.571], [10, 2.228], [20, 2.086], [30, 2.042]].forEach(([df, v]) => ok(near(S.tCrit(0.05, df, 2), v, 1e-3), `t crit df=${df}`));
[[5, 2.015], [10, 1.812]].forEach(([df, v]) => ok(near(S.tCrit(0.05, df, 1), v, 1e-3), `t crit one-tailed df=${df}`));
[[1, 3.841], [2, 5.991], [3, 7.815], [4, 9.488], [6, 12.592]].forEach(([df, v]) => ok(near(S.chiCrit(0.05, df), v, 1e-3), `chi crit df=${df}`));
ok(near(S.sampSD([2, 4, 4, 4, 5, 5, 7, 9]), 2.138, 1e-3), 'sample SD');
ok(S.popSD([2, 4, 4, 4, 5, 5, 7, 9]) === 2, 'population SD');
ok(S.choose(10, 3) === 120, 'choose');

// ---- every generator: well-formed, and its own answers mark correct ----
const RUNS = 300;
for (const mod of T.modules) {
  for (let r = 0; r < (mod.review ? 100 : RUNS); r++) {
    const q = T.generate(mod.id);
    const tag = `M${mod.id} ${q.title}`;
    ok(q.title && q.context && q.parts.length && q.solution.length && q.hint, `${tag}: missing fields`);
    const text = q.context + q.solution.join('') + q.hint + q.parts.map((p) => p.label + (p.options || []).join('')).join('');
    ok(!/NaN|undefined|Infinity/.test(text), `${tag}: bad text`);
    q.parts.forEach((p, i) => {
      if (p.type === 'num') {
        ok(Number.isFinite(p.answer), `${tag} part ${i}: non-finite answer`);
        // student typing the answer rounded to 2 (or 3/4 for small values) decimals must be marked correct
        const d = Math.abs(p.answer) < 1 ? 4 : 2;
        const typed = String(S.round(p.answer, d));
        ok(T.markPart(p, typed).correct, `${tag} part ${i} "${p.label}": rounded answer ${typed} vs ${p.answer} (tol ${p.tol}) marked wrong`);
        ok(!T.markPart(p, String(p.answer + 1000)).correct, `${tag} part ${i}: wildly wrong answer marked correct`);
      } else {
        ok(p.options.length >= 2 && p.answer >= 0 && p.answer < p.options.length, `${tag} part ${i}: bad MC`);
        ok(new Set(p.options).size === p.options.length, `${tag} part ${i}: duplicate options`);
        ok(T.markPart(p, String(p.answer)).correct, `${tag} part ${i}: MC answer marked wrong`);
      }
    });
  }
}

console.log(`${checks} checks, ${failures} failures`);
process.exit(failures ? 1 : 0);
