// =====================================================================
//  AUDIO — sound effects, voice barks, text blips and music.
//
//  Every sound has a synthesized version. When a recorded file for it is
//  listed in SOUND_FILES / MUSIC_FILES (files live in game/audio/), the
//  file plays instead. HTMLAudio elements are used for files so they also
//  work from file:// in the desktop build.
// =====================================================================

// Original sounds made with tools/sound_studio.py (no third-party audio).
const CAN_OGG = (() => { try { return !!new Audio().canPlayType('audio/ogg; codecs="vorbis"'); } catch (e) { return false; } })();
const ogg = names => CAN_OGG ? Object.fromEntries(names.map(n => [n, n + '.ogg'])) : {};
// key → file name in game/audio/. Without a file the synth recipe plays.
const SOUND_FILES = {
  ...ogg(['clash', 'slash', 'pierce', 'blunt', 'block', 'shield', 'evade', 'counter', 'dice', 'tie',
    'stagger', 'ko', 'light', 'turn', 'reboot', 'victory', 'defeat',
    'select', 'confirm', 'error', 'alert',
    'scream', 'thud', 'rift', 'gacha', 'disconnect', 'door', 'drip', 'punch', 'locker', 'item',
    'gunshot', 'gun_click', 'spark', 'scrape', 'coins', 'rare', 'aleph', 'whoosh',
    'emote_vein', 'emote_sweat', 'emote_gloom', 'emote_sparkle', 'emote_question', 'emote_dots', 'emote_shock',
    'blip_lobelto', 'blip_gonza', 'blip_narr']),
  ...(CAN_OGG ? { hit: 'blunt.ogg', 'blip_¿¿??': 'blip_monster.ogg' } : {}),
};
// key → file name in game/audio/music/
const MUSIC_FILES = ogg(['hub', 'call', 'room', 'branch', 'lcorp', 'market', 'battle_zayin', 'battle_teth', 'boss_distortion']);
// which music key each place uses
const MUSIC_FOR = {
  hub: 'hub', call: 'call', share: 'call', room: 'room', branch: 'branch',
  reception: 'lcorp', hallway: 'lcorp', breakroom: 'lcorp', corridor: 'battle_teth', skel: 'battle_teth',
  corrupted: 'boss_distortion', machine: 'battle_zayin', operator: 'battle_teth',
};

// Short combat barks, shown in a speech bubble. A file named
// `voice_<who>_<kind><n>` (e.g. voice_gonza_attack2) replaces the synthesized grunt.
const VOICE_LINES = {
  lobelto: {
    attack: ['¡Toma!', '¡Ahí va!', '¡Ven aquí, cabrón!'],
    hurt: ['¡Agh!', '¡Mi brazo no!'],
    stagger: ['No puedo más...'],
    evade: ['¡Por los pelos!'],
    block: ['¡Aguanta!'],
    win: ['¡Rial no feik!'],
  },
  gonza: {
    attack: ['¡Fuera!', '¡Te reviento!', '¡Toma tubo!'],
    hurt: ['¡Ay!', '¡Joder!'],
    stagger: ['Me mareo...'],
    evade: ['¡Casi!'],
    block: ['¡Ni de coña!'],
    win: ['¡GG EZ!'],
  },
  corrupted: { attack: ['GRRAAAH', 'S-SANGRE...'], hurt: ['GRK'], stagger: ['...'] },
  machine: { attack: ['*CLANK*', '*FSSHH*'], hurt: ['*CRACK*'], stagger: ['*bzzz...*'] },
  operator: { attack: ['ERR0R', '*bzzt*', 'D-DESCONECTA2'], hurt: ['#!?'], stagger: ['REINICIANDO'] },
};

// Synth voices: pitch and formant settings per character
const VOICE = {
  lobelto: { pitch: 128, type: 'sawtooth' },
  gonza: { pitch: 232, type: 'sawtooth' },
  corrupted: { pitch: 62, type: 'sawtooth', growl: true },
  machine: { pitch: 90, type: 'square', robot: true },
  operator: { pitch: 180, type: 'square', robot: true },
};
const VOWEL = { a: [760, 1300], e: [460, 1900], i: [300, 2300], o: [500, 900], u: [330, 780] };

