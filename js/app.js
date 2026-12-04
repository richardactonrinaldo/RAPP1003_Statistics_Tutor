/* app.js — user interface for the RAPP1003 Statistics Tutor. */
(function () {
  'use strict';
  const { modules, generate, markPart } = window.TutorModules;
  const $ = (id) => document.getElementById(id);
  const STORE = 'rapp1003-tutor-progress-v2';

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
  // Per-part state: { attempts, done, correct, result }
  let partState = [];
  let counted = false; // has this question been counted toward progress yet?

  function newQuestion() {
    const q = generate(current.moduleId);
    current.q = q;
    counted = false;
    partState = q.parts.map(() => ({ attempts: 0, done: false, correct: false, result: null }));
    $('qTitle').textContent = q.title;
    $('qFrom').textContent = current.moduleId === 12 ? `From Module ${q.fromModule}` : '';
    $('qContext').innerHTML = q.context;
    $('hintBox').innerHTML = `<strong>Hint:</strong> ${q.hint}`;
    $('hintBox').hidden = true;
    $('hintBtn').setAttribute('aria-expanded', 'false');
    $('result').hidden = true;
    $('solution').hidden = true;
    $('solution').open = false;
    $('solutionSteps').innerHTML = q.solution.map((s) => `<li>${s}</li>`).join('');
    $('showBtn').hidden = true;
    $('submitBtn').hidden = false;

    const parts = $('qParts');
    parts.innerHTML = '';
    q.parts.forEach((p, i) => {
      const li = document.createElement('li');
      li.className = 'part';
      const id = `part-${i}`;
      const check = `<button type="button" class="btn check-btn" data-part="${i}">Check</button>`;
      if (p.type === 'num') {
        li.innerHTML = `<label for="${id}" class="part-label">${p.label}</label>
          <div class="input-row"><input id="${id}" name="${id}" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" data-part="${i}">${p.unit ? `<span class="unit">${p.unit}</span>` : ''}${check}</div>
          <p class="feedback" id="${id}-fb" aria-live="polite"></p>`;
      } else {
        li.innerHTML = `<fieldset><legend class="part-label">${p.label}</legend>
          ${p.options.map((o, j) => `<label class="choice"><input type="radio" name="${id}" value="${j}"> <span>${o}</span></label>`).join('')}
          </fieldset><div class="input-row">${check}</div><p class="feedback" id="${id}-fb" aria-live="polite"></p>`;
      }
      parts.appendChild(li);
    });
    const first = parts.querySelector('input');
    if (first) setTimeout(() => first.focus({ preventScroll: true }), 0);
  }

  function readAnswer(i, p) {
    if (p.type === 'num') return $(`part-${i}`).value;
    const checked = document.querySelector(`input[name="part-${i}"]:checked`);
    return checked ? checked.value : '';
  }

  /** Record a part's first check toward the module's progress. */
  function countFirstTry(correct) {
    const s = statFor(current.moduleId);
    progress[current.moduleId] = {
      questions: s.questions + (counted ? 0 : 1),
      correct: s.correct + (correct ? 1 : 0),
      total: s.total + 1,
    };
    counted = true;
    saveProgress(progress);
    renderNav();
    renderStats();
  }

  function lockPart(i) {
    const li = $('qParts').children[i];
    li.querySelectorAll('input, .check-btn').forEach((el) => { el.disabled = true; });
  }

  /**
   * Check one part. A wrong first answer gets feedback and stays open for another try;
   * a second wrong answer reveals the correct answer. Returns false if the part was blank.
   */
  function checkPart(i, quiet) {
    const st = partState[i];
    if (st.done) return true;
    const p = current.q.parts[i];
    const r = markPart(p, readAnswer(i, p));
    const li = $('qParts').children[i];
    if (r.blank) {
      if (!quiet) {
        $(`part-${i}-fb`).textContent = p.type === 'mc' ? 'Choose an answer first.' : 'Enter an answer first.';
        li.classList.remove('is-correct', 'is-wrong');
      }
      return false;
    }
    st.attempts++;
    st.result = r;
    if (st.attempts === 1) countFirstTry(r.correct);
    li.classList.remove('is-correct', 'is-wrong');
    li.classList.add(r.correct ? 'is-correct' : 'is-wrong');
    // a two-option choice gets no second try: the other option would give the answer away
    const maxTries = p.type === 'mc' && p.options.length <= 2 ? 1 : 2;
    if (r.correct || st.attempts >= maxTries) {
      st.done = true;
      st.correct = r.correct;
      lockPart(i);
    }
    setFeedback(i, r, st.done && !r.correct, st.attempts === 1 && !r.correct);
    $('showBtn').hidden = false;
    updateSummary();
    if (st.done) focusNextOpen(i);
    return true;
  }

  function focusNextOpen(i) {
    const n = current.q.parts.length;
    for (let k = 1; k <= n; k++) {
      const j = (i + k) % n;
      if (!partState[j].done) {
        const el = $('qParts').children[j].querySelector('input');
        if (el) el.focus({ preventScroll: false });
        return;
      }
    }
  }

  function checkAll(e) {
    if (e) e.preventDefault();
    let any = false;
    current.q.parts.forEach((_, i) => { if (!partState[i].done && checkPart(i, true)) any = true; });
    if (!any && partState.some((s) => !s.done)) showResult('warn', 'Enter at least one answer before checking.');
  }

  function updateSummary() {
    const n = current.q.parts.length;
    const done = partState.filter((s) => s.done).length;
    const firstTry = partState.filter((s) => s.correct && s.attempts === 1).length;
    const right = partState.filter((s) => s.correct).length;
    if (done < n) {
      const checked = partState.filter((s) => s.attempts > 0).length;
      showResult('info', `${checked} of ${n} parts checked · ${right} correct so far. Fix any part marked ✗ and check it again.`);
      return;
    }
    let kind, msg;
    if (right === n) {
      kind = 'good';
      msg = firstTry === n
        ? `Excellent — all ${n} parts correct on the first try. Check your method against the worked solution, or try a new question.`
        : `All ${n} parts correct (${firstTry} on the first try). Well done for working it through.`;
    } else {
      kind = right >= n / 2 ? 'ok' : 'low';
      msg = `${right} of ${n} parts correct. The answers you missed are shown — work through the solution step by step, then try a new question.` +
        (right < n / 2 ? ' If this topic keeps causing trouble, raise it at your next check-in or with peer tutoring.' : '');
    }
    showResult(kind, msg);
    $('submitBtn').hidden = true;
    $('showBtn').hidden = true;
    $('solution').hidden = false;
    $('solution').open = right < n;
  }

  function setFeedback(i, r, reveal, canRetry) {
    const fb = $(`part-${i}-fb`);
    fb.textContent = (r.correct ? '✓ ' : '✗ ') + r.message + (canRetry ? ' Try once more.' : '');
    if (!r.correct && reveal) {
      const ans = document.createElement('span');
      ans.className = 'answer';
      ans.textContent = ` Answer: ${r.answer}`;
      fb.appendChild(ans);
    }
  }

  /** Reveal every answer and the worked solution; open parts are closed without counting. */
  function showSolution() {
    current.q.parts.forEach((p, i) => {
      const st = partState[i];
      if (!st.done) {
        st.done = true;
        st.result = st.result || markPart(p, readAnswer(i, p));
        lockPart(i);
        const li = $('qParts').children[i];
        li.classList.remove('is-correct', 'is-wrong');
        li.classList.add(st.correct ? 'is-correct' : 'is-wrong');
      }
      if (st.result) setFeedback(i, st.result, true, false);
    });
    updateSummary();
    $('solution').open = true;
  }

  function showResult(kind, msg) {
    const r = $('result');
    r.className = `result ${kind}`;
    r.textContent = msg;
    r.hidden = false;
  }

  // ---------- wiring ----------
  $('answerForm').addEventListener('submit', checkAll);
  $('qParts').addEventListener('click', (e) => {
    const btn = e.target.closest('.check-btn');
    if (btn) checkPart(Number(btn.dataset.part));
  });
  // Enter in an answer box checks just that part
  $('qParts').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('input[type="text"]')) {
      e.preventDefault();
      checkPart(Number(e.target.dataset.part));
    }
  });
  $('newBtn').addEventListener('click', newQuestion);
  $('showBtn').addEventListener('click', showSolution);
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
