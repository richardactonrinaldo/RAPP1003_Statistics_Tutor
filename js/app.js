/* app.js — user interface for the RAPP1003 Statistics Tutor. */
(function () {
  'use strict';
  const { modules, generate, markPart } = window.TutorModules;
  const $ = (id) => document.getElementById(id);
  const STORE = 'rapp1003-tutor-progress-v1';

  // ---------- progress (localStorage, per browser) ----------
  function loadProgress() {
    try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; }
  }
  function saveProgress(p) {
    try { localStorage.setItem(STORE, JSON.stringify(p)); } catch { /* storage unavailable */ }
  }
  let progress = loadProgress();
  const statFor = (id) => progress[id] || { questions: 0, correct: 0, total: 0 };

  // ---------- state ----------
  let current = null;      // { moduleId, q }
  let firstAttempt = true; // only the first attempt counts toward progress

  // ---------- module navigation ----------
  function renderNav() {
    const list = $('moduleList');
    const sel = $('moduleSelect');
    list.innerHTML = '';
    sel.innerHTML = '<option value="">Choose a module…</option>';
    modules.forEach((m) => {
      const s = statFor(m.id);
      const pct = s.total ? Math.round((s.correct / s.total) * 100) : null;
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'module-btn' + (current && current.moduleId === m.id ? ' active' : '');
      btn.innerHTML = `<span class="num">${m.id}</span><span class="name">${m.title}</span>` +
        `<span class="pct${pct === null ? ' empty' : pct >= 80 ? ' good' : pct >= 60 ? ' ok' : ' low'}">${pct === null ? '' : pct + '%'}</span>`;
      if (current && current.moduleId === m.id) btn.setAttribute('aria-current', 'true');
      btn.addEventListener('click', () => openModule(m.id));
      li.appendChild(btn);
      list.appendChild(li);

      const opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = `Module ${m.id}: ${m.title}`;
      if (current && current.moduleId === m.id) opt.selected = true;
      sel.appendChild(opt);
    });
  }

  function renderStats() {
    const s = statFor(current.moduleId);
    $('moduleStats').innerHTML = s.questions
      ? `<strong>${s.questions}</strong> question${s.questions === 1 ? '' : 's'} attempted<br><strong>${s.correct}/${s.total}</strong> parts correct on first try`
      : 'No questions attempted yet';
  }

  function openModule(id) {
    const m = modules.find((x) => x.id === id);
    current = { moduleId: id, q: null };
    $('welcome').hidden = true;
    $('moduleView').hidden = false;
    $('moduleEyebrow').textContent = `Module ${m.id}`;
    $('moduleTitle').textContent = m.title;
    $('moduleObjective').textContent = m.objective;
    renderNav();
    renderStats();
    newQuestion();
    $('main').focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    history.replaceState(null, '', `#module-${id}`);
  }

  // ---------- question rendering ----------
  function newQuestion() {
    const q = generate(current.moduleId);
    current.q = q;
    firstAttempt = true;
    $('qTitle').textContent = q.title;
    $('qFrom').textContent = current.moduleId === 13 ? `From Module ${q.fromModule}` : '';
    $('qContext').innerHTML = q.context;
    $('hintBox').innerHTML = `<strong>Hint:</strong> ${q.hint}`;
    $('hintBox').hidden = true;
    $('hintBtn').setAttribute('aria-expanded', 'false');
    $('result').hidden = true;
    $('solution').hidden = true;
    $('solution').open = false;
    $('solutionSteps').innerHTML = q.solution.map((s) => `<li>${s}</li>`).join('');
    $('retryBtn').hidden = true;
    $('showBtn').hidden = true;
    $('submitBtn').hidden = false;
    attempts = 0;
    lastResults = [];

    const parts = $('qParts');
    parts.innerHTML = '';
    q.parts.forEach((p, i) => {
      const li = document.createElement('li');
      li.className = 'part';
      const id = `part-${i}`;
      if (p.type === 'num') {
        li.innerHTML = `<label for="${id}" class="part-label">${p.label}</label>
          <div class="input-row"><input id="${id}" name="${id}" type="text" inputmode="decimal" autocomplete="off" spellcheck="false">${p.unit ? `<span class="unit">${p.unit}</span>` : ''}</div>
          <p class="feedback" id="${id}-fb" aria-live="polite"></p>`;
      } else {
        li.innerHTML = `<fieldset><legend class="part-label">${p.label}</legend>
          ${p.options.map((o, j) => `<label class="choice"><input type="radio" name="${id}" value="${j}"> <span>${o}</span></label>`).join('')}
          </fieldset><p class="feedback" id="${id}-fb" aria-live="polite"></p>`;
      }
      parts.appendChild(li);
    });
    const first = parts.querySelector('input');
    if (first && current.q) setTimeout(() => first.focus({ preventScroll: true }), 0);
  }

  function readAnswer(i, p) {
    if (p.type === 'num') return $(`part-${i}`).value;
    const checked = document.querySelector(`input[name="part-${i}"]:checked`);
    return checked ? checked.value : '';
  }

  let attempts = 0;
  let lastResults = [];

  function submit(e) {
    e.preventDefault();
    const q = current.q;
    const results = q.parts.map((p, i) => markPart(p, readAnswer(i, p)));
    if (results.every((r) => r.blank)) {
      showResult('warn', 'Enter at least one answer before submitting.');
      return;
    }
    attempts++;
    lastResults = results;
    const correct = results.filter((r) => r.correct).length;
    const n = q.parts.length;
    const reveal = correct === n || attempts >= 2;

    results.forEach((r, i) => {
      const li = $('qParts').children[i];
      li.classList.remove('is-correct', 'is-wrong');
      li.classList.add(r.correct ? 'is-correct' : 'is-wrong');
      li.querySelectorAll('input').forEach((inp) => { inp.disabled = true; });
      setFeedback(i, r, reveal);
    });

    if (firstAttempt) {
      const s = statFor(current.moduleId);
      progress[current.moduleId] = { questions: s.questions + 1, correct: s.correct + correct, total: s.total + n };
      saveProgress(progress);
      firstAttempt = false;
      renderNav();
      renderStats();
    }

    let kind, msg;
    if (correct === n) {
      kind = 'good';
      msg = attempts === 1
        ? `Excellent \u2014 all ${n} parts correct. Check your method against the worked solution, or try a new question.`
        : `All ${n} parts correct on attempt ${attempts}. Well done for working it through.`;
    } else if (!reveal) {
      kind = correct >= n / 2 ? 'ok' : 'low';
      msg = `${correct} of ${n} parts correct. Read the feedback, fix the parts marked \u2717 and try again, or show the solution.`;
    } else {
      kind = 'low';
      msg = `${correct} of ${n} parts correct. The correct answers are now shown \u2014 work through the solution step by step, then try a new question. If this topic keeps causing trouble, raise it at your next check-in or with peer tutoring.`;
    }
    showResult(kind, msg);
    $('submitBtn').hidden = true;
    $('retryBtn').hidden = reveal;
    $('showBtn').hidden = reveal;
    if (reveal) showSolution(correct < n);
  }

  function setFeedback(i, r, reveal) {
    const fb = $(`part-${i}-fb`);
    fb.textContent = (r.correct ? '\u2713 ' : '\u2717 ') + r.message;
    if (!r.correct && reveal) {
      const ans = document.createElement('span');
      ans.className = 'answer';
      ans.textContent = ` Answer: ${r.answer}`;
      fb.appendChild(ans);
    }
  }

  function showSolution(open) {
    lastResults.forEach((r, i) => setFeedback(i, r, true));
    $('solution').hidden = false;
    $('solution').open = open;
    $('retryBtn').hidden = true;
    $('showBtn').hidden = true;
  }

  function showResult(kind, msg) {
    const r = $('result');
    r.className = `result ${kind}`;
    r.textContent = msg;
    r.hidden = false;
  }

  /** Unlock the parts marked wrong so the student can try again; correct parts stay locked. */
  function retry() {
    let firstWrong = null;
    $('qParts').querySelectorAll('.part').forEach((li, i) => {
      if (lastResults[i] && lastResults[i].correct) return;
      li.classList.remove('is-wrong');
      li.querySelectorAll('input').forEach((inp) => {
        inp.disabled = false;
        if (!firstWrong) firstWrong = inp;
      });
      $(`part-${i}-fb`).textContent = '';
    });
    $('result').hidden = true;
    $('retryBtn').hidden = true;
    $('showBtn').hidden = true;
    $('submitBtn').hidden = false;
    if (firstWrong) firstWrong.focus();
  }

  // ---------- wiring ----------
  $('answerForm').addEventListener('submit', submit);
  $('newBtn').addEventListener('click', newQuestion);
  $('retryBtn').addEventListener('click', retry);
  $('showBtn').addEventListener('click', () => showSolution(true));
  $('hintBtn').addEventListener('click', () => {
    const box = $('hintBox');
    box.hidden = !box.hidden;
    $('hintBtn').setAttribute('aria-expanded', String(!box.hidden));
  });
  $('moduleSelect').addEventListener('change', (e) => { if (e.target.value) openModule(Number(e.target.value)); });
  $('resetProgress').addEventListener('click', () => {
    if (!window.confirm('Clear your saved progress for every module?')) return;
    progress = {};
    saveProgress(progress);
    renderNav();
    if (current) renderStats();
  });

  function fromHash() {
    const m = /^#module-(\d+)$/.exec(location.hash);
    const id = m ? Number(m[1]) : null;
    if (id && modules.some((x) => x.id === id) && (!current || current.moduleId !== id)) openModule(id);
  }
  window.addEventListener('hashchange', fromHash);
  renderNav();
  fromHash();
})();