const BLIP_MOOD = {
  none:    { rate: 1, vol: 1, jitter: 0.06 },
  shout:   { rate: 0.9, vol: 1.25, jitter: 0.12 },
  angry:   { rate: 0.86, vol: 1.2, jitter: 0.1 },
  happy:   { rate: 1.14, vol: 1, jitter: 0.1 },
  shock:   { rate: 1.22, vol: 1.1, jitter: 0.08 },
  sad:     { rate: 0.82, vol: 0.65, jitter: 0.03 },
  blank:   { rate: 0.92, vol: 0.5, jitter: 0.02 },
  nervous: { rate: 1.04, vol: 0.85, jitter: 0.22 },
  confused:{ rate: 1.02, vol: 0.9, jitter: 0.08 },
  smug:    { rate: 0.95, vol: 0.95, jitter: 0.04 },
  ask:     { rate: 1, vol: 1, jitter: 0.05 },
};

// Deltarune-style text blips: one short tone per two letters, a voice per speaker
const BLIP = {
  lobelto: { type: 'square', f: 150, dur: 0.055, vol: 0.05, oct: 0.3 },
  gonza: { type: 'square', f: 247, dur: 0.045, vol: 0.045, oct: 0.2 },
  '¿¿??': { type: 'sawtooth', f: 78, dur: 0.08, vol: 0.06, noise: true },
  narr: { type: 'triangle', f: 392, dur: 0.035, vol: 0.035 },
  // enemies: ready for when they get lines (who: 'operator', ...)
  corrupted: { type: 'sawtooth', f: 70, dur: 0.075, vol: 0.06, noise: true, wobble: 0.15 },
  machine: { type: 'square', f: 82, dur: 0.07, vol: 0.04, metal: true },
  operator: { type: 'square', f: 330, dur: 0.04, vol: 0.035, robot: true },
  wellcheers: { type: 'sine', f: 520, dur: 0.05, vol: 0.05, fizz: true, wobble: 0.25 },
  cableskel: { type: 'triangle', f: 210, dur: 0.03, vol: 0.05, click: true, spark: true },
};

