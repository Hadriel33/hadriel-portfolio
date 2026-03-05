import Phaser from 'phaser';

const MSGS = [
  'INITIALISATION...',
  'CHARGEMENT DES DÉCORS...',
  'INVOCATION DES GARDIENS...',
  'SYNCHRONISATION DES DONNÉES...',
  'TOUT EST PRÊT !',
];

export default class LoadScene extends Phaser.Scene {
  constructor() { super('Load'); }

  preload() {
    // ── Load all assets ──
    this.load.spritesheet('ethan', '/assets/ethan.png', {
      frameWidth: 60, frameHeight: 81,   // 180/3 cols, 324/4 rows
    });
    this.load.image('npc',       '/assets/npcs.png');
    this.load.image('nature',    '/assets/nature.png');
    this.load.image('urban',     '/assets/urban.png');
    this.load.image('buildings', '/assets/buildings.png');

    // ── Drive loading bar from Phaser progress ──
    this.load.on('progress', v => {
      if (window._setLoadProgress) window._setLoadProgress(v * 0.85);
    });
  }

  create() {
    if (window._setLoadProgress) window._setLoadProgress(1);
    setTimeout(() => {
      const el = document.getElementById('loading');
      if (el) {
        el.classList.add('fade-out');
        setTimeout(() => { el.style.display = 'none'; }, 1200);
      }
      document.getElementById('hud')?.classList.add('visible');
      this.scene.start('World');
    }, 600);
  }
}

// ── Animate the loading canvas (pure JS, Pokémon GBA style) ──
(function initLoadCanvas() {
  const lc = document.getElementById('load-canvas');
  if (!lc) return;
  const lx = lc.getContext('2d');
  lx.imageSmoothingEnabled = false;

  const C0 = '#0f380f', C1 = '#306230', C2 = '#8bac0f', C3 = '#9bbc0f';
  let t = 0, px = 12, dir = 1;

  function frame() {
    // Sky/bg
    lx.fillStyle = C3; lx.fillRect(0, 0, 160, 80);

    // Ground tiles
    for (let x = 0; x < 160; x += 8) {
      for (let y = 40; y < 80; y += 8) {
        lx.fillStyle = (x + y) % 16 === 0 ? C2 : C3;
        lx.fillRect(x, y, 8, 8);
      }
    }

    // Path
    lx.fillStyle = C2;
    for (let x = 0; x < 160; x += 8) lx.fillRect(x, 56, 8, 8);
    lx.fillStyle = C1;
    for (let x = 0; x < 160; x += 16) lx.fillRect(x + 2, 58, 4, 4);

    // Trees
    const tree = (tx, ty) => {
      lx.fillStyle = C1; lx.fillRect(tx, ty, 16, 10);
      lx.fillStyle = C0; lx.fillRect(tx + 2, ty + 2, 12, 6);
      lx.fillStyle = C2; lx.fillRect(tx + 4, ty, 8, 4);
      lx.fillStyle = C0; lx.fillRect(tx + 6, ty + 10, 4, 4);
    };
    tree(4, 36); tree(26, 36); tree(104, 36); tree(126, 36);

    // Building (Pokémon Center style)
    lx.fillStyle = C2; lx.fillRect(56, 28, 28, 18);
    lx.fillStyle = C0; lx.fillRect(56, 28, 28, 3);
    lx.fillStyle = C0; lx.fillRect(60, 34, 6, 5); lx.fillRect(74, 34, 6, 5);
    lx.fillStyle = C3; lx.fillRect(61, 35, 4, 3); lx.fillRect(75, 35, 4, 3);
    lx.fillStyle = C1; lx.fillRect(66, 40, 8, 6);

    // Water (left)
    lx.fillStyle = C1; lx.fillRect(0, 60, 20, 20);
    lx.fillStyle = C2;
    if (t % 20 < 10) { lx.fillRect(2, 64, 6, 2); lx.fillRect(10, 68, 5, 2); }
    else             { lx.fillRect(4, 66, 5, 2); lx.fillRect(12, 70, 4, 2); }

    // Animated player
    px += dir * 0.6;
    if (px > 132 || px < 6) dir *= -1;
    const leg = Math.sin(t * 0.22);
    lx.fillStyle = '#f0a020'; lx.fillRect(px - 2, 44, 7, 4); // hat
    lx.fillStyle = '#f8c898'; lx.fillRect(px - 1, 47, 5, 5); // head
    lx.fillStyle = '#4080c0'; lx.fillRect(px - 2, 51, 7, 6); // body
    lx.fillStyle = '#f8c898'; // arms
    lx.fillRect(px - 4, 52, 3, 4);
    lx.fillRect(px + 4, 52, 3, 4);
    lx.fillStyle = '#2040a0'; lx.fillRect(px - 2, 57, 7, 4); // pants
    lx.fillStyle = '#f8c898'; // legs
    lx.fillRect(px - 2, 60, 3, 3 + Math.floor(Math.max(0, leg) * 2));
    lx.fillRect(px + 1, 60, 3, 3 + Math.floor(Math.max(0, -leg) * 2));
    lx.fillStyle = '#202020'; // shoes
    lx.fillRect(px - 3, 62, 4, 2);
    lx.fillRect(px + 1, 62, 4, 2);

    // Scanlines overlay
    lx.fillStyle = 'rgba(0,0,0,0.05)';
    for (let y = 0; y < 80; y += 2) lx.fillRect(0, y, 160, 1);

    t++;
  }

  const iv = setInterval(frame, 80);

  // Loading bar driven by Phaser + fake progress
  const barEl  = document.getElementById('load-bar');
  const txtEl  = document.getElementById('load-text');
  let prog = 0, msgIdx = 0;

  window._setLoadProgress = (v) => {
    prog = Math.max(prog, v * 100);
    if (barEl) barEl.style.width = prog + '%';
    const si = Math.min(Math.floor(prog / 20), MSGS.length - 1);
    if (si !== msgIdx) {
      msgIdx = si;
      if (txtEl) txtEl.innerHTML = MSGS[si] + '<span class="blink">█</span>';
    }
    if (prog >= 100) clearInterval(iv);
  };

  // Fake incremental progress while Phaser loads
  const fake = setInterval(() => {
    prog = Math.min(prog + 4 + Math.random() * 6, 80);
    window._setLoadProgress(prog / 100);
    if (prog >= 80) clearInterval(fake);
  }, 180);
})();
