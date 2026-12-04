// Procedural sound (Web Audio API) + optional narration (speech synthesis).
// Nothing is downloaded; audio starts only after the user switches it on.
export class AudioEngine {
  constructor(settings) {
    this.settings = settings; this.ctx = null; this.enabled = false;
    this.speechOK = typeof window !== 'undefined' && 'speechSynthesis' in window;
  }
  ensure() {
    if (this.ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.master.gain.value = this.settings.get('volume'); this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 2, buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate), ch = buf.getChannelData(0);
      let last = 0; for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; ch[i] = last * 3.5; }
      const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      this.ambFilter = this.ctx.createBiquadFilter(); this.ambFilter.type = 'lowpass'; this.ambFilter.frequency.value = 300;
      this.ambGain = this.ctx.createGain(); this.ambGain.gain.value = 0;
      src.connect(this.ambFilter).connect(this.ambGain).connect(this.master); src.start();
      return true;
    } catch (e) { this.ctx = null; return false; }
  }
  setEnabled(on) {
    this.enabled = on;
    if (on) { if (!this.ensure()) return false; this.ctx.resume(); }
    else if (this.ctx) this.ctx.suspend();
    if (!on) this.stopSpeech();
    return true;
  }
  setVolume(v) { if (this.master) this.master.gain.value = v; }
  /** soft low "gurgle" (illustrative gut sound) */
  gurgle(strength = 1) {
    if (!this.enabled || !this.ctx) return;
    const t = this.ctx.currentTime, osc = this.ctx.createOscillator(), g = this.ctx.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(90 + Math.random() * 60, t); osc.frequency.exponentialRampToValueAtTime(45, t + 0.35);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25 * strength, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    osc.connect(g).connect(this.master); osc.start(t); osc.stop(t + 0.45);
  }
  update(region, dt) {
    if (!this.enabled || !this.ctx) return;
    const wet = ['stomach', 'duodenum', 'jejunum', 'ileum', 'colon'].includes(region);
    this.ambGain.gain.setTargetAtTime(wet ? 0.13 : 0.06, this.ctx.currentTime, 0.2);
    this.ambFilter.frequency.setTargetAtTime(region === 'stomach' ? 220 : 340, this.ctx.currentTime, 0.2);
    this._g = (this._g || 0) + dt;
    if (wet && this._g > 2.5 + Math.random() * 4) { this._g = 0; this.gurgle(region === 'stomach' ? 1 : 0.6); }
  }
  speak(text, onEnd) {
    if (!this.speechOK) return false;
    this.stopSpeech();
    const u = new SpeechSynthesisUtterance(text);
    const voices = speechSynthesis.getVoices();
    const lang = this.settings.get('lang') || 'en-GB';
    const v = voices.find(x => x.lang && x.lang.replace('_', '-').toLowerCase() === lang.toLowerCase()) || voices.find(x => /^en/i.test(x.lang));
    if (v) u.voice = v;
    u.lang = lang; u.rate = Number(this.settings.get('speechRate')) || 0.95;
    u.onend = () => onEnd && onEnd(); u.onerror = () => onEnd && onEnd();
    speechSynthesis.speak(u);
    return true;
  }
  stopSpeech() { if (this.speechOK) speechSynthesis.cancel(); }
}