const SFX = {
  ac: null, master: null, muted: false, noiseBuf: null, pool: {},

  init() {
    if (this.ac) return this.wake();
    try {
      this.ac = new (window.AudioContext || window.webkitAudioContext)();
      const comp = this.ac.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 4;
      this.master = this.ac.createGain();
      this.master.connect(comp).connect(this.ac.destination);
      const len = this.ac.sampleRate * 2;
      this.noiseBuf = this.ac.createBuffer(1, len, this.ac.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { this.ac = null; }
    // Sound files are decoded once into Web Audio buffers. Many <audio> elements
    // (there were 3 per sound, 150+) hit the phone's media player limit, after
    // which sounds and music went silent at random.
    for (const k in SOUND_FILES) this.load(k);
    // the context is suspended when the app goes to the background
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.wake(); });
    Music.resume();
  },
  wake() {
    if (this.ac && this.ac.state !== 'running') this.ac.resume().catch(() => {});
    Music.resume();
  },
  load(k) {
    const url = 'audio/' + SOUND_FILES[k];
    const fallback = () => { const a = new Audio(url); a.preload = 'auto'; this.pool[k] = [a]; };
    if (!this.ac) return fallback();
    this.pool[k] = 'loading';
    const x = new XMLHttpRequest();
    x.open('GET', url); x.responseType = 'arraybuffer';
    x.onload = () => {
      if (x.status && x.status !== 200 || !x.response) return fallback();
      this.ac.decodeAudioData(x.response, b => { this.pool[k] = b; }, fallback);
    };
    x.onerror = fallback;
    try { x.send(); } catch (e) { fallback(); }
  },

  vol() { return this.muted ? 0 : CFG.sfxVol / 100; },

  // ---- synth building blocks ----
  osc(type, f0, t, dur, vol, f1, attack = 0.003) {
    const ac = this.ac, o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
    return o;
  },
  noise(t, dur, vol, ftype = 'bandpass', fA = 2000, fB = 2000, q = 1) {
    const ac = this.ac, src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = this.noiseBuf;
    f.type = ftype; f.Q.value = q;
    f.frequency.setValueAtTime(fA, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(30, fB), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.02);
  },
  // metallic hit: inharmonic partials decaying at different speeds
  metal(t, base, dur, vol) {
    [1, 1.51, 2.76, 4.22, 6.5].forEach((r, i) => this.osc(i % 2 ? 'triangle' : 'square', base * r, t, dur / (1 + i * 0.4), vol / (1 + i)));
  },
  // formant voice: a buzzy source through two vowel filters
  formant(t, pitch, type, v0, v1, dur, vol, glide = 1) {
    const ac = this.ac, src = ac.createOscillator(), out = ac.createGain();
    src.type = type;
    src.frequency.setValueAtTime(pitch, t);
    src.frequency.exponentialRampToValueAtTime(pitch * glide, t + dur);
    const vib = ac.createOscillator(), vg = ac.createGain();
    vib.frequency.value = 7; vg.gain.value = pitch * 0.03;
    vib.connect(vg).connect(src.frequency);
    [0, 1].forEach((k) => {
      const f = ac.createBiquadFilter();
      f.type = 'bandpass'; f.Q.value = 9;
      f.frequency.setValueAtTime(VOWEL[v0][k], t);
      f.frequency.linearRampToValueAtTime(VOWEL[v1][k], t + dur);
      const g = ac.createGain(); g.gain.value = k ? 0.6 : 1;
      src.connect(f).connect(g).connect(out);
    });
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    out.gain.setValueAtTime(vol, t + dur * 0.6);
    out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    out.connect(this.master);
    src.start(t); vib.start(t); src.stop(t + dur + 0.02); vib.stop(t + dur + 0.02);
  },

  // ---- playback ----
  playFile(key, rate = 1, vol = 1) {
    const b = this.pool[key];
    if (!b) return false;
    if (b === 'loading') return false;            // not decoded yet: synth fallback
    if (this.ac && this.ac.state !== 'running') this.ac.resume().catch(() => {});
    if (Array.isArray(b)) {                        // fallback: one <audio> element
      const a = b[0];
      if (a.error) return false;
      try {
        a.currentTime = 0;
        a.volume = Math.min(1, this.vol() * vol);
        a.preservesPitch = false;
        a.playbackRate = rate;
        a.play().catch(() => {});
      } catch (e) { return false; }
      return true;
    }
    try {
      const src = this.ac.createBufferSource(), g = this.ac.createGain();
      src.buffer = b; src.playbackRate.value = rate;
      g.gain.value = Math.min(1.5, vol);
      this.master.gain.value = this.vol();
      src.connect(g).connect(this.master);
      src.start();
    } catch (e) { return false; }
    return true;
  },

  play(name, opts = {}) {
    if (!this.vol()) return;
    if (this.playFile(name, opts.rate || 0.96 + Math.random() * 0.08)) return;
    if (!this.ac) return;
    if (this.ac.state !== 'running') this.ac.resume().catch(() => {});
    const r = RECIPES[name];
    if (!r) return;
    this.master.gain.value = this.vol();
    try { r(this, this.ac.currentTime + 0.005, opts); } catch (e) {}
  },

  tone(freq, dur, type = 'square', vol = 0.04, slide = 0) {
    if (!this.ac || !this.vol()) return;
    this.master.gain.value = this.vol();
    const t = this.ac.currentTime;
    try { this.osc(type, freq, t, dur, vol, slide ? freq + slide : 0); } catch (e) {}
  },

  blip(who, mood, prog = 0) {
    if (!this.vol()) return;
    // pitch, loudness and wobble per mood; questions rise at the end
    const M = BLIP_MOOD[mood] || BLIP_MOOD.none;
    let rate = M.rate * (1 + (Math.random() - 0.5) * M.jitter);
    if (mood === 'ask' && prog > 0.6) rate *= 1 + (prog - 0.6) * 0.5;
    if (this.playFile('blip_' + who, rate, 0.8 * M.vol)) return;
    if (!this.ac) return;
    const b = BLIP[who] || BLIP.narr, t = this.ac.currentTime;
    this.master.gain.value = this.vol();
    const f = b.f * rate * (b.wobble ? 1 + (Math.random() - 0.5) * b.wobble : 1);
    try {
      if (b.metal) this.metal(t, f, b.dur * 1.6, b.vol);
      else this.osc(b.type, f, t, b.dur, b.vol, f * 0.92);
      if (b.oct) this.osc('square', f * 2, t, b.dur * 0.7, b.vol * b.oct);
      if (b.noise) this.noise(t, b.dur, b.vol * 0.8, 'bandpass', 600, 300, 2);
      // robot: a second blip a beat later, a fifth up, plus a tick of static
      if (b.robot) { this.osc('square', f * 1.5, t + b.dur, b.dur * 0.8, b.vol * 0.8); this.noise(t, 0.02, b.vol * 0.6, 'highpass', 4000, 6000, 1); }
      // soda: rising bubble and fizz
      if (b.fizz) { this.osc('sine', f * 0.8, t, b.dur, b.vol * 0.6, f * 1.8); this.noise(t, b.dur * 1.4, b.vol * 0.5, 'highpass', 5000, 8000, 1); }
      // bone click and a spark from the cables
      if (b.click) this.noise(t, 0.015, b.vol * 1.4, 'bandpass', 2500, 1800, 4);
      if (b.spark && Math.random() < 0.3) this.noise(t + 0.01, 0.03, b.vol * 0.7, 'highpass', 6000, 9000, 1);
    } catch (e) {}
  },

  // Combat bark: returns the line so the caller can show it in a speech bubble
  voice(who, kind) {
    const lines = VOICE_LINES[who] && VOICE_LINES[who][kind];
    if (!lines) return null;
    const n = Math.floor(Math.random() * lines.length);
    if (!this.vol()) return lines[n];
    if (this.playFile(`voice_${who}_${kind}${n + 1}`, 1, 1)) return lines[n];
    if (!this.ac) return lines[n];
    const v = VOICE[who], t = this.ac.currentTime;
    this.master.gain.value = this.vol();
    try {
      if (v.robot) {
        [0, 0.07, 0.14].forEach((d, i) => this.osc('square', v.pitch * [1.5, 1, 2][i] * (kind === 'hurt' ? 0.7 : 1), t + d, 0.06, 0.05));
        this.noise(t, 0.2, 0.08, 'highpass', 3000, 6000, 1);
      } else {
        const shape = {
          attack: ['a', 'a', 0.16, 1.18], hurt: ['a', 'u', 0.22, 0.72], stagger: ['o', 'u', 0.45, 0.6],
          evade: ['o', 'e', 0.14, 1.25], block: ['e', 'o', 0.16, 0.95], win: ['e', 'i', 0.32, 1.35],
        }[kind];
        this.formant(t, v.pitch * (0.95 + Math.random() * 0.1), v.type, shape[0], shape[1], shape[2], 0.22, shape[3]);
        if (v.growl) this.noise(t, shape[2], 0.12, 'bandpass', 300, 200, 2);
      }
    } catch (e) {}
    return lines[n];
  },
};

