// La Distorsión Externa: official page. Self-contained: loads nothing from the game.

// Discord invite: paste the link here (e.g. 'https://discord.gg/xxxx') to show the button.
const DISCORD = '';
if (DISCORD) {
  const d = document.getElementById('discord');
  d.href = DISCORD; d.classList.remove('hidden');
}

// highlight the download that fits this device
const ua = navigator.userAgent;
if (/Android/i.test(ua)) document.getElementById('dl-apk').classList.add('suggest');
else if (/Windows/i.test(ua)) document.getElementById('dl-pc').classList.add('suggest');

// screenshots open full size
const lb = document.getElementById('lightbox');
document.querySelectorAll('.shot').forEach((im) => im.addEventListener('click', () => {
  lb.querySelector('img').src = im.src; lb.querySelector('img').alt = im.alt;
  lb.classList.remove('hidden');
}));
lb.addEventListener('click', () => lb.classList.add('hidden'));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') lb.classList.add('hidden'); });

// pixel rain, like the title screen
(() => {
  const cv = document.getElementById('rain');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const g = cv.getContext('2d');
  const S = 3; // one rain pixel = 3 screen pixels
  let w, h, drops;
  const resize = () => {
    w = cv.width = Math.ceil(innerWidth / S); h = cv.height = Math.ceil(innerHeight / S);
    drops = Array.from({ length: Math.round(w * h / 900) }, () => ({ x: Math.random() * w, y: Math.random() * h, v: 2 + Math.random() * 2, l: 3 + Math.random() * 4 }));
  };
  resize(); addEventListener('resize', resize);
  const step = () => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#d8d8f8';
    for (const d of drops) {
      g.globalAlpha = 0.25 + d.v / 10;
      g.fillRect(Math.round(d.x), Math.round(d.y), 1, Math.round(d.l));
      d.y += d.v; d.x -= d.v * 0.15;
      if (d.y > h) { d.y = -d.l; d.x = Math.random() * (w + 20); }
    }
    requestAnimationFrame(step);
  };
  step();
})();
