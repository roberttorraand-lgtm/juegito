// =====================================================================
//  SAVE SYSTEM + CONFIG
// =====================================================================
const SAVE = {
  _key: 'distorsion-externa-save',
  _data: null,
  load() {
    try {
      const raw = localStorage.getItem(this._key);
      const d = raw ? JSON.parse(raw) : {};
      this._data = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    } catch(e) { this._data = {}; }
    return this._data;
  },
  save(updates) {
    try {
      Object.assign(this._data, updates);
      localStorage.setItem(this._key, JSON.stringify(this._data));
      const el = document.getElementById('save-indicator');
      if (el) { el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 1200); }
    } catch(e) {}
  },
  get(key, fallback) { return this._data && this._data[key] !== undefined ? this._data[key] : fallback; },
};
SAVE.load();

// The Android app opens this web version and, the first time, hands over the
// save the old APK kept on the phone (#migrate=DE1:...). It is imported only
// once, and only if this version has no progress yet, so nothing is overwritten.
(function migrateFromApp() {
  const m = location.hash.match(/^#migrate=(.+)$/);
  if (!m) return;
  try {
    const hasProgress = Object.keys(SAVE._data).some(k => k.startsWith('done_'));
    if (!SAVE.get('app_migrated') && !hasProgress) {
      const code = decodeURIComponent(m[1]);
      if (code.startsWith('DE1:')) {
        const data = JSON.parse(decodeURIComponent(escape(atob(code.slice(4)))));
        if (data && typeof data === 'object') { SAVE._data = data; }
      }
    }
    SAVE.save({ app_migrated: true });
  } catch (e) { SAVE.save({ app_migrated: true }); }
  history.replaceState(null, '', location.pathname + location.search);
})();

// Graphics presets; every value can also be changed one by one in Ajustes → Video
const QUALITY = {
  baja:  { integer: false, pixelGrid: false, bloom: 0, particles: 1, shadows: false, grade: false, grain: false },
  media: { integer: true,  pixelGrid: false, bloom: 1, particles: 1, shadows: false, grade: true,  grain: false },
  alta:  { integer: true,  pixelGrid: true,  bloom: 1, particles: 2, shadows: true,  grade: true,  grain: true },
  ultra: { integer: true,  pixelGrid: true,  bloom: 2, particles: 3, shadows: true,  grade: true,  grain: true },
};
// Phones and tablets fill the whole screen by default
const IS_TOUCH = window.matchMedia('(pointer: coarse)').matches;
const CFG_DEFAULTS = { sfxVol: 80, musicVol: 60, textSpeed: 'normal', scanlines: false, fps: false, fpsCap: 0, impactFrames: false, softFlash: true, combatSpeed: 1, difficulty: 'normal', devUnlock: false, shakeFx: true, textSize: 'normal', clashOdds: true, egoAnim: 'completa', fill: IS_TOUCH, quality: 'alta', ...QUALITY.alta };

const CFG = {
  persist(key, val) { this[key] = val; SAVE.save({ ['cfg_' + key]: val }); },
  applyQuality(q) {
    for (const k in QUALITY[q]) this.persist(k, QUALITY[q][k]);
    this.persist('quality', q);
  },
  reset() { for (const k in CFG_DEFAULTS) this[k] = CFG_DEFAULTS[k]; },
};
for (const k in CFG_DEFAULTS) CFG[k] = SAVE.get('cfg_' + k, CFG_DEFAULTS[k]);