// Synthesized recipes. Each gets (SFX, start time, options).
const RECIPES = {
  // ---- menus ----
  select(S, t) { S.osc('square', 1046, t, 0.03, 0.04); S.osc('square', 1568, t + 0.015, 0.03, 0.025); },
  confirm(S, t) { S.osc('square', 784, t, 0.05, 0.05); S.osc('square', 1175, t + 0.05, 0.08, 0.05); },
  error(S, t) { S.osc('square', 220, t, 0.08, 0.05); S.osc('square', 196, t + 0.08, 0.1, 0.05); },
  alert(S, t) { S.osc('square', 880, t, 0.07, 0.06, 1320); S.osc('square', 1760, t + 0.03, 0.05, 0.02); },

  // ---- combat: dice ----
  slash(S, t) { S.noise(t, 0.16, 0.5, 'bandpass', 7000, 1800, 1.2); S.osc('sine', 2200, t, 0.12, 0.05, 1300); },
  pierce(S, t) { S.noise(t, 0.06, 0.45, 'highpass', 5000, 3000, 1); S.osc('triangle', 2600, t + 0.02, 0.18, 0.07, 3400); },
  blunt(S, t) { S.osc('sine', 140, t, 0.28, 0.5, 45); S.noise(t, 0.16, 0.45, 'lowpass', 1200, 200, 1); S.osc('square', 85, t, 0.06, 0.12, 60); },
  hit(S, t) { RECIPES.blunt(S, t); },
  block(S, t) { S.metal(t, 540, 0.32, 0.12); S.noise(t, 0.05, 0.3, 'bandpass', 3500, 2500, 2); },
  shield(S, t) { [880, 1320, 1760].forEach((f, i) => S.osc('triangle', f, t + i * 0.035, 0.18, 0.05)); },
  evade(S, t) { S.noise(t, 0.22, 0.35, 'bandpass', 500, 3000, 3); },
  counter(S, t) { S.osc('sine', 2900, t, 0.35, 0.09); S.osc('sine', 4350, t, 0.2, 0.04); RECIPES.slash(S, t + 0.08); },
  clash(S, t) {
    S.metal(t, 310, 0.6, 0.16);
    S.noise(t, 0.14, 0.6, 'bandpass', 3000, 1200, 1);
    S.osc('sine', 95, t, 0.25, 0.35, 50);
  },
  dice(S, t, o) { S.osc('square', 900 + (o.roll || 5) * 70, t, 0.035, 0.035); },
  tie(S, t) { S.metal(t, 420, 0.25, 0.07); },
  light(S, t) { [1320, 1760, 2640].forEach((f, i) => S.osc('sine', f, t + i * 0.05, 0.25, 0.06)); },
  stagger(S, t) {
    S.osc('sawtooth', 420, t, 0.55, 0.12, 70);
    for (let i = 0; i < 6; i++) S.noise(t + i * 0.07, 0.04, 0.2, 'bandpass', 2000 + Math.random() * 3000, 800, 3);
  },
  ko(S, t) { S.osc('sine', 80, t, 0.8, 0.5, 30); S.noise(t, 0.5, 0.3, 'lowpass', 900, 100, 1); },
  turn(S, t) { S.osc('sine', 160, t, 0.16, 0.3, 60); S.noise(t, 0.05, 0.15, 'highpass', 6000, 8000, 1); },
  reboot(S, t) { [660, 440, 220].forEach((f, i) => S.osc('square', f, t + i * 0.12, 0.1, 0.05)); },
  victory(S, t) {
    [523, 659, 784, 1046, 784, 1046].forEach((f, i) => S.osc('square', f, t + i * 0.1, i === 5 ? 0.5 : 0.12, 0.06));
    [131, 196, 262].forEach((f, i) => S.osc('triangle', f, t + i * 0.2, 0.3, 0.1));
  },
  defeat(S, t) { [392, 311, 262, 196].forEach((f, i) => S.osc('triangle', f, t + i * 0.22, 0.4, 0.1)); },

  // ---- cutscenes ----
  scream(S, t) {
    S.formant(t, 260, 'sawtooth', 'a', 'u', 1.3, 0.2, 0.55);
    S.formant(t + 0.02, 520, 'sawtooth', 'a', 'o', 1.2, 0.08, 0.6);
    S.noise(t, 1.4, 0.25, 'bandpass', 1200, 300, 1.5);
  },
  thud(S, t) { S.osc('sine', 90, t, 0.5, 0.6, 35); S.noise(t, 0.3, 0.35, 'lowpass', 600, 80, 1); },
  rift(S, t) {
    S.noise(t, 2.4, 0.3, 'bandpass', 150, 4000, 2);
    [55, 58, 82.5].forEach(f => S.osc('sawtooth', f, t, 2.4, 0.06, f * 4));
    S.osc('sine', 1800, t + 1.6, 0.8, 0.05, 3600);
  },
  gacha(S, t) {
    [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => S.osc('square', f, t + i * 0.06, 0.15, 0.045));
    S.osc('sine', 2093, t + 0.4, 0.6, 0.06);
  },
  disconnect(S, t) { S.osc('sine', 620, t, 0.12, 0.08, 520); S.osc('sine', 420, t + 0.13, 0.25, 0.08, 300); },
};
// synth stand-ins for sounds that only exist as files
Object.assign(RECIPES, {
  emote_vein: RECIPES.error, emote_sweat: RECIPES.select, emote_gloom: RECIPES.tie, emote_sparkle: RECIPES.light,
  emote_question: RECIPES.select, emote_dots: RECIPES.select, emote_shock: RECIPES.alert,
  whoosh: RECIPES.evade, coins: RECIPES.select, rare: RECIPES.light, aleph: RECIPES.victory,
  gunshot: RECIPES.pierce, gun_click: RECIPES.select, spark: RECIPES.reboot, scrape: RECIPES.thud,
});
// E.G.O awakening
Object.assign(RECIPES, {
  // a low swell rising under the first verse
  awaken(S, t) { S.osc('sawtooth', 55, t, 1.5, 0.05, 110, 0.7); S.osc('sine', 110, t, 1.5, 0.09, 220, 0.6); S.noise(t, 1.3, 0.16, 'bandpass', 300, 3200, 2); },
  // light catching the weapon's edge: a bright, high ting
  glint(S, t) { S.osc('sine', 3136, t, 0.55, 0.08); S.osc('sine', 4699, t + 0.01, 0.4, 0.04); S.osc('triangle', 6272, t, 0.08, 0.03); },
  // the signature strike: a tearing rush into a deep boom
  // each E.G.O's own signature strike and ending
  tvcut(S, t) { S.noise(t, 0.5, 0.5, 'highpass', 3000, 6000, 0.7); S.osc('sawtooth', 1800, t, 0.45, 0.05, 120); S.osc('square', 60, t, 0.3, 0.12, 40); },
  tvoff(S, t) { S.osc('sine', 2600, t, 0.45, 0.06, 90); S.noise(t, 0.06, 0.3, 'highpass', 5000, 5000, 1); S.osc('square', 50, t + 0.42, 0.05, 0.15); },
  thunder(S, t) { S.noise(t, 0.12, 0.7, 'highpass', 4000, 1500, 0.8); S.noise(t + 0.06, 1.4, 0.45, 'lowpass', 700, 60, 1); S.osc('sine', 70, t + 0.05, 1.1, 0.4, 30); },
  powerdown(S, t) { S.osc('sawtooth', 240, t, 1.1, 0.08, 35); S.noise(t, 0.05, 0.35, 'bandpass', 2500, 2500, 2); },
  geyser(S, t) { S.noise(t, 0.9, 0.35, 'bandpass', 1500, 7000, 1.5); S.osc('sine', 320, t, 0.18, 0.3, 70); S.noise(t + 0.05, 0.4, 0.3, 'lowpass', 2500, 400, 1); },
  blast(S, t) { S.osc('sine', 110, t, 0.9, 0.7, 28); S.noise(t, 0.7, 0.6, 'lowpass', 2200, 90, 0.8); S.noise(t + 0.2, 1.2, 0.2, 'bandpass', 5000, 3000, 1); },
  fizz(S, t) { S.noise(t, 1.6, 0.28, 'bandpass', 3000, 8000, 1.2); S.noise(t + 0.3, 1.2, 0.12, 'highpass', 6000, 9000, 1); },
  megaslash(S, t) { S.noise(t, 0.35, 0.55, 'bandpass', 9000, 900, 1); S.osc('sine', 2600, t, 0.4, 0.05, 900); S.osc('sine', 120, t + 0.05, 0.75, 0.55, 30); S.noise(t + 0.05, 0.6, 0.35, 'lowpass', 1500, 120, 1); },
});
Object.assign(RECIPES, { punch: RECIPES.blunt, locker: RECIPES.block, door: RECIPES.thud, item: RECIPES.light, drip: RECIPES.select });

