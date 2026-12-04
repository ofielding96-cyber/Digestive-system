import { ScaleHud, LEVELS, openSpecimens } from './ui/scale.js';
import { FieldTasks } from './ui/fieldtasks.js';
import { EXPEDITIONS, expeditionOf } from './content/expeditions.js';
import { openAnatomy } from './ui/anatomy.js';
import { h, openModal, modalOpen, toast } from './ui/dom.js';
import { STOPS, CHECKPOINTS, checkpointOf } from './content/stops.js';
import { HOTSPOTS } from './content/hotspots.js';
import { CHALLENGES } from './content/questions.js';
import { VOCAB } from './content/vocab.js';
import { Navigator } from './nav/navigator.js';
import { Minimap } from './ui/minimap.js';
import { HotspotLayer } from './ui/hotspots.js';
import { renderQuestion } from './ui/quiz.js';
import { openJournal } from './ui/journal.js';
import { openInvestigation, openInvestigationMenu } from './ui/investigations.js';
import { openEnzymeAnimation } from './ui/enzymeAnim.js';
import { Tracker } from './ui/tracker.js';
import { openCertificate } from './ui/report.js';
import { gut } from './core/gut.js';
import { computeProgress, evaluateBadges, checkpointStatus, BADGES, challengeDone, certificateReady } from './core/progress.js';
import { storageOK } from './core/state.js';
import { t, setLang } from './i18n/strings.js';

const CANAL = 'Alimentary canal';
const REGION_INFO = {
  mouth: { name: 'Mouth (oral cavity)', role: `${CANAL} · ingestion, mechanical & chemical digestion` },
  pharynx: { name: 'Pharynx (throat)', role: `${CANAL} · swallowing` },
  oesophagus: { name: 'Oesophagus', role: `${CANAL} · transport by peristalsis` },
  stomach: { name: 'Stomach', role: `${CANAL} · churning, protein digestion begins` },
  duodenum: { name: 'Duodenum (small intestine)', role: `${CANAL} · bile and pancreatic juice enter` },
  jejunum: { name: 'Small intestine (jejunum)', role: `${CANAL} · digestion completed, absorption` },
  ileum: { name: 'Small intestine (ileum)', role: `${CANAL} · absorption` },
  villus: { name: 'Inside a villus', role: 'Lining of the small intestine · absorption into blood' },
  colon: { name: 'Large intestine (colon)', role: `${CANAL} · water absorption, faeces form` },
  rectum: { name: 'Rectum', role: `${CANAL} · faeces stored` },
  anus: { name: 'Anal canal', role: `${CANAL} · egestion` }
};
// molecule legend shown where illustrative molecules are visible (shape + colour + text: never colour only)
const LEGEND = {
  mouth: ['starch', 'sugar'], stomach: ['protein', 'acid'], duodenum: ['lipid', 'bile'], jejunum: ['starch', 'sugar', 'protein', 'amino', 'lipid', 'fatty'],
  ileum: ['sugar', 'amino', 'fatty'], villus: ['sugar', 'amino', 'fatty'], colon: ['water', 'bacteria']
};
const LEG_ITEMS = {
  starch: ['⬡⬡⬡', 'Starch (chain)'], sugar: ['⬡', 'Glucose / sugars'], protein: ['◆◆◆', 'Protein (chain)'], amino: ['◆', 'Amino acids'],
  lipid: ['●', 'Lipid drop'], fatty: ['▲', 'Fatty acids + glycerol'], acid: ['✚', 'H⁺ (acid)'], bile: ['≈', 'Bile'], water: ['○', 'Water'], bacteria: ['⬭', 'Bacteria']
};

export class App {
  constructor({ renderer, scene, camera, world, settings, store, audio }) {
    Object.assign(this, { renderer, scene, camera, world, settings, store, audio });
    this.cardDef = null; this.fpsSamples = []; this.lowFpsWarned = false; this.lastMainStop = 'stomach';
  }

  init() {
    const s = this.settings, store = this.store;
    setLang(s.get('lang') || 'en-GB');
    this.applyDisplaySettings();
    gut.amp = s.get('reducedMotion') ? 0.4 : 1;
    this.world.showMolecules = s.get('showMolecules');
    this.nav = new Navigator({
      camera: this.camera, world: this.world, canvas: this.renderer.domElement, settings: s, stops: STOPS,
      hooks: {
        inputBlocked: () => modalOpen(),
        onLockChange: (locked) => this.onLockChange(locked),
        toast: (m, k) => toast(m, k),
        onTeleport: () => {},
        onArrive: (i) => this.onArrive(i),
        onFlight: (on, st) => this.onFlight(on, st),
        onZone: (i) => this.onZone(i),
        isUnlocked: (i) => !!store.data.unlocked[i]
      }
    });
    this.minimap = new Minimap(document.getElementById('minimap-body'), this.world, {
      onTravel: (i) => this.travelTo(i), isUnlocked: (i) => !!store.data.unlocked[i], isVisited: (i) => !!store.data.visited[i]
    });
    this.hotspots = new HotspotLayer({ world: this.world, camera: this.camera, scene: this.scene, layerEl: document.getElementById('hotspot-layer'), store, glowTex: this.world.glowTex, onOpen: (d) => this.openCard(d) });
    this.tracker = new Tracker(this, document.getElementById('tracker'));
    this.bindTopbar();
    this.bindKeys();
    store.on('change', () => this.onStoreChange());
    s.on('change', (k, v) => this.onSetting(k, v));
    this.fieldTasks = new FieldTasks(this);
    this.scaleHud = new ScaleHud(this);
    const start = Math.min(STOPS.length - 1, store.data.lastStop || 0);
    this.nav.teleportToStop(start);
    this.currentStop = start;
    this.renderNavbar();
    this.applyExpedition(false);
    this.renderPanel();
    this.updateProgress();
    if (!storageOK) toast('Your browser is blocking local storage, so progress will not be saved after you close this page. Use “Export report” in the journal to keep your work.', 'warn', 9000);
    if (!store.data.introSeen) this.openIntro();
  }

