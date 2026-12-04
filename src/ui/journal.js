import { h, openModal, autosave } from './dom.js';
import { CHECKPOINTS, STOPS } from '../content/stops.js';
import { HOTSPOTS } from '../content/hotspots.js';
import { EXAM } from '../content/questions.js';
import { VOCAB, WORD_PARTS } from '../content/vocab.js';
import { NUTRIENTS, TRACK, TRACKER_QS } from '../content/tracker.js';
import { FIG_SYSTEM } from '../content/figures.js';
import { renderQuestion } from './quiz.js';
import { computeProgress, checkpointStatus, BADGES, examSectionDone, invDone, challengeDone, certificateReady, expeditionScope } from '../core/progress.js';
import { printReport, downloadReport, openCertificate, aoBreakdown } from './report.js';
import { openInvestigation, INV_INFO } from './investigations.js';
import { SYLLABLES, OBS_HELP } from '../content/journalhelp.js';
import { FIELD_TASKS } from '../content/fieldtasks.js';
import { fieldTaskDone } from './fieldtasks.js';

const esc = (t) => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const VOCAB_RE = new RegExp('\\b(' + Object.keys(VOCAB).sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(s|es)?\\b', 'gi');
export function highlightVocab(text) {
  return esc(text).replace(VOCAB_RE, (m, term) => { const k = term.toLowerCase(); return `<mark class="kw" tabindex="0" title="${esc(VOCAB[k] || '')}">${m}</mark>`; });
}
/** split a term into known word parts (e.g. carbohydr + ase) */
export function wordParts(term) {
  const t = term.toLowerCase(), out = [];
  WORD_PARTS.forEach(([m, meaning]) => { const core = m.replace(/-/g, ''); if (core.length > 1 && t.includes(core)) out.push(`${m} = ${meaning}`); });
  return out;
}

/** what the pupil recorded in each field task, in words */
const FT_TEXT = {
  ft_chew: r => r.scene && 'I chewed the bread into smaller pieces and saw the surface area increase while the volume stayed the same.',
  ft_peri: r => r.scene && 'I contracted the muscle rings behind the bolus, one after another, to push it to the stomach (peristalsis).',
  ft_ph: r => (r.readings || []).length ? `I recorded protease activity at ${r.readings.length} pH values: ${r.readings.map(p => `pH ${p[0]} → ${p[1]}%`).join(', ')}.` : '',
  ft_bile: r => r.scene && 'I released bile and saw the large lipid drops break into many small droplets (emulsification).',
  ft_enzyme: r => r.scene && 'I located an enzyme molecule at work in the small intestine.',
  ft_villi: r => r.tried && `I changed ${Object.keys(r.tried).length} features of the gut lining and watched the absorption model.`,
  ft_water: r => r.tried && `I compared fast${r.tried.fast ? ' ✓' : ''} and slow${r.tried.slow ? ' ✓' : ''} movement through the large intestine.`,
  ft_route: r => r.scene && 'I put the alimentary canal in order.'
};

export const OBS_PROMPTS = {
  c1: 'What happened to the bread in the mouth? Which type(s) of digestion did you see?',
  c2: 'Describe how the bolus moved down the oesophagus. Why does it not depend on gravity?',
  c3: 'Describe the stomach wall and contents. What do the acid, protease and mucus each do?',
  c4: 'What did bile do to the lipid drops? Where do bile and pancreatic juice come from?',
  c5: 'Which enzymes did you see working? What are the products of each?',
  c6: 'Describe the villi. Explain three ways they are adapted for absorption.',
  c7: 'What happened to water in the large intestine? What is left to form faeces?',
  c8: 'What is egestion? Why is it different from excretion?'
};
export const PREDICTIONS = [
  { id: 'p1', q: 'Where do you predict each nutrient (starch, protein, lipid) will START to be digested? Explain.' },
  { id: 'p2', q: 'Predict what would happen to absorption if the villi were damaged and flattened.' },
  { id: 'p3', q: 'Predict how the rate of an enzyme reaction will change as temperature rises from 20 °C to 60 °C.' }
];
export const SUMMARY_PROMPT = 'Summarise the journey of the meal from mouth to anus. Name each organ, the enzymes and other secretions involved, where each nutrient is digested and absorbed, and what is egested.';

const LABELS = { A: ['Oesophagus', ['h_oes_wall', 'h_peristalsis', 'h_les']], B: ['Stomach', ['h_rugae', 'h_churning', 'h_hcl', 'h_stomach_store']], C: ['Liver', ['h_bile']],
  D: ['Pancreas', ['h_pancreas']], E: ['Small intestine', ['h_villi', 'h_absorb', 'h_carbohydrase']], F: ['Large intestine', ['h_water', 'h_colon_contents']] };
export function digestiveDiagram(found) {
  return FIG_SYSTEM.replace('viewBox="0 0 320 360"', 'viewBox="-100 0 520 380"').replace('class="fig"', 'class="diagram"')
    .replace(/aria-label="[^"]*"/, 'aria-label="Diagram of the digestive system. Labels appear when you discover each organ."')
    .replace(/<text x="(\d+)" y="(\d+)">([A-F])<\/text>/g, (m, x, y, k) => {
      const [name, ids] = LABELS[k], ok = ids.some(id => found[id]); const left = Number(x) < 100;
      return `<text x="${left ? Number(x) + 14 : x}" y="${y}" font-size="13" text-anchor="${left ? 'end' : 'start'}" fill="${ok ? '#eef3f7' : '#7e8fa0'}">${ok ? name : '?'}</text>`;
    }).replace('</svg>', '<text x="-94" y="374" fill="#8ea2b5" font-size="10" font-weight="400">Schematic, not to scale. The liver and pancreas are accessory organs – food does not pass through them.</text></svg>');
}

function textBox(store, bucket, id, rows = 4, placeholder = '') {
  const ta = h('textarea', { rows, placeholder, 'aria-label': placeholder || 'Your response' });
  ta.value = store.data[bucket][id] || '';
  autosave(ta, (v) => store.setText(bucket, id, v));
  return ta;
}

export const JOURNAL_TABS = [
  ['observations', 'Observations'], ['diagrams', 'Diagrams'], ['vocab', 'Vocabulary'], ['tracker', 'Nutrient tracker'], ['tasks', 'Field tasks'],
  ['predictions', 'Predictions'], ['investigations', 'Investigations'], ['exam', 'Exam practice'], ['summary', 'Summary & export']
];

export function openJournal(app, startTab = 'observations') {
  const store = app.store;
  const tabBar = h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Journal sections' });
  const panel = h('div', { role: 'tabpanel', tabindex: '0' });
  const show = (key) => {
    [...tabBar.children].forEach(b => { const on = b.dataset.k === key; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    panel.innerHTML = ''; panel.append(RENDER[key]());
    panel.setAttribute('aria-label', JOURNAL_TABS.find(t => t[0] === key)[1]);
  };
  JOURNAL_TABS.forEach(([k, t]) => tabBar.append(h('button', { role: 'tab', 'data-k': k, onclick: () => show(k) }, t)));
  tabBar.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const bs = [...tabBar.children], i = bs.indexOf(document.activeElement); if (i < 0) return;
    const j = (i + (e.key === 'ArrowRight' ? 1 : bs.length - 1)) % bs.length; bs[j].focus(); show(bs[j].dataset.k);
  });
  const savedNote = () => h('p', { class: 'small muted' }, 'Autosaves in this browser as you type.');

  const RENDER = {
    observations() {
      const wrap = h('div', {}, h('p', { class: 'small muted' }, 'Each checkpoint has ', h('span', { class: 'src-tag collected' }, 'Collected information'), ' (the hotspots you discovered and their key terms – reopen a hotspot to reread it) and ',
        h('span', { class: 'src-tag own' }, 'My own observations'), '. Highlighted words are key vocabulary – hover or focus for the definition.'), savedNote());
      const grid = h('div', { class: 'grid2' }); wrap.append(grid);
      CHECKPOINTS.forEach(cp => {
        const st = checkpointStatus(store.data, cp.id);
        const found = HOTSPOTS.filter(x => cp.stops.includes(x.stop) && store.data.hotspots[x.id]);
        const help = OBS_HELP[cp.id];
        const ta = textBox(store, 'observations', cp.id, 3, 'My observations…');
        const ftLines = FIELD_TASKS.filter(t => t.stops.some(x => cp.stops.includes(x))).map(t => FT_TEXT[t.id]?.((store.data.fieldTasks || {})[t.id] || {})).filter(Boolean);
        grid.append(h('div', { class: 'card obs-card' },
          h('h3', {}, `${cp.n}. ${cp.title} `, h('span', { class: `status-pill ${st.complete ? 'ok' : 'todo'}` }, st.complete ? 'complete' : st.visited ? 'in progress' : 'not visited')),
          h('details', { class: 'more collected-box', open: found.length > 0 && found.length <= 3 },
            h('summary', {}, h('span', { class: 'src-tag collected' }, 'Collected information'), ` ${found.length}/${st.total} discoveries`),
            found.length ? h('ul', { class: 'disc-list small' }, found.map(x => h('li', {}, h('strong', {}, x.title), x.ext ? h('span', { class: 'tag ext' }, 'enrichment') : null, ' – key terms: ', h('span', { html: highlightVocab((x.vocab || []).join(', ')) })))) : h('p', { class: 'small muted' }, 'No discoveries recorded yet.')),
          h('div', { class: 'own-box' },
            h('p', { class: 'small', style: { margin: '6px 0 4px' } }, h('span', { class: 'src-tag own' }, 'My own observations')),
            ftLines.length ? h('ul', { class: 'small ft-lines' }, ftLines.map(t => h('li', {}, '🔬 ', t))) : null,
            h('label', { class: 'small' }, OBS_PROMPTS[cp.id]),
            help ? h('div', { class: 'starters', role: 'group', 'aria-label': 'Sentence starters' }, h('span', { class: 'small muted' }, 'Sentence starters: '),
              help.starters.map(t => h('button', { class: 'chip-btn', type: 'button', onclick: () => { ta.value = (ta.value ? ta.value.replace(/\s*$/, ' ') : '') + t + ' '; ta.focus(); store.setText('observations', cp.id, ta.value); } }, t))) : null,
            ta,
            help ? h('details', { class: 'more' }, h('summary', {}, 'Help me explain (key ideas)'), h('ul', { class: 'small' }, help.ideas.map(t => h('li', { html: highlightVocab(t) })))) : null)));
      });
      return wrap;
    },
    diagrams() {
      return h('div', { class: 'grid2' },
        h('div', { class: 'card' }, h('h3', {}, 'The digestive system'), h('div', { html: digestiveDiagram(store.data.hotspots) }),
          h('p', { class: 'small' }, 'Labels unlock as you discover hotspots. Press V in the 3D view for the interactive anatomy model.')),
        h('div', { class: 'card' }, h('h3', {}, 'Levels of organisation'),
          h('ol', { class: 'small' },
            h('li', {}, h('strong', {}, 'Cells'), ' – e.g. epithelial cells lining the villi; gland cells that make enzymes.'),
            h('li', {}, h('strong', {}, 'Tissues'), ' – e.g. muscular tissue (churns, peristalsis), glandular tissue (makes enzymes and juices), epithelial tissue (covers the lining).'),
            h('li', {}, h('strong', {}, 'Organs'), ' – e.g. the stomach contains all three tissues.'),
            h('li', {}, h('strong', {}, 'Organ system'), ' – the digestive system: organs working together to digest and absorb food.')),
          h('p', { class: 'small muted' }, 'AQA 4.2.1: cells → tissues → organs → organ systems → organism.')));
    },
    vocab() {
      const unlocked = new Set(HOTSPOTS.filter(x => store.data.hotspots[x.id]).flatMap(x => x.vocab));
      const keys = Object.keys(VOCAB).sort();
      const syl = !!app.settings.get('syllables'), wp = !!app.settings.get('wordParts');
      const sw = (key, label) => h('label', { class: 'small row', style: { gap: '6px' } }, h('input', { type: 'checkbox', class: 'switch', checked: !!app.settings.get(key), onchange: (e) => { app.settings.set(key, e.target.checked); show('vocab'); } }), label);
      const item = (k, ok) => {
        const parts = wp ? wordParts(k) : [];
        return h('div', { class: `vocab-item ${ok ? '' : 'locked'}` }, h('strong', {}, k), syl && SYLLABLES[k] ? h('span', { class: 'syl' }, ` (${SYLLABLES[k]})`) : null, h('br'),
          h('span', { class: 'small' }, ok ? VOCAB[k] : 'Not yet discovered'), parts.length ? h('div', { class: 'small wp' }, 'Word parts: ', parts.join(' · ')) : null);
      };
      return h('div', {}, h('p', { class: 'muted' }, `${keys.filter(k => unlocked.has(k)).length} of ${keys.length} terms collected. Discover hotspots to unlock more.`),
        sw('syllables', 'Show syllable breakdowns (helps with saying and spelling)'), sw('wordParts', 'Show word parts (prefixes, roots, suffixes)'),
        h('div', { class: 'vocab-grid' }, keys.map(k => item(k, unlocked.has(k)))),
        h('h3', {}, 'Word parts'), h('div', { class: 'vocab-grid' }, WORD_PARTS.map(([m, meaning]) => h('div', { class: 'vocab-item' }, h('strong', {}, m), ' = ', meaning))));
    },
    tracker() {
      const visitedStops = STOPS.filter((s, i) => store.data.visited[i] && TRACK[s.id]);
      const tbl = h('table', { class: 'data small' }, h('thead', {}, h('tr', {}, h('th', {}, 'Stop'), ...NUTRIENTS.map(n => h('th', {}, `${n.shape} ${n.name}`)))),
        h('tbody', {}, visitedStops.map(s => { const t = TRACK[s.id]; return h('tr', {}, h('td', {}, s.name), ...NUTRIENTS.map(n => {
          const v = t[n.id]; return h('td', {}, n.id === 'fibre' ? v : n.id === 'water' ? `${v[1]}% absorbed` : `${v[0]}% large · ${v[1]}% digested · ${v[2]}% absorbed`); })); })));
      return h('div', {}, h('p', { class: 'virtual-note' }, 'ILLUSTRATIVE values – they show the pattern, not real measurements. Real amounts vary with the meal and the person.'),
        visitedStops.length ? tbl : h('p', { class: 'muted' }, 'Visit stops to fill in the tracker table.'),
        h('h3', {}, 'Tracker questions'), ...TRACKER_QS.map(q => renderQuestion(q, store, {})));
    },
    tasks() {
      const sc = expeditionScope(store.data);
      const t = (done, text, extra) => h('li', { class: done ? 'done' : '' }, h('span', { class: 'tick' }, done ? '✓' : ''), text, extra ? h('span', { class: 'small muted' }, ` ${extra}`) : null);
      const list = h('ul', { class: 'checklist' });
      FIELD_TASKS.forEach(ft => {
        const r = (store.data.fieldTasks || {})[ft.id] || {}, inc = sc.fieldTasks.includes(ft);
        list.append(t(fieldTaskDone(store.data, ft), `${ft.title} (${STOPS.find(s => s.id === ft.stops[0]).name})`, inc ? '' : '– optional in this expedition'));
        const line = FT_TEXT[ft.id]?.(r); if (line) list.append(h('li', { class: 'small ft-line' }, '🔬 ', line));
      });
      const other = h('ul', { class: 'checklist' });
      STOPS.forEach((s, i) => other.append(t(!!store.data.visited[i], `Visit stop ${i + 1}: ${s.name}`)));
      CHECKPOINTS.forEach(cp => { const st = checkpointStatus(store.data, cp.id); other.append(t(st.found === st.total, `Discover hotspots at checkpoint ${cp.n} (${st.found}/${st.total})`)); other.append(t(challengeDone(store.data, cp.id), `Checkpoint ${cp.n} challenge`)); });
      return h('div', {}, h('p', { class: 'muted' }, 'Field tasks are done in the 3D scene, from the checkpoint panel. Completed tasks are ticked automatically.'), list,
        h('details', { class: 'more' }, h('summary', {}, 'Full expedition checklist'), other));
    },
    predictions() {
      const wrap = h('div', {}, h('p', { class: 'muted' }, 'Write your predictions before investigating. Come back afterwards and reflect: were you right?'), savedNote());
      PREDICTIONS.forEach(p => wrap.append(h('div', { class: 'card', style: { marginBottom: '10px' } },
        h('h3', {}, p.q), textBox(store, 'predictions', p.id, 3, 'My prediction…'),
        h('label', { class: 'small muted' }, 'After the expedition – was your prediction supported? Explain.'), textBox(store, 'predictions', p.id + '_r', 2, 'My reflection…'))));
      return wrap;
    },
    investigations() {
      const ex = expeditionScope(store.data).ex;
      return h('div', {}, h('p', { class: 'small muted' }, 'All investigation results are virtual and illustrative.'),
        ...['A', 'B', 'C', 'D'].map(x => { const inv = store.inv(x);
          const data = x === 'B' && inv.results ? Object.entries(inv.results).map(([p, ts]) => `pH ${p}: ${ts.join(', ')} s`).join(' · ')
            : x === 'A' && inv.readings ? inv.readings.slice().sort((a, b) => a[0] - b[0]).map(p => `${p[0]} °C → ${p[1]}`).join(' · ')
            : x === 'C' && inv.seen ? Object.keys(inv.seen).length + ' of 4 conditions recorded'
            : x === 'D' && inv.obs ? Object.keys(inv.obs).length + ' observations recorded' : '';
          return h('div', { class: 'card', style: { marginBottom: '10px' } },
            h('h3', {}, INV_INFO[x].title, invDone(store.data, x) ? ' ✓' : ''), ex.investigations.includes(x) ? null : h('p', { class: 'small muted' }, 'Optional in this expedition.'),
            h('p', { class: 'small' }, h('strong', {}, 'Prediction: '), inv.prediction || h('span', { class: 'muted' }, 'not written yet')),
            data ? h('p', { class: 'small' }, h('strong', {}, 'Results: '), data) : null,
            h('button', { class: 'btn small', onclick: () => openInvestigation(app, x) }, invDone(store.data, x) ? 'Revisit' : 'Open'));
        }));
    },
    exam() {
      const sc = expeditionScope(store.data);
      const wrap = h('div', {});
      const scoreLine = h('p', { class: 'muted', role: 'status' });
      const upd = () => {
        const qs = EXAM.flatMap(s => s.questions);
        const got = qs.reduce((a, q) => a + (store.data.answers[q.id]?.done ? (store.data.answers[q.id].score || 0) : 0), 0);
        const max = qs.reduce((a, q) => a + (q.marks || 1), 0);
        scoreLine.textContent = `Answered ${qs.filter(q => store.data.answers[q.id]?.done).length} of ${qs.length} · Score so far ${got} / ${max}. Objective questions score your first attempt; written answers are self-assessed.`;
      };
      upd();
      wrap.append(h('p', {}, 'Original AQA-style questions. AO1 = knowledge and understanding, AO2 = application, AO3 = analysis, interpretation and evaluation. Hover a command word for what it asks you to do.'), scoreLine);
      EXAM.forEach(sec => {
        const inc = sc.exam.includes(sec);
        const det = h('details', { class: 'exam-sec', open: inc }, h('summary', {}, h('strong', {}, sec.title), examSectionDone(store.data, sec) ? ' ✓' : '', inc ? '' : h('span', { class: 'small muted' }, ' – optional in this expedition')));
        sec.questions.forEach(q => det.append(renderQuestion(q, store, { onDone: upd })));
        wrap.append(det);
      });
      return wrap;
    },
    summary() {
      const d = store.data, pr = computeProgress(d), cert = certificateReady(d);
      const badges = BADGES.filter(b => d.badges[b.id]), ao = aoBreakdown(d);
      return h('div', {},
        h('div', { class: 'grid2' },
          h('div', { class: 'card' }, h('h3', {}, `Expedition progress: ${pr.pct}%`), h('p', { class: 'small muted' }, `${cert.mode.name} expedition (${cert.mode.time}). Change the length in Settings.`),
            h('ul', { class: 'small' },
              h('li', {}, `Stops visited: ${STOPS.filter((_, i) => d.visited[i]).length} / ${STOPS.length}`),
              h('li', {}, `Hotspots discovered: ${HOTSPOTS.filter(x => d.hotspots[x.id]).length} / ${HOTSPOTS.length}`),
              h('li', {}, `Checkpoint challenges: ${CHECKPOINTS.filter(c => challengeDone(d, c.id)).length} / ${CHECKPOINTS.length}`),
              h('li', {}, `Investigations: ${['A', 'B', 'C', 'D'].filter(x => invDone(d, x)).length} / 4`),
              h('li', {}, `Exam sections: ${EXAM.filter(s => examSectionDone(d, s)).length} / ${EXAM.length}`),
              h('li', {}, `Badges: ${badges.length ? badges.map(b => b.name).join(', ') : 'none yet'}`))),
          h('div', { class: 'card' }, h('h3', {}, 'Marks by assessment objective'),
            h('table', { class: 'data small' }, h('thead', {}, h('tr', {}, h('th', {}, 'AO'), h('th', {}, 'Automatic'), h('th', {}, 'Self-assessed'), h('th', {}, 'Total'))),
              h('tbody', {}, ['AO1', 'AO2', 'AO3'].map(k => { const r = ao[k]; return h('tr', {}, h('td', {}, k), h('td', {}, `${r.auto} / ${r.autoMax}`), h('td', {}, `${r.self} / ${r.selfMax}`), h('td', {}, `${r.auto + r.self} / ${r.autoMax + r.selfMax}`)); }))),
            h('p', { class: 'small muted' }, 'Answered questions only. Automatic = marked by the app; self-assessed = your own mark against the mark scheme.'))),
        h('div', { class: 'card', style: { marginTop: '12px' } }, h('h3', {}, 'Final expedition summary'), h('p', {}, SUMMARY_PROMPT),
          textBox(store, 'observations', 'summary', 7, 'Start in the mouth…'),
          h('details', { class: 'more' }, h('summary', {}, 'Check your summary against a model sequence'),
            h('p', { class: 'small' }, 'Mouth (teeth: mechanical digestion; salivary amylase: starch → maltose) → pharynx (epiglottis covers the trachea) → oesophagus (peristalsis) → stomach (churning; hydrochloric acid; protease begins protein digestion; mucus protects) → pyloric sphincter → duodenum (bile from the liver, stored in the gallbladder, neutralises acid and emulsifies lipids; pancreatic amylase, protease and lipase) → jejunum and ileum (enzymes, including carbohydrases made by the lining, complete digestion to glucose, amino acids, fatty acids and glycerol; absorption through villi into the blood; most water absorbed) → large intestine (more water and mineral ions absorbed; bacteria; faeces form) → rectum (stores faeces) → anus (egestion). The liver, gallbladder and pancreas are accessory organs: food does not pass through them.'))),
        h('div', { class: 'card', style: { marginTop: '12px' } }, h('h3', {}, 'Export your journal'),
          h('p', { class: 'small' }, 'Create a report of your observations, predictions, investigations, answers, AO marks and badges. Print it, save it as PDF, or download it.'),
          h('div', { class: 'row' },
            h('button', { class: 'btn primary', onclick: () => printReport(app) }, 'Print / save as PDF'),
            h('button', { class: 'btn', onclick: () => downloadReport(app) }, 'Download report (HTML)'),
            h('button', { class: 'btn', disabled: !cert.ready, onclick: () => openCertificate(app) }, cert.ready ? 'View certificate' : `Certificate: ${cert.missing.length} task${cert.missing.length === 1 ? '' : 's'} left`))));
    }
  };
  openModal({ title: 'Field journal', content: h('div', {}, tabBar, panel), wide: true });
  show(RENDER[startTab] ? startTab : 'observations');
}
