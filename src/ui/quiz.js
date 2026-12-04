import { h, autosave } from './dom.js';

// Renders any question type and records the pupil's response in the store.
// Written answers are SELF-ASSESSED against indicative marking points – the
// app deliberately does not pretend to mark free text with keyword matching.

function seededShuffle(arr, seedStr) {
  let s = 0; for (const c of seedStr) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { s = (s * 1103515245 + 12345) >>> 0; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  if (a.every((x, i) => x === arr[i]) && a.length > 1) [a[0], a[1]] = [a[1], a[0]];
  return a;
}

const AO_TITLE = { AO1: 'AO1: knowledge and understanding', AO2: 'AO2: applying knowledge', AO3: 'AO3: analysing, interpreting and evaluating' };
const aoTag = (q) => h('span', { class: 'tag ao', title: AO_TITLE[q.ao || 'AO1'] }, q.ao || 'AO1');
const cmdTag = (q) => q.cmd ? h('span', { class: 'tag cmd', title: COMMAND_WORDS[q.cmd] || '' }, `Command word: ${q.cmd}`) : null;
export const COMMAND_WORDS = {
  Describe: 'Recall facts, events or a process in an accurate way. You do not need to give reasons.',
  Explain: 'Make something clear, or give reasons why something happens. Use “because” and “so”.',
  Compare: 'Describe similarities AND/OR differences. Write about both things in each sentence.',
  Evaluate: 'Use the information to consider evidence for and against, and reach a judgement.',
  Suggest: 'Apply what you know to a new situation. There may be more than one acceptable answer.',
  Calculate: 'Work out a numerical answer. Show your working and give units.',
  Plan: 'Write a method: what you would do, measure and control, in a logical order.',
  Name: 'Only a short answer is needed – no explanation.',
  Identify: 'Name or pick out something from the information given.'
};
const marksTag = (q) => q.marks ? h('span', { class: 'tag marks' }, `${q.marks} mark${q.marks > 1 ? 's' : ''}`) : null;

export function renderQuestion(q, store, { onDone, compact = false } = {}) {
  const wrap = h('div', { class: `question q-${q.type}` });
  wrap.append(h('div', { class: 'q-head' }, aoTag(q), marksTag(q), cmdTag(q), q.type === 'short' || q.type === 'extended' ? h('span', { class: 'tag self', title: 'You mark this yourself using the mark scheme' }, 'Self-assessed') : null));
  wrap.append(h('p', { class: 'q-prompt' }, q.prompt));
  if (q.figure) wrap.append(h('div', { class: 'q-figure', html: q.figure }));
  const fb = h('div', { class: 'feedback', role: 'status', 'aria-live': 'polite' });
  const rec = () => store.answer(q.id) || {};
  const finish = (patch) => { store.setAnswer(q.id, { ...patch, done: true, max: q.marks || 1, ao: q.ao || 'AO1', self: q.type === 'short' || q.type === 'extended' }); onDone && onDone(q); };
  const R = { mcq, order, match, short, extended }[q.type];
  R && R();
  wrap.append(fb);
  return wrap;

  function mcq() {
    const list = h('div', { class: 'options', role: 'group', 'aria-label': 'Answer options' });
    const prev = rec();
    q.options.forEach((opt, i) => {
      const b = h('button', { class: 'option', type: 'button' }, h('span', { class: 'opt-letter' }, 'ABCD'[i] || '•'), h('span', {}, opt.t));
      b.addEventListener('click', () => {
        const r = rec();
        const attempts = (r.attempts || 0) + 1;
        if (opt.ok) {
          b.classList.add('correct');
          list.querySelectorAll('button').forEach(x => x.disabled = true);
          fb.className = 'feedback good'; fb.textContent = '✔ ' + opt.fb;
          finish({ attempts, correct: true, correctFirst: attempts === 1 && !r.done, score: attempts === 1 ? (q.marks || 1) : 0, choice: i });
        } else {
          b.classList.add('wrong'); b.disabled = true;
          fb.className = 'feedback bad'; fb.textContent = '✘ Not quite. ' + opt.fb + ' Try again.';
          store.setAnswer(q.id, { attempts });
        }
      });
      list.append(b);
    });
    wrap.append(list);
    if (prev.done) {
      const i = q.options.findIndex(x => x.ok);
      list.children[i].classList.add('correct');
      list.querySelectorAll('button').forEach(x => x.disabled = true);
      fb.className = 'feedback good'; fb.textContent = `✔ ${q.options[i].fb} ${prev.correctFirst ? '(Correct first time.)' : `(Answered after ${prev.attempts} attempts.)`}`;
    }
  }

  function order() {
    const prev = rec();
    let items = prev.order || seededShuffle(q.items, q.id);
    const ol = h('ol', { class: 'order-list' });
    const draw = (marks) => {
      ol.innerHTML = '';
      items.forEach((it, i) => {
        const li = h('li', { class: marks ? (marks[i] ? 'ok' : 'no') : '' },
          h('span', { class: 'ord-n' }, i + 1),
          h('span', { class: 'ord-t' }, it),
          h('span', { class: 'ord-btns' },
            h('button', { class: 'mini', type: 'button', 'aria-label': `Move ${it} up`, disabled: i === 0 || !!rec().done, onclick: () => { [items[i - 1], items[i]] = [items[i], items[i - 1]]; draw(); ol.querySelectorAll('button')[Math.max(0, (i - 1) * 2)]?.focus(); } }, '▲'),
            h('button', { class: 'mini', type: 'button', 'aria-label': `Move ${it} down`, disabled: i === items.length - 1 || !!rec().done, onclick: () => { [items[i + 1], items[i]] = [items[i], items[i + 1]]; draw(); } }, '▼')));
        ol.append(li);
      });
    };
    draw(prev.done ? items.map((x, i) => x === q.items[i]) : null);
    const check = h('button', { class: 'btn primary', type: 'button', disabled: prev.done }, 'Check order');
    const reveal = h('button', { class: 'btn', type: 'button', hidden: true }, 'Show correct order');
    check.addEventListener('click', () => {
      const marks = items.map((x, i) => x === q.items[i]);
      const n = marks.filter(Boolean).length;
      const attempts = (rec().attempts || 0) + 1;
      // marks come from the FIRST attempt only: full marks, or 1 fewer if it had one pair of items swapped
      const firstN = attempts === 1 ? n : (rec().firstN ?? 0);
      if (attempts === 1) store.setAnswer(q.id, { firstN: n });
      draw(marks);
      if (n === items.length) {
        fb.className = 'feedback good'; fb.textContent = '✔ ' + (q.fb || 'Perfect sequence.');
        check.disabled = true; reveal.hidden = true;
        finish({ attempts, correct: true, correctFirst: attempts === 1, score: attempts === 1 ? q.marks : (firstN >= items.length - 2 ? Math.max(0, q.marks - 1) : 0), order: items.slice() });
      } else {
        const firstWrong = marks.indexOf(false);
        fb.className = 'feedback bad';
        fb.textContent = `${n} of ${items.length} are in the right place. Hint: what comes after "${items[firstWrong - 1] || 'the start'}"? ${q.hint || ''}`;
        store.setAnswer(q.id, { attempts, order: items.slice() });
        if (attempts >= 3) reveal.hidden = false;
      }
    });
    reveal.addEventListener('click', () => {
      items = q.items.slice(); draw(items.map(() => true));
      fb.className = 'feedback'; fb.textContent = 'Correct order shown. Read it through, then try to recall it without looking.';
      check.disabled = true; reveal.hidden = true;
      finish({ attempts: rec().attempts, correct: false, score: 0, order: items.slice() });
    });
    wrap.append(ol, h('div', { class: 'row' }, check, reveal));
  }

  function match() {
    const prev = rec();
    const sels = [];
    const tbl = h('div', { class: 'match' });
    const opts = seededShuffle(q.choices, q.id + 'c');
    q.pairs.forEach((p, i) => {
      const sel = h('select', { 'aria-label': `Answer for ${p.left}` }, h('option', { value: '' }, 'Choose…'), ...opts.map(c => h('option', { value: c }, c)));
      if (prev.picks && prev.picks[i]) sel.value = prev.picks[i];
      sel.disabled = !!prev.done;
      sels.push(sel);
      tbl.append(h('div', { class: 'match-row' }, h('span', { class: 'match-left' }, p.left), sel, h('span', { class: 'match-mark', 'aria-hidden': 'true' })));
    });
    const check = h('button', { class: 'btn primary', type: 'button', disabled: !!prev.done }, 'Check answers');
    const reveal = h('button', { class: 'btn', type: 'button', hidden: true }, 'Show answers');
    const mark = () => {
      let n = 0;
      sels.forEach((s, i) => { const ok = s.value === q.pairs[i].answer; if (ok) n++; const m = tbl.children[i].querySelector('.match-mark'); m.textContent = ok ? '✔' : '✘'; tbl.children[i].className = 'match-row ' + (ok ? 'ok' : 'no'); });
      return n;
    };
    if (prev.done) mark();
    check.addEventListener('click', () => {
      if (sels.some(s => !s.value)) { fb.className = 'feedback'; fb.textContent = 'Choose an answer for every row first.'; return; }
      const n = mark(), attempts = (rec().attempts || 0) + 1;
      const picks = sels.map(s => s.value);
      // marks come from the FIRST attempt only (1 mark per correct row, scaled to the question's marks)
      const score = attempts === 1 ? Math.round(n / q.pairs.length * (q.marks || q.pairs.length)) : (rec().firstScore ?? 0);
      if (attempts === 1) store.setAnswer(q.id, { firstScore: score });
      if (n === q.pairs.length) {
        fb.className = 'feedback good'; fb.textContent = '✔ All correct. ' + (q.fb || '');
        sels.forEach(s => s.disabled = true); check.disabled = true; reveal.hidden = true;
        finish({ attempts, correct: true, correctFirst: attempts === 1, score, picks });
      } else {
        fb.className = 'feedback bad'; fb.textContent = `${n} of ${q.pairs.length} correct. Change the rows marked ✘ and check again.`;
        store.setAnswer(q.id, { attempts, picks });
        if (attempts >= 2) reveal.hidden = false;
      }
    });
    reveal.addEventListener('click', () => {
      sels.forEach((s, i) => { s.value = q.pairs[i].answer; s.disabled = true; }); mark();
      fb.className = 'feedback'; fb.textContent = 'Answers shown. Cover them up and test yourself again later.';
      check.disabled = true; reveal.hidden = true;
      finish({ attempts: rec().attempts, correct: false, score: rec().firstScore ?? 0, picks: sels.map(s => s.value) });
    });
    wrap.append(tbl, h('div', { class: 'row' }, check, reveal));
  }

  function writing(extended) {
    const prev = rec();
    const ta = h('textarea', { rows: extended ? 9 : (compact ? 3 : 4), 'aria-label': 'Your answer', placeholder: q.placeholder || (extended ? 'Plan your answer first, then write in full sentences.' : 'Write your answer here…') });
    ta.value = prev.text || '';
    const wc = h('span', { class: 'wordcount' });
    const upd = () => { wc.textContent = `${ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0} words`; };
    upd();
    autosave(ta, (v) => store.setAnswer(q.id, { text: v }), 400, upd);
    const showBtn = h('button', { class: 'btn primary', type: 'button' }, extended ? 'Show indicative content & levels' : 'Show marking points');
    const scheme = h('div', { class: 'scheme', hidden: true });
    wrap.append(ta, h('div', { class: 'row' }, showBtn, wc), scheme);
    const build = () => {
      scheme.innerHTML = '';
      scheme.hidden = false; showBtn.hidden = true;
      const r = rec();
      scheme.append(h('p', { class: 'scheme-note' }, extended
        ? 'Indicative content – you do not need every point. Tick the points your answer includes, then choose the level that best matches the quality of your answer.'
        : `Tick each point your answer includes. Award yourself 1 mark per point, up to ${q.marks}. Be honest – this is how examiners think.`));
      const ticks = r.ticks || [];
      const boxes = q.points.map((p, i) => {
        const cb = h('input', { type: 'checkbox', id: `${q.id}-p${i}` }); cb.checked = !!ticks[i];
        return h('label', { class: 'point', for: `${q.id}-p${i}` }, cb, h('span', {}, p));
      });
      scheme.append(h('div', { class: 'points' }, boxes));
      if (extended || q.cmd === 'Explain' || q.cmd === 'Evaluate' || q.cmd === 'Plan') scheme.append(linkCheck(ta.value, q));
      let levelSel = null, markSel = null;
      if (extended) {
        scheme.append(h('h4', {}, 'Level descriptors'));
        const lv = h('div', { class: 'levels' });
        q.levels.forEach(L => {
          const rb = h('input', { type: 'radio', name: q.id + '-lvl', value: L.level }); if (r.level === L.level) rb.checked = true;
          lv.append(h('label', { class: 'level' }, rb, h('span', {}, h('strong', {}, `Level ${L.level} (${L.marks} marks): `), L.desc)));
        });
        scheme.append(lv);
        markSel = h('select', { 'aria-label': `Your mark out of ${q.marks}` }, ...Array.from({ length: q.marks + 1 }, (_, n) => h('option', { value: n }, `${n} / ${q.marks}`)));
        if (r.score != null) markSel.value = r.score;
        scheme.append(h('div', { class: 'row' }, h('label', {}, `My mark: `, markSel)));
        levelSel = lv;
        if (q.tip) scheme.append(h('div', { class: 'tip' }, q.tip));
      }
      const save = h('button', { class: 'btn primary', type: 'button' }, 'Save self-assessment');
      const out = h('span', { class: 'saved' });
      save.addEventListener('click', () => {
        const tk = boxes.map(b => b.querySelector('input').checked);
        let score;
        if (extended) {
          const chosen = levelSel.querySelector('input:checked');
          if (!chosen) { out.textContent = 'Choose a level first.'; return; }
          score = Number(markSel.value);
          finish({ text: ta.value, ticks: tk, level: Number(chosen.value), score });
        } else {
          score = Math.min(q.marks, tk.filter(Boolean).length);
          finish({ text: ta.value, ticks: tk, score });
        }
        out.textContent = `Saved: ${score} / ${q.marks}`;
      });
      scheme.append(h('div', { class: 'row' }, save, out));
      if (r.done) out.textContent = `Saved: ${r.score} / ${q.marks}`;
    };
    showBtn.addEventListener('click', () => {
      if (!ta.value.trim()) { fb.className = 'feedback'; fb.textContent = 'Have a go at writing your answer first – then compare it with the marking points.'; ta.focus(); return; }
      fb.textContent = ''; store.setAnswer(q.id, { text: ta.value }); build();
    });
    if (prev.done) build();
  }
  function short() { writing(false); }
  function extended() { writing(true); }
}


// ---- linked-explanation check (extended / explain answers) ----
// Counts causal links in the pupil's own answer and shows how to turn a statement into a linked explanation.
const LINKS = /\b(because|so that|so|therefore|which means|this means|meaning|as a result|this increases|this decreases|which increases|which decreases|leading to|allows|this allows|in order to|due to)\b/gi;
export function countLinks(text) { return (String(text).match(LINKS) || []).length; }
function linkCheck(text, q) {
  const sentences = String(text).split(/(?<=[.!?])\s+/).map(x => x.trim()).filter(Boolean);
  const linked = sentences.filter(x => countLinks(x) > 0).length;
  const box = h('div', { class: 'link-check' },
    h('h4', {}, 'Linking check'),
    h('p', { class: 'small' }, sentences.length
      ? `${linked} of your ${sentences.length} sentence${sentences.length === 1 ? '' : 's'} use a linking word (because, so, therefore, which means…). `
      : 'No sentences found yet. ',
      linked < Math.max(2, Math.ceil(sentences.length / 2))
        ? 'Higher-level answers link each point to its consequence. Try rewriting a statement as: feature → so / because → effect on digestion or absorption.'
        : 'Good – your answer links ideas. Check each link is scientifically correct and leads to the question’s point.'));
  if (q.chains && q.chains.length) box.append(h('ul', { class: 'small chains' }, q.chains.map(([weak, strong]) =>
    h('li', {}, h('span', { class: 'weak' }, 'Statement: ', weak), h('br'), h('span', { class: 'strong' }, 'Linked: ', strong)))));
  box.append(h('p', { class: 'small muted' }, 'This check only counts linking words – it cannot judge whether the science is correct. Use the marking points for that.'));
  return box;
}