  currentStopDef() { return STOPS[this.currentStop ?? this.nav.stopIndex]; }
  expedition() { return expeditionOf(this.store.data); }

  // ---------- events ----------
  onArrive(i) {
    const store = this.store;
    store.visit(i); store.data.lastStop = i; store.save();
    if (i + 1 < STOPS.length) store.unlock(i + 1);
    this.currentStop = i;
    if (STOPS[i].tube === 'main') this.lastMainStop = STOPS[i].id;
    this.renderNavbar(); this.renderPanel();
    this.minimap.refresh();
  }
  onZone(i) {
    if (this.nav.mode !== 'free') return;
    const first = !this.store.data.visited[i];
    this.store.visit(i); this.currentStop = i; this.nav.stopIndex = i;
    if (i + 1 < STOPS.length && STOPS[i + 1].tube === 'main') this.store.unlock(i + 1);
    if (STOPS[i].tube === 'main') this.lastMainStop = STOPS[i].id;
    this.store.data.lastStop = i; this.store.save();
    if (first) toast(`Checkpoint reached: ${STOPS[i].name}. Look for the glowing hotspots.`, 'info');
    this.renderPanel(); this.renderNavbar(); this.minimap.refresh();
  }
  onFlight(on, st) { this.flying = on; this.flightTarget = st; this.renderNavbar(); }
  onLockChange(locked) {
    document.getElementById('crosshair').hidden = !locked;
    this.hotspots.setLocked(locked);
    if (!locked) document.getElementById('interact-prompt').hidden = true;
    this.renderNavbar();
  }
  onStoreChange() {
    this.updateProgress();
    const fresh = evaluateBadges(this.store);
    fresh.forEach(b => toast(h('span', {}, h('strong', {}, `Badge earned: ${b.name}`), h('br'), b.desc), 'badge', 6500));
    clearTimeout(this._rp); this._rp = setTimeout(() => { if (!this.panelBusy()) this.renderPanel(); this.minimap.refresh(); }, 60);
  }
  /** don't rebuild the panel while the pupil is typing or interacting inside it */
  panelBusy() { const p = document.getElementById('panel-left'), a = document.activeElement; return p && a && p.contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName); }
  onSetting(k, v) {
    if (k === 'reducedMotion') { gut.amp = v ? 0.4 : 1; this.applyDisplaySettings(); }
    if (k === 'showMolecules') { this.world.showMolecules = v; this.lastRegion = null; }
    if (k === 'showTracker') { this.tracker.stop = null; this.tracker.render(this.currentStopDef().id); }
    if (k === 'largeText' || k === 'dyslexia') this.applyDisplaySettings();
    if (k === 'volume') this.audio.setVolume(v);
    if (k === 'lang') setLang(v);
    if (k === 'mouseLock' || k === 'flowAssist' || k === 'moveSpeed') this.renderNavbar();
  }
  applyDisplaySettings() {
    const r = document.documentElement, s = this.settings;
    r.classList.toggle('large-text', !!s.get('largeText'));
    r.classList.toggle('dyslexia', !!s.get('dyslexia'));
    r.classList.toggle('reduce-motion', !!s.get('reducedMotion'));
  }

  travelTo(i) {
    if (!this.store.data.unlocked[i]) { toast('That stop is still locked – follow the food along the gut to reach it first.', 'warn'); return; }
    const tubeChange = STOPS[i].tube !== this.currentStopDef().tube;
    if (!tubeChange && this.nav.mode === 'guided' && i === this.nav.stopIndex + 1 && !this.nav.flight) this.nav.goToStop(i, 'auto');
    else this.nav.goToStop(i, 'fade');
  }
  /** travel by stop id (used by the scale steps); force unlocks it */
  travelToId(id, force = false) {
    const i = STOPS.findIndex(s => s.id === id); if (i < 0) return;
    if (force) this.store.unlock(i);
    this.closeCard(); this.nav.goToStop(i, 'fade');
  }

  // ---------- top bar ----------
  bindTopbar() {
    const $ = (id) => document.getElementById(id);
    $('btn-panel').addEventListener('click', () => {
      const p = $('panel-left'); const c = p.classList.toggle('collapsed');
      $('btn-panel').setAttribute('aria-expanded', String(!c));
    });
    $('btn-mm').addEventListener('click', () => {
      const p = $('minimap-panel'); const c = p.classList.toggle('collapsed');
      $('btn-mm').setAttribute('aria-expanded', String(!c)); $('btn-mm').textContent = c ? '+' : '–';
      document.body.classList.toggle('mm-collapsed', c);
    });
    if (window.innerHeight < 900) $('btn-mm').click(); // keep the nutrient tracker readable on smaller screens
    $('btn-journal').addEventListener('click', () => this.openJournal());
    $('btn-invest').addEventListener('click', () => { this.nav.exitLock(); openInvestigationMenu(this); });
    $('btn-exam').addEventListener('click', () => this.openJournal('exam'));
    $('btn-badges').addEventListener('click', () => this.openBadges());
    $('btn-anat').addEventListener('click', () => openAnatomy(this));
    $('btn-settings').addEventListener('click', () => this.openSettings());
    $('btn-help').addEventListener('click', () => this.openHelp());
    $('btn-full').addEventListener('click', () => this.toggleFullscreen());
    $('btn-audio').addEventListener('click', () => this.toggleAudio());
    this.setAudioIcon(false);
  }
  toggleAudio() {
    const on = !this.audio.enabled;
    const ok = this.audio.setEnabled(on);
    if (!ok && on) { toast('Sound is not supported in this browser.', 'warn'); return; }
    this.settings.set('audio', on); this.setAudioIcon(on);
    toast(on ? 'Sound on: gentle gut sounds. Use “Listen” on information cards for narration.' : 'Sound off.', 'info', 3000);
  }
  setAudioIcon(on) {
    const b = document.getElementById('btn-audio'); b.setAttribute('aria-pressed', String(on));
    document.getElementById('audio-icon').innerHTML = on
      ? '<svg class="ico" viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8a5 5 0 0 1 0 8M18.5 5.5a8.5 8.5 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2"/></svg>'
      : '<svg class="ico" viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2"/></svg>';
  }
  toggleFullscreen() {
    const el = document.documentElement;
    try {
      if (!document.fullscreenElement) (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
      else (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } catch (e) { toast('Full screen is not available in this browser or frame.', 'warn'); }
  }

  bindKeys() {
    window.addEventListener('keydown', (e) => {
      const a = document.activeElement;
      if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT')) return;
      if (modalOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'KeyE' || (e.code === 'Enter' && this.nav.locked)) { if (this.hotspots.target) { e.preventDefault(); this.nav.exitLock(); this.hotspots.openTarget(); } }
      else if (e.code === 'KeyH') this.openHelp();
      else if (e.code === 'KeyJ' && !e.repeat) { this.nav.exitLock(); this.openJournal(); }
      else if (e.code === 'KeyV' && !e.repeat) { this.nav.exitLock(); openAnatomy(this); }
      else if (e.code === 'KeyB' && !e.repeat) this.scaleHud.togglePause();
      else if (e.code === 'KeyM') document.getElementById('btn-mm').click();
      else if (e.code === 'KeyG' && !e.repeat) this.setMode(this.nav.mode === 'guided' ? 'free' : 'guided');
      else if (this.nav.mode === 'guided' && e.code === 'KeyN') this.next();
      else if (this.nav.mode === 'guided' && e.code === 'KeyP') this.prev();
      else if (e.code === 'Escape' && !this.nav.locked && this.cardDef) this.closeCard();
    });
  }

  // ---------- navbar ----------
  setMode(m) {
    if (m === 'free' && this.nav.mode !== 'free') toast(this.settings.get('mouseLock')
      ? 'Free exploration: click the view to lock the mouse, then use W A S D or the arrow keys to move. Press Esc to release the mouse.'
      : 'Free exploration: drag with the mouse to look, and use W A S D or the arrow keys to move.', 'info', 6000);
    this.nav.setMode(m); this.renderNavbar();
  }
  next() {
    if (this.nav.flight) { this.nav.skipFlight(); return; }
    const i = this.nav.stopIndex, j = this.nextInMode(i);
    if (j !== null) { for (let k = i + 1; k <= j; k++) this.store.unlock(k); this.travelTo(j); }
    else { toast('End of the alimentary canal. Undigested food (mostly fibre), bacteria and some water have been egested as faeces. Open the journal to write your summary.', 'info', 8000); }
  }
  prev() { if (this.nav.flight) return; const j = this.prevInMode(this.nav.stopIndex); if (j !== null) this.nav.goToStop(j, 'fade'); }

  modeStops() { const ex = this.expedition(); return STOPS.map((s, i) => i).filter(i => !ex.stops || ex.stops.includes(STOPS[i].id)); }
  nextInMode(i) { const n = this.modeStops().find(k => k > i); return n === undefined ? null : n; }
  prevInMode(i) { const m = this.modeStops().filter(k => k < i); return m.length ? m[m.length - 1] : null; }
  inMode(i) { return this.modeStops().includes(i); }
  setExpedition(id) {
    if (!EXPEDITIONS[id] || this.store.data.expedition === id) return;
    this.store.data.expedition = id; this.store.save();
    this.applyExpedition(true);
  }
  applyExpedition(announce) {
    const ex = this.expedition();
    this.hotspots.stopFilter = null;
    this.hotspots.idFilter = ex.hotspots ? new Set(HOTSPOTS.filter(x => ex.hotspots.includes(x.id) || (ex.stops && !ex.stops.includes(x.stop))).map(x => x.id)) : null;
    this.store.unlock(this.modeStops()[0]);
    this.fieldTasks.include = new Set(ex.fieldTasks);
    if (announce) {
      toast(`${ex.name} expedition (${ex.time}): ${ex.desc}`, 'info', 6500);
      this.store.change('expedition');
      this.renderNavbar(); this.renderPanel();
    }
  }

  renderNavbar() {
    const bar = document.getElementById('navbar'); bar.innerHTML = '';
    const mode = this.nav.mode;
    bar.append(h('div', { class: 'seg', role: 'group', 'aria-label': 'Exploration mode' },
      h('button', { 'aria-pressed': String(mode === 'guided'), onclick: () => this.setMode('guided'), title: 'Guided field trip (G)' }, t('nav.guided')),
      h('button', { 'aria-pressed': String(mode === 'free'), onclick: () => this.setMode('free'), title: 'Free exploration (G)' }, t('nav.free'))));
    if (mode === 'guided') {
      const i = this.nav.stopIndex, st = STOPS[i];
      const ms = this.modeStops(), nj = this.nextInMode(i), nextSt = nj !== null ? STOPS[nj] : null, pos = ms.indexOf(i);
      bar.append(
        h('button', { class: 'btn', onclick: () => this.prev(), disabled: this.prevInMode(i) === null || this.flying, title: 'Previous stop (P)' }, t('nav.prev')),
        h('div', { class: 'nav-stop' }, this.flying
          ? [h('strong', {}, `Travelling to ${this.flightTarget?.name || ''}…`), h('span', {}, 'Following the food along the gut')]
          : [h('strong', {}, pos >= 0 ? `Stop ${pos + 1} of ${ms.length}: ${st.name}` : `${st.name} (optional extra stop)`), h('span', {}, `${this.expedition().name} expedition · drag or use arrow keys to look around`)]),
        h('button', { class: 'btn primary', onclick: () => this.next(), title: this.flying ? 'Skip the journey' : 'Next stop (N)' }, this.flying ? t('nav.skip') : (nextSt ? `Next: ${nextSt.name} ▶` : 'Finish ▶')));
    } else {
      const ctr = h('div', { class: 'free-ctrls' });
      if (this.settings.get('mouseLock')) ctr.append(h('button', { class: 'btn primary', onclick: () => this.nav.requestLock() }, this.nav.locked ? 'Mouse locked (Esc to release)' : 'Lock mouse to look'));
      const speed = h('input', { type: 'range', min: 1, max: 10, step: 0.5, value: this.settings.get('moveSpeed'), 'aria-label': 'Movement speed' });
      speed.addEventListener('input', () => this.settings.set('moveSpeed', Number(speed.value)));
      const fa = h('input', { type: 'checkbox', class: 'switch' }); fa.checked = !!this.settings.get('flowAssist');
      fa.addEventListener('change', () => this.settings.set('flowAssist', fa.checked));
      ctr.append(
        h('label', {}, 'Speed', speed),
        h('label', { title: 'Drift along with the food, as if carried by peristalsis' }, fa, 'Ride with the food'),
        h('button', { class: 'btn', onclick: () => this.nav.resetPosition(), title: 'Return to the nearest checkpoint' }, 'Reset position'),
        h('span', { class: 'keyhint' }, h('kbd', {}, 'W'), h('kbd', {}, 'A'), h('kbd', {}, 'S'), h('kbd', {}, 'D'), ' / arrows move · ', h('kbd', {}, 'R'), h('kbd', {}, 'F'), ' up/down · ', h('kbd', {}, 'E'), ' examine'));
      bar.append(ctr);
    }
  }

  // ---------- checkpoint panel ----------
  renderPanel() {
    const p = document.getElementById('panel-left'); if (!p) return;
    const i = this.currentStop ?? this.nav.stopIndex;
    const st = STOPS[i], cp = checkpointOf(st.id);
    const d = this.store.data, stat = checkpointStatus(d, cp.id), exp = this.expedition();
    p.innerHTML = '';
    p.append(
      h('div', { class: 'panel-head' }, h('span', { class: 'cp-kicker' }, `Checkpoint ${cp.n} of ${CHECKPOINTS.length} · ${cp.organ}`)),
      h('h2', { class: 'cp-title' }, cp.title),
      h('p', { class: 'cp-brief' }, cp.brief),
      h('p', { class: 'cp-focus' }, h('strong', {}, 'Focus: '), cp.focus));
    const ch = CHALLENGES[cp.id] || [];
    const chDone = challengeDone(d, cp.id);
    p.append(h('ul', { class: 'checklist' },
      h('li', { class: stat.visited ? 'done' : '' }, h('span', { class: 'tick' }, stat.visited ? '✓' : ''), `Reach ${cp.stops.length > 1 ? 'each location' : 'this location'}`),
      h('li', { class: stat.found === stat.total ? 'done' : '' }, h('span', { class: 'tick' }, stat.found === stat.total ? '✓' : ''), `Discover hotspots (${stat.found}/${stat.total})`),
      h('li', { class: chDone ? 'done' : '' }, h('span', { class: 'tick' }, chDone ? '✓' : ''), `Checkpoint challenge (${ch.filter(q => d.answers[q.id]?.done).length}/${ch.length})${exp.challenges ? '' : ' – optional in Express'}`)));
    const btns = h('div', { class: 'btn-col' },
      h('button', { class: 'btn primary', onclick: () => this.openChallenge(cp.id) }, chDone ? t('panel.review') : t('panel.challenge')),
      h('button', { class: 'btn', onclick: () => this.openJournal('observations') }, t('panel.observe')));
    if (cp.investigation) btns.append(h('button', { class: 'btn', onclick: () => { this.nav.exitLock(); openInvestigation(this, cp.investigation); } },
      `Investigation ${cp.investigation}${exp.investigations.includes(cp.investigation) ? '' : ' (optional)'}`));
    if (cp.id === 'c5') btns.append(h('button', { class: 'btn', onclick: () => openEnzymeAnimation(this) }, 'Enzyme animation'));
    if (st.id === 'villus' || cp.id === 'c5') btns.append(h('button', { class: 'btn', onclick: () => openSpecimens(this, st.id === 'villus' ? 'villus' : 'starch') }, 'Specimen inspector'));
    p.append(btns);
    const ft = h('div', { class: 'ft-wrap' }); this.fieldTasks?.mount(ft, st.id); if (ft.childNodes.length) p.append(ft);
    const det = h('details', { class: 'more', open: true }, h('summary', {}, 'All stops'));
    const list = h('ul', { class: 'cp-list' });
    STOPS.forEach((s2, j) => {
      const c2 = checkpointOf(s2.id), st2 = checkpointStatus(d, c2.id);
      const unlocked = !!d.unlocked[j], visited = !!d.visited[j];
      list.append(h('li', {}, h('button', {
        class: `${j === i ? 'current' : ''} ${st2.complete ? 'complete' : visited ? 'visited' : ''} ${this.inMode(j) ? '' : 'extra'}`, disabled: !unlocked,
        onclick: () => this.travelTo(j), 'aria-label': `Stop ${j + 1}: ${s2.name}${unlocked ? '' : ' (locked)'}${st2.complete ? ' – checkpoint complete' : ''}`, 'aria-current': j === i ? 'location' : null
      }, h('span', { class: 'cp-n' }, st2.complete ? '✓' : j + 1), s2.name, h('span', { class: 'cp-meta' }, !this.inMode(j) ? 'extra' : unlocked ? (visited ? `CP${c2.n}` : 'unlocked') : '🔒'))));
    });
    det.append(list); p.append(det);
    this.tracker.render(st.id);
  }

  updateProgress() {
    const pr = computeProgress(this.store.data);
    document.getElementById('progress-fill').style.width = pr.pct + '%';
    document.getElementById('progress-pct').textContent = pr.pct + '%';
    document.querySelector('.progress').setAttribute('aria-valuenow', pr.pct);
  }

  // ---------- hotspot card ----------
  openCard(def) {
    this.nav.exitLock();
    const card = document.getElementById('card');
    if (this.store.discover(def.id)) toast(`New discovery: ${def.title}`, 'info', 2500);
    this.cardDef = def;
    card.innerHTML = '';
    const cp = checkpointOf(def.stop);
    const speakText = `${def.title}. ${def.narr || def.text} ${def.sf} ${def.misconception ? 'Common misconception: ' + def.misconception : ''}`;
    const listen = h('button', { class: 'btn small', onclick: () => {
      if (!this.audio.speechOK) { toast('Narration is not supported in this browser.', 'warn'); return; }
      if (listen.dataset.on === '1') { this.audio.stopSpeech(); listen.dataset.on = '0'; listen.textContent = t('card.listen'); return; }
      listen.dataset.on = '1'; listen.textContent = t('card.stop');
      this.audio.speak(speakText, () => { listen.dataset.on = '0'; listen.textContent = t('card.listen'); });
    } }, t('card.listen'));
    const top = h('div', { class: 'card-top' },
      h('div', {}, h('span', { class: 'tag' }, `Checkpoint ${cp.n}`), def.ext ? h('span', { class: 'tag ext', title: 'Enrichment: some names or detail on this card go beyond the GCSE specification. The structure → function point is still examinable.' }, t('card.ext')) : h('span', { class: 'tag gcse', title: 'Examinable content for AQA GCSE Biology 8461' }, t('card.gcse'))),
      h('button', { class: 'icon-btn', 'aria-label': 'Close information card', onclick: () => this.closeCard() }, '✕'));
    const q = def.q ? { id: def.id + '_q', ao: def.q.ao || (def.q.type === 'short' ? 'AO2' : 'AO1'), ...def.q,
      marks: def.q.type === 'short' ? (Number((def.q.prompt.match(/\((\d) marks?\)/) || [])[1]) || Math.min(3, def.q.points.length)) : 1 } : null;
    const act = def.action;
    card.append(...[top, h('h2', { tabindex: '-1', id: 'card-title' }, def.title),
      h('div', { class: 'row' }, listen),
      h('div', { class: 'card-sec' }, h('h4', {}, t('card.what')), h('p', {}, def.text)),
      h('div', { class: 'card-sec sf' }, h('h4', {}, t('card.sf')), h('p', {}, def.sf)),
      h('div', { class: 'card-sec' }, h('h4', {}, t('card.vocab')), h('div', { class: 'vocab' }, def.vocab.map(v => h('span', { tabindex: '0', title: VOCAB[v] || '' }, v)))),
      def.misconception ? h('div', { class: 'card-sec misc' }, h('h4', {}, t('card.misc')), h('p', {}, def.misconception)) : null,
      act ? h('div', { class: 'row' }, h('button', { class: 'btn primary', onclick: () => {
        if (act.anatomy) openAnatomy(this, act.anatomy);
        if (act.enzyme) openEnzymeAnimation(this);
        if (act.investigation) openInvestigation(this, act.investigation);
      } }, act.label)) : null,
      q ? h('div', { class: 'card-sec' }, h('h4', {}, t('card.check')), renderQuestion(q, this.store, { compact: true })) : null].filter(Boolean));
    card.hidden = false;
    card.querySelector('#card-title').focus();
    if (this.settings.get('autoNarrate') && this.audio.speechOK) listen.click();
  }
  closeCard() { const c = document.getElementById('card'); if (c.hidden) return; c.hidden = true; this.cardDef = null; this.audio.stopSpeech(); this.renderer.domElement.focus(); }

  // ---------- modals ----------
  openChallenge(cpId) {
    this.nav.exitLock();
    const cp = CHECKPOINTS.find(c => c.id === cpId);
    const wrap = h('div', {}, h('p', { class: 'muted' }, 'Answer each question. You get feedback straight away and can try again – understanding matters more than speed.'));
    (CHALLENGES[cpId] || []).forEach(q => wrap.append(renderQuestion(q, this.store, {})));
    openModal({ title: `Checkpoint ${cp.n} challenge: ${cp.title}`, content: wrap });
  }
  openJournal(tab) { this.nav.exitLock(); openJournal(this, tab); }

  openBadges() {
    const d = this.store.data;
    const grid = h('div', { class: 'badge-grid' }, BADGES.map(b => h('div', { class: `badge ${d.badges[b.id] ? 'earned' : ''}` },
      h('div', { class: 'b-icon', 'aria-hidden': 'true' }, b.icon),
      h('div', {}, h('h4', {}, b.name, d.badges[b.id] ? ' ✓ earned' : ''), h('p', { class: 'small muted', style: { margin: 0 } }, b.desc)))));
    const cert = certificateReady(d);
    openModal({ title: 'Badges & certificate', content: h('div', {}, h('p', { class: 'muted' }, 'Badges reward exploring carefully and understanding the science – not speed.'), grid,
      h('h3', {}, 'Expedition completion certificate'),
      cert.ready ? h('p', {}, 'You have completed the expedition!') : h('div', {}, h('p', {}, 'Still to do before your certificate:'), h('ul', { class: 'small' }, cert.missing.slice(0, 12).map(m => h('li', {}, m)), cert.missing.length > 12 ? h('li', {}, `…and ${cert.missing.length - 12} more`) : null)),
      h('button', { class: 'btn primary', disabled: !cert.ready, onclick: () => openCertificate(this) }, 'View certificate')) });
  }

  openHelp() {
    this.nav.exitLock();
    const row = (k, tx) => h('tr', {}, h('td', {}, k), h('td', {}, tx));
    openModal({ title: 'Help & controls', content: h('div', {},
      h('h3', {}, 'Your mission'),
      h('p', {}, 'You have been miniaturised and travel with a meal of bread, egg and olive oil through the alimentary canal, from mouth to anus. Find out how each organ is adapted, how enzymes digest the food, and how the products are absorbed.'),
      h('h3', {}, 'Controls'),
      h('table', { class: 'compare' }, h('tbody', {},
        row('Guided trip', 'Next / Previous buttons, or N and P keys. Drag the view or use the arrow keys (or I J K L) to look around at each stop.'),
        row('Free exploration', 'W A S D or arrow keys to move; R / Space up; F / C down; hold Shift to go faster. Sphincters only let you pass in the direction food travels.'),
        row('Looking around', 'Drag with the mouse, or turn on mouse lock in Settings (Esc releases it). The mouse is never locked unless you choose it.'),
        row('Hotspots', 'Select a glowing + marker (Tab also reaches them). With the mouse locked, aim at one and press E.'),
        row('Other keys', 'G switch mode · J journal · M map · H help · V anatomy view · B pause or resume the biology · Esc close a panel.'))),
      h('h3', {}, 'Reading what you see'),
      h('ul', {},
        h('li', {}, 'Molecules (starch chains, sugars, amino acids, fatty acids) are illustrative symbols drawn millions of times larger than real. Each type has its own shape as well as colour.'),
        h('li', {}, 'Nothing is to scale. The scale bar (organ → tissue → cell) tells you what level you are viewing.'),
        h('li', {}, 'The nutrient tracker shows illustrative percentages – the pattern, not real measurements.'),
        h('li', {}, 'Items tagged “Beyond GCSE” give extra names or detail that you do not need to learn for the exam.')),
      h('h3', {}, 'Saving'),
      h('p', {}, 'Progress saves automatically in this browser on this device. Use the journal’s “Summary & export” tab to print or download your report.'),
      h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => this.openIntro() }, 'Show the mission briefing again'))) });
  }

  openSettings() {
    this.nav.exitLock();
    const s = this.settings;
    const toggle = (key, label, hint) => {
      const cb = h('input', { type: 'checkbox', class: 'switch', id: 'set-' + key }); cb.checked = !!s.get(key);
      cb.addEventListener('change', () => s.set(key, cb.checked));
      return h('div', { class: 'set-row' }, h('label', { for: 'set-' + key }, label, hint ? h('small', {}, hint) : null), cb);
    };
    const range = (key, label, min, max, step, fmt = (v) => v) => {
      const out = h('span', { class: 'muted' }, fmt(s.get(key)));
      const r = h('input', { type: 'range', min, max, step, value: s.get(key), id: 'set-' + key });
      r.addEventListener('input', () => { s.set(key, Number(r.value)); out.textContent = fmt(Number(r.value)); });
      return h('div', { class: 'set-row' }, h('label', { for: 'set-' + key }, label, h('small', {}, out)), r);
    };
    const expSel = h('select', { id: 'set-exp' }, ...Object.values(EXPEDITIONS).map(ex => h('option', { value: ex.id }, `${ex.name} (${ex.time})`)));
    expSel.value = this.expedition().id;
    expSel.addEventListener('change', () => this.setExpedition(expSel.value));
    const reloadBtn = h('button', { class: 'btn primary', hidden: true, onclick: () => location.reload() }, 'Reload now');
    const qual = h('select', { id: 'set-quality' }, ...[['auto', 'Automatic'], ['high', 'High'], ['low', 'Low (older laptops)']].map(([v, tx]) => h('option', { value: v }, tx)));
    qual.value = s.get('quality');
    qual.addEventListener('change', () => { s.set('quality', qual.value); toast('Graphics quality changes after the page reloads – your progress is saved.', 'info'); reloadBtn.hidden = false; });
    const name = h('input', { type: 'text', id: 'set-name', value: this.store.data.name || '', maxlength: 60, placeholder: 'Your name (for the certificate)', class: 'text-in' });
    name.addEventListener('input', () => { this.store.data.name = name.value; this.store.save(); });
    openModal({ title: 'Settings', content: h('div', { class: 'settings-grid' },
      h('div', { class: 'set-row' }, h('label', { for: 'set-exp' }, 'Expedition length', h('small', {}, 'Express 15–20 min · Core 35–45 min · Full extended. Your progress is kept when you switch.')), expSel),
      h('div', { class: 'set-row' }, h('label', { for: 'set-quality' }, 'Graphics quality', h('small', {}, `Currently running: ${this.world.qualityName}. Low reduces villi, detail and resolution.`)), h('div', {}, qual, reloadBtn)),
      toggle('reducedMotion', 'Reduced motion', 'Fades instead of flights; gentler peristalsis and churning.'),
      toggle('mouseLock', 'Use mouse lock in free exploration', 'When on, clicking the view locks the mouse (Esc releases it). When off, drag to look.'),
      range('sensitivity', 'Look sensitivity', 0.3, 2.5, 0.1, v => v.toFixed(1) + '×'),
      toggle('invertY', 'Invert vertical look'),
      range('moveSpeed', 'Movement speed (free exploration)', 1, 10, 0.5),
      range('flightSpeed', 'Guided travel speed', 4, 16, 1),
      range('bioSpeed', 'Speed of the biology (peristalsis, molecules)', 0.25, 2, 0.25, v => v + '×'),
      toggle('showMolecules', 'Show illustrative molecules'),
      toggle('showTracker', 'Show the nutrient tracker'),
      range('volume', 'Sound volume', 0, 1, 0.05, v => Math.round(v * 100) + '%'),
      toggle('autoNarrate', 'Read information cards aloud automatically', 'Uses your browser’s built-in voice.'),
      range('speechRate', 'Narration speed', 0.6, 1.4, 0.05, v => v.toFixed(2) + '×'),
      toggle('largeText', 'Larger text'),
      toggle('dyslexia', 'Dyslexia-friendly display', 'Wider letter and line spacing, cream-tinted panels.'),
      toggle('syllables', 'Show syllables in the vocabulary list'),
      toggle('wordParts', 'Show word parts in the vocabulary list'),
      h('div', { class: 'set-row' }, h('label', { for: 'set-name' }, 'Name for certificate & report', h('small', {}, 'Stored only in this browser.')), name),
      h('div', { class: 'set-row' }, h('span', {}, 'Reset all progress', h('small', {}, 'Deletes discoveries, answers and journal entries in this browser.')),
        h('button', { class: 'btn', onclick: () => { if (confirm('Delete all expedition progress on this device? This cannot be undone.')) { this.store.reset(); location.reload(); } } }, 'Reset…'))) });
  }

  openIntro() {
    this.nav.exitLock();
    const name = h('input', { type: 'text', value: this.store.data.name || '', maxlength: 60, 'aria-label': 'Your name (optional)', placeholder: 'Your name (optional, for your certificate)', class: 'text-in' });
    let m;
    const exSel = h('div', { class: 'exp-choice', role: 'radiogroup', 'aria-label': 'Expedition length' },
      Object.values(EXPEDITIONS).map(ex => h('label', { class: 'exp-opt' },
        h('input', { type: 'radio', name: 'exp', value: ex.id, checked: this.expedition().id === ex.id }),
        h('span', {}, h('strong', {}, `${ex.name} `), h('span', { class: 'muted small' }, ex.time), h('br'), h('span', { class: 'small' }, ex.desc)))));
    const go = (mode) => {
      this.store.data.name = name.value; this.store.data.introSeen = true;
      this.store.data.expedition = exSel.querySelector('input:checked')?.value || 'core'; this.store.save(); this.applyExpedition(false);
      m.close(); this.setMode(mode);
      if (!this.inMode(this.nav.stopIndex)) this.nav.goToStop(this.modeStops()[0], 'fade');
      this.renderPanel(); this.renderNavbar(); this.updateProgress();
      if (mode === 'guided') toast('Press “Next” to follow the meal. Select glowing + markers to investigate.', 'info', 6000);
    };
    const meal = h('div', { class: 'meal' },
      h('div', { class: 'meal-item' }, h('span', { class: 'shape', 'aria-hidden': 'true' }, '⬡'), h('strong', {}, 'Bread'), h('span', { class: 'small' }, 'mostly starch (carbohydrate)')),
      h('div', { class: 'meal-item' }, h('span', { class: 'shape', 'aria-hidden': 'true' }, '◆'), h('strong', {}, 'Egg'), h('span', { class: 'small' }, 'mostly protein')),
      h('div', { class: 'meal-item' }, h('span', { class: 'shape', 'aria-hidden': 'true' }, '▲'), h('strong', {}, 'Olive oil'), h('span', { class: 'small' }, 'mostly lipid')));
    m = openModal({ title: 'Digestive Expedition: Journey Through the Human Gut', content: h('div', {},
      h('div', { class: 'intro-hero' },
        h('p', { style: { margin: 0, fontSize: '1.1rem' } }, h('strong', {}, 'Mission briefing. '), 'You have been miniaturised and will travel with a meal through the alimentary canal – from the mouth to the anus.'),
        h('p', {}, 'Your task: follow the meal, find out how each organ is adapted to its function, watch enzymes digest large molecules into small soluble ones, and see how they are absorbed into the blood.')),
      meal,
      h('ul', {},
        h('li', {}, '13 environments in 8 checkpoints, including a journey inside a single villus at cell scale.'),
        h('li', {}, 'The liver, gallbladder and pancreas are accessory organs: you will see where their secretions enter, but food never passes through them (press V for the anatomy view).'),
        h('li', {}, 'Discover glowing hotspots, complete field tasks in the 3D scene, run virtual investigations including the pH and amylase required practical, and record everything in your field journal.'),
        h('li', {}, 'Earn badges for understanding – take your time.')),
      name,
      h('h3', { style: { margin: '14px 0 6px' } }, 'Choose your expedition'), exSel,
      h('div', { class: 'intro-modes' },
        h('button', { class: 'mode-card', onclick: () => go('guided') }, h('strong', {}, 'Guided field trip →'), 'Travel automatically between stops. Look around and investigate at each one. Recommended first.'),
        h('button', { class: 'mode-card', onclick: () => go('free') }, h('strong', {}, 'Free exploration →'), 'Move yourself with the keyboard and mouse. Sphincters only open in the direction food travels!')),
      h('p', { class: 'small muted' }, 'Comfort: if motion makes you feel unwell, turn on “Reduced motion” in Settings. Nothing in this model is to scale.')),
      onClose: () => { this.store.data.introSeen = true; this.store.save(); } });
  }

  // ---------- frame ----------
  /** keep the centred legend and navbar from covering the side panels on smaller screens (checked ~3× a second) */
  fitLayout(time) {
    if (time - (this._fitT ?? -1) < 0.3) return; this._fitT = time;
    const $ = (id) => document.getElementById(id), vis = (el) => el && !el.hidden && el.offsetParent !== null;
    const panel = $('panel-left'), nav = $('navbar'), leg = $('legend'), tr = $('tracker');
    const pOn = vis(panel), pr = pOn ? panel.getBoundingClientRect() : null;
    let ph = '';
    if (pOn && vis(nav)) { const nr = nav.getBoundingClientRect(); if (nr.left < pr.right + 8 && nr.right > pr.left - 8) ph = Math.max(140, Math.floor(nr.top - 10 - pr.top)) + 'px'; }
    if (panel.style.getPropertyValue('--panel-max') !== ph) { if (ph) panel.style.setProperty('--panel-max', ph); else panel.style.removeProperty('--panel-max'); }
    if (vis(leg)) {
      const W = window.innerWidth, L = pOn ? pr.right + 10 : 12, R = vis(tr) ? tr.getBoundingClientRect().left - 10 : W - 12;
      const lr = leg.getBoundingClientRect(), natural = !leg.style.left;
      const clash = natural ? (lr.left < L || lr.right > R) : true;
      const want = clash && R - L >= 180 ? { left: Math.round((L + R) / 2) + 'px', maxWidth: Math.round(R - L) + 'px' } : { left: '', maxWidth: '' };
      if (leg.style.left !== want.left || leg.style.maxWidth !== want.maxWidth) { leg.style.left = want.left; leg.style.maxWidth = want.maxWidth;
      }
      // if the gap became wide enough, try the natural centred position again next time
      else if (!natural && R - L > 760) { leg.style.left = ''; leg.style.maxWidth = ''; }
    }
    // toasts sit just below the legend when it is shown (it can wrap onto two lines on smaller screens)
    const toasts = $('toasts'); if (toasts) { const tt = vis(leg) ? Math.max(112, Math.round(leg.getBoundingClientRect().bottom + 8)) + 'px' : '';
      if (toasts.style.top !== tt) toasts.style.top = tt; }
  }

  frame(dt, time) {
    this.nav.update(dt);
    const bs = Number(this.settings.get('bioSpeed')) || 1;
    this._bioT = (this._bioT ?? time) + dt * bs;
    this.world.update(dt * bs, this._bioT, this.camera.position, this.nav.track, this.settings.data);
    const target = this.hotspots.update(time, this.nav.track);
    this.fieldTasks?.update(dt);
    this.scaleHud?.update();
    const prompt = document.getElementById('interact-prompt');
    if (this.nav.locked && target) { prompt.hidden = false; prompt.textContent = `Press E to examine: ${target.def.title}`; }
    else if (!prompt.hidden) prompt.hidden = true;
    this.minimap.update(this.nav.track);
    this.fitLayout(time);
    const reg = this.world.regionName(this.nav.track);
    const lv = this.world.scaleLevel;
    if (reg !== this.lastRegion || lv !== this.lastLevel) {
      this.lastRegion = reg; this.lastLevel = lv;
      const info = REGION_INFO[reg] || REGION_INFO.mouth;
      document.getElementById('loc-name').textContent = info.name;
      document.getElementById('loc-circuit').textContent = info.role;
      const chip = document.getElementById('loc-blood'); chip.textContent = LEVELS[lv]?.name || '';
      const leg = document.getElementById('legend'), items = LEGEND[reg];
      leg.hidden = !(items && this.settings.get('showMolecules'));
      if (items) { leg.innerHTML = ''; leg.append(h('strong', { class: 'small' }, 'Key (illustrative, not to scale)'), ...items.map(k => h('span', { class: `leg leg-${k}` }, h('b', { 'aria-hidden': 'true' }, LEG_ITEMS[k][0]), ' ', LEG_ITEMS[k][1]))); }
    }
    this.audio.update(reg, dt);
    if (dt > 0) {
      this.fpsSamples.push(1 / dt); if (this.fpsSamples.length > 240) this.fpsSamples.shift();
      if (!this.lowFpsWarned && this.world.qualityName === 'high' && this.fpsSamples.length === 240) {
        const avg = this.fpsSamples.reduce((a, b) => a + b, 0) / 240;
        if (avg < 24) {
          this.lowFpsWarned = true;
          toast(h('span', {}, 'Running slowly? ', h('button', { class: 'btn small', onclick: () => { this.settings.set('quality', 'low'); location.reload(); } }, 'Switch to low graphics')), 'warn', 12000);
        }
      }
    }
  }
}