// ---------------------------------------------------------------------
//  Music: one looping track at a time, crossfaded. Only plays when a file
//  for the key is listed in MUSIC_FILES.
// ---------------------------------------------------------------------
const Music = {
  cur: null, key: null, wanted: null,
  play(key) {
    this.wanted = key;
    if (key === this.key) return;
    const old = this.cur;
    this.key = key;
    this.cur = null;
    if (old) this.fade(old, 0, 600, () => { old.pause(); old.removeAttribute('src'); old.load(); });
    const file = key && MUSIC_FILES[key];
    if (!file) return;
    const a = new Audio('audio/music/' + file);
    a.loop = true;
    a.volume = 0;
    this.cur = a;
    a.play().then(() => this.fade(a, this.target(), 800)).catch(() => {});
  },
  target() { return SFX.muted ? 0 : CFG.musicVol / 100; },
  fade(a, to, ms, done) {
    const from = a.volume, start = performance.now();
    const step = () => {
      const k = Math.min(1, (performance.now() - start) / ms);
      a.volume = Math.max(0, Math.min(1, from + (to - from) * k));
      if (k < 1) requestAnimationFrame(step); else if (done) done();
    };
    step();
  },
  setVolume() { if (this.cur) this.cur.volume = this.target(); },
  // browsers only allow audio after a user gesture
  resume() { if (this.cur && this.cur.paused) this.cur.play().then(() => this.fade(this.cur, this.target(), 600)).catch(() => {}); },
};
