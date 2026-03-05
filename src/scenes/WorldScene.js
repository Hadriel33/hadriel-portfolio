import Phaser from 'phaser';
import { T, TILE_SIZE, MAP_COLS, MAP_ROWS, ZONES, generateMap, isWalkable } from '../config/world.js';

const TS = TILE_SIZE;

// Tile color palette — matches HGSS outdoor feel
const TILE_COLORS = {
  [T.VOID]:   0x000000,
  [T.GRASS]:  0x60923c,
  [T.GRASS2]: 0x4e7e2c,
  [T.PATH]:   0x8c7a54,
  [T.WATER]:  0x3c6eb0,
  [T.STONE]:  0x6e6e80,
  [T.DARK]:   0x182a18,
  [T.TREE]:   0x2a4a18,
  [T.SAND]:   0xa8967a,
};

export default class WorldScene extends Phaser.Scene {
  constructor() { super('World'); }

  create() {
    this.map = generateMap();
    const W = MAP_COLS * TS, H = MAP_ROWS * TS;

    this.physics.world.setBounds(0, 0, W, H);

    this._renderTiles(W, H);
    this._renderZones();
    this._renderBuildings();
    this._renderDecor();
    this._createNPCs();
    this._createPlayer(W, H);
    this._setupCamera(W, H);
    this._setupInput();
    this._setupHUD();

    this.activeZone = null;
    this.dialogTimer = null;
    this.paused = false;

    document.getElementById('modal-close')
      .addEventListener('click', () => this._closeModal());
    this.input.keyboard.on('keydown-ESC', () => this._closeModal());
    this.input.keyboard.on('keydown-B',   () => this._closeModal());

    // Welcome message
    setTimeout(() => this._showDialog('★ Bienvenue ! Explore les 4 zones pour découvrir mon parcours.'), 800);
  }

  // ─── TILES ───────────────────────────────────────────────────────
  _renderTiles(W, H) {
    const g = this.add.graphics().setDepth(0);

    for (let r = 0; r < MAP_ROWS; r++) {
      for (let c = 0; c < MAP_COLS; c++) {
        const t = this.map[r][c];
        const x = c * TS, y = r * TS;

        g.fillStyle(TILE_COLORS[t] ?? 0x60923c);
        g.fillRect(x, y, TS, TS);

        // Tile details drawn with graphics (no spritesheet needed)
        this._tileDetail(g, t, x, y, c, r);
      }
    }
  }

  _tileDetail(g, t, x, y, c, r) {
    const ts = this._ts;  // global time not yet available, use static patterns
    if (t === T.GRASS) {
      if ((c * 3 + r * 7) % 9 === 0) {
        g.fillStyle(0x70a84c); g.fillRect(x + 8, y + 8, 16, 16);
      }
    }
    if (t === T.GRASS2) {
      g.fillStyle(0x3e6e1e);
      g.fillRect(x + 5, y + 2, 4, 18); g.fillRect(x + 14, y + 0, 4, 20);
      g.fillRect(x + 22, y + 4, 4, 16);
    }
    if (t === T.PATH) {
      g.fillStyle(0x9a8862); g.fillRect(x, y + 12, TS, 8);
      g.fillStyle(0x7a6844); g.fillRect(x + 4, y + 14, 4, 4);
      g.fillRect(x + 20, y + 14, 4, 4);
    }
    if (t === T.STONE) {
      g.fillStyle(0x5e5e70); g.fillRect(x, y + 14, TS, 4);
      g.fillRect(x + 14, y, 4, TS);
      g.fillStyle(0x7e7e90); g.fillRect(x + 1, y + 1, 4, 4);
    }
    if (t === T.SAND) {
      if ((c + r) % 4 === 0) {
        g.fillStyle(0xb8a688); g.fillRect(x + 6, y + 6, 20, 20);
      }
      g.fillStyle(0x988466); g.fillRect(x, y + 14, TS, 4);
    }
    if (t === T.TREE) {
      if ((c + r) % 3 === 0) {
        g.fillStyle(0x1a3a0a); g.fillRect(x + 4, y + 4, 24, 24);
      }
    }
  }

  // ─── ZONES ───────────────────────────────────────────────────────
  _renderZones() {
    const g = this.add.graphics().setDepth(3);

    ZONES.forEach(z => {
      const x = z.tx * TS, y = z.ty * TS, w = z.tw * TS, h = z.th * TS;

      // Floor tint
      g.fillStyle(z.color, 0.08); g.fillRect(x, y, w, h);

      // Pulsing border — done via tweened alpha graphics
      const border = this.add.graphics().setDepth(4).setAlpha(0.5);
      border.lineStyle(2, z.color, 1); border.strokeRect(x + 1, y + 1, w - 2, h - 2);
      this.tweens.add({ targets: border, alpha: { from: 0.3, to: 0.7 },
        duration: 1800 + ZONES.indexOf(z) * 300, yoyo: true, repeat: -1 });

      // Corner gems
      [[x+6,y+6],[x+w-6,y+6],[x+6,y+h-6],[x+w-6,y+h-6]].forEach(([rx,ry]) => {
        g.fillStyle(z.color, 0.9); g.fillCircle(rx, ry, 4);
        g.fillStyle(0xffffff, 0.4); g.fillCircle(rx - 1, ry - 1, 1.5);
      });

      // Zone label (text)
      this.add.text(x + w / 2, y + 14, `${z.icon} ${z.label}`, {
        fontFamily: "'Press Start 2P', monospace",
        fontSize: '7px', color: '#9bbc0f',
        stroke: '#0f380f', strokeThickness: 4,
      }).setOrigin(0.5).setDepth(12);
    });
  }

  // ─── BUILDINGS ───────────────────────────────────────────────────
  _renderBuildings() {
    const bldTex = this.textures.exists('buildings');

    ZONES.forEach((z, i) => {
      const bx = z.tx * TS + z.tw * TS / 2;
      const by = z.ty * TS + 28;

      if (bldTex) {
        // Use real HGSS building sprite
        // BuildingsRMXP is 1568x784, ~15 cols x 5+ rows of buildings
        // Each building is roughly 100x150
        const bw = 100, bh = 150;
        const srcX = (i * 130) % 1300;
        const srcY = 0;

        const bImg = this.add.image(bx, by + bh/2, 'buildings')
          .setDepth(8).setOrigin(0.5, 1);
        bImg.setCrop(srcX, srcY, bw, bh);
        bImg.setDisplaySize(bw, bh);

        this.tweens.add({
          targets: bImg,
          y: { from: by + bh/2, to: by + bh/2 - 2 },
          duration: 2000 + i * 400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        });
      } else {
        // Fallback: draw building with graphics
        this._drawFallbackBuilding(bx, by, i);
      }
    });
  }

  _drawFallbackBuilding(cx, y, idx) {
    const g = this.add.graphics().setDepth(8);
    const w = 90, h = 120;
    const x = cx - w/2;
    const WALL  = [0xc8a878, 0xa8c8a8, 0xc8c8e8, 0xe8c8a8][idx % 4];
    const ROOF  = [0x8b5a2b, 0x4a7a4a, 0x6a6aa8, 0xa85a2a][idx % 4];
    const WIN   = [0xa8d8f8, 0xf8f8a8, 0xa8f8f8, 0xf8e8a8][idx % 4];

    // Shadow
    g.fillStyle(0x000000, 0.18); g.fillRect(x + 6, y + 6, w, h);
    // Walls
    g.fillStyle(WALL); g.fillRect(x, y + 28, w, h - 28);
    // Roof (triangle)
    g.fillStyle(ROOF);
    g.fillTriangle(x - 6, y + 32, cx, y, x + w + 6, y + 32);
    // Windows
    g.fillStyle(WIN);
    g.fillRect(x + 10, y + 40, 20, 16); g.fillRect(x + w - 30, y + 40, 20, 16);
    // Window cross
    g.fillStyle(0x000000, 0.2);
    g.fillRect(x + 20, y + 40, 1, 16); g.fillRect(x + 10, y + 48, 20, 1);
    g.fillRect(x + w - 20, y + 40, 1, 16); g.fillRect(x + w - 30, y + 48, 20, 1);
    // Door
    g.fillStyle(0x4a2e14); g.fillRect(cx - 10, y + h - 30, 20, 30);
    // Door knob
    g.fillStyle(0xf0d060); g.fillCircle(cx + 6, y + h - 16, 2);
    // Sign
    g.fillStyle(0xf8f8d8); g.fillRect(cx - 18, y + 52, 36, 12);
  }

  // ─── DECOR (trees, stones, fireflies) ────────────────────────────
  _renderDecor() {
    const rand = (() => { let s = 77; return () => { s=(s*9301+49297)%233280; return s/233280; }; })();
    const g = this.add.graphics().setDepth(6);

    // Trees in TREE tiles
    this._treeSprites = [];
    for (let r = 5; r < MAP_ROWS - 5; r++) {
      for (let c = 5; c < MAP_COLS - 5; c++) {
        if (this.map[r][c] === T.TREE && rand() < 0.38) {
          const x = c * TS + TS / 2 + (rand() - 0.5) * 10;
          const y = r * TS + TS / 2 + (rand() - 0.5) * 6;
          this._drawPixelTree(g, x, y);
          this._treeSprites.push({ x, y });
        }
      }
    }

    // Decorative stones near water
    for (let r = 7; r < MAP_ROWS - 7; r++) {
      for (let c = 7; c < MAP_COLS - 7; c++) {
        if (this.map[r][c] === T.STONE && rand() < 0.12) {
          g.fillStyle(0x585868); g.fillCircle(c*TS + 12, r*TS + 16, 5);
          g.fillStyle(0x7a7a8a); g.fillCircle(c*TS + 10, r*TS + 14, 2);
        }
      }
    }

    // Central campfire setup
    const fcx = Math.floor(MAP_COLS/2) * TS + TS;
    const fcy = Math.floor(MAP_ROWS/2) * TS + TS;
    this.fireX = fcx; this.fireY = fcy;
    // Campfire ring stones
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      g.fillStyle(0x585868); g.fillCircle(fcx + Math.cos(a)*18, fcy + Math.sin(a)*10, 4);
    }
    // Campfire logs
    g.fillStyle(0x3a1e08);
    g.fillRect(fcx - 14, fcy + 8, 28, 5);
    g.fillRect(fcx - 10, fcy + 5, 5, 10);

    // Fire graphics object (animated each frame)
    this.fireGfx = this.add.graphics().setDepth(10).setBlendMode(Phaser.BlendModes.ADD);

    // Fireflies
    this.fireflies = Array.from({ length: 40 }, () => ({
      x: Phaser.Math.Between(10, MAP_COLS - 10) * TS,
      y: Phaser.Math.Between(10, MAP_ROWS - 10) * TS,
      vx: (Math.random() - 0.5) * 0.5,
      vy: (Math.random() - 0.5) * 0.35,
      t: Math.random() * 300,
      sz: 0.8 + Math.random() * 1.4,
    }));
    this.ffGfx = this.add.graphics().setDepth(22).setBlendMode(Phaser.BlendModes.ADD);
  }

  _drawPixelTree(g, x, y) {
    // Pokémon-style top-down tree (layered circles)
    g.fillStyle(0x1a3a08, 0.95); g.fillCircle(x, y + 2, 14);
    g.fillStyle(0x2a5414, 0.95); g.fillCircle(x, y - 2, 13);
    g.fillStyle(0x3a7020, 0.90); g.fillCircle(x, y - 6, 11);
    g.fillStyle(0x4a8c2c, 0.85); g.fillCircle(x - 3, y - 4, 7);
    g.fillStyle(0x4a8c2c, 0.85); g.fillCircle(x + 3, y - 4, 7);
    // Trunk
    g.fillStyle(0x2a1408); g.fillRect(x - 3, y + 10, 6, 6);
    // Highlight dot
    g.fillStyle(0x6aaa3c, 0.5); g.fillCircle(x - 3, y - 8, 3);
  }

  // ─── NPCs ────────────────────────────────────────────────────────
  _createNPCs() {
    this.npcs = [];

    ZONES.forEach((z, i) => {
      const nx = (z.tx + z.tw / 2) * TS;
      const ny = (z.ty + z.th - 3) * TS;

      let npc;
      if (this.textures.exists('npc')) {
        // npcs.png: 840x1020, 4 sets of 280x255 (one per zone)
        npc = this.add.image(nx, ny, 'npc').setDepth(9).setOrigin(0.5, 1);
        npc.setCrop(0, i * 255, 280, 255);
        // Each NPC section is first trainer from that row
        // Just take first character from each row: x=0-70, width=70
        npc.setCrop(0, i * 255, 70, 245);
        npc.setDisplaySize(56, 84);
      } else {
        // Fallback colored blob
        npc = this.add.graphics().setDepth(9);
        const col = [0xc84040, 0x4040c8, 0x40c840, 0xc8c040][i % 4];
        npc.fillStyle(0xf8c898); npc.fillCircle(nx, ny - 40, 10);
        npc.fillStyle(col);      npc.fillRect(nx - 8, ny - 30, 16, 20);
      }

      // Idle bounce
      this.tweens.add({
        targets: npc,
        y: { from: ny, to: ny - 5 },
        duration: 900 + i * 180,
        yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
      });

      // Speech bubble dot above NPC
      const dot = this.add.text(nx, ny - 72, '!', {
        fontFamily: "'Press Start 2P', monospace",
        fontSize: '10px', color: '#0f380f',
        backgroundColor: '#9bbc0f',
        padding: { x: 5, y: 3 },
      }).setDepth(11).setOrigin(0.5);
      this.tweens.add({
        targets: dot, alpha: { from: 0.4, to: 1 },
        duration: 1200 + i * 200, yoyo: true, repeat: -1,
      });

      this.npcs.push({ sprite: npc, zone: z, x: nx, y: ny });
    });
  }

  // ─── PLAYER ──────────────────────────────────────────────────────
  _createPlayer(W, H) {
    const sx = Math.floor(MAP_COLS / 2) * TS + TS / 2;
    const sy = Math.floor(MAP_ROWS / 2) * TS + TS + 24;

    // Animations: ethan.png = 180x324, frame 60x81, 3 cols x 4 rows
    // Row order (RMXP default): down=0, left=1, right=2, up=3
    if (!this.anims.exists('walk_down')) {
      const mkAnim = (key, row) => {
        this.anims.create({
          key, frameRate: 7, repeat: -1,
          frames: [
            { key: 'ethan', frame: row * 3 + 1 }, // stand
            { key: 'ethan', frame: row * 3 + 0 }, // step left
            { key: 'ethan', frame: row * 3 + 1 }, // stand
            { key: 'ethan', frame: row * 3 + 2 }, // step right
          ],
        });
      };
      mkAnim('walk_down',  0);
      mkAnim('walk_left',  1);
      mkAnim('walk_right', 2);
      mkAnim('walk_up',    3);
      this.anims.create({ key: 'idle', frames: [{ key: 'ethan', frame: 1 }], frameRate: 1, repeat: -1 });
    }

    this.player = this.physics.add.sprite(sx, sy, 'ethan', 1)
      .setScale(1.4)
      .setCollideWorldBounds(true)
      .setDepth(15);
    this.player.setSize(18, 24).setOffset(21, 50);
    this.player.play('idle');

    // Player shadow
    this.shadow = this.add.ellipse(sx, sy + 28, 24, 8, 0x000000, 0.2).setDepth(14);
  }

  // ─── CAMERA ──────────────────────────────────────────────────────
  _setupCamera(W, H) {
    this.cameras.main
      .setBounds(0, 0, W, H)
      .startFollow(this.player, true, 0.1, 0.1)
      .setZoom(1.6)
      .setBackgroundColor('#2a4a1a');
  }

  // ─── INPUT ───────────────────────────────────────────────────────
  _setupInput() {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd    = this.input.keyboard.addKeys({ up: 87, down: 83, left: 65, right: 68 });
    this.keyE    = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.keySP   = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
  }

  // ─── HUD ─────────────────────────────────────────────────────────
  _setupHUD() {
    this.dlgEl   = document.getElementById('dialog');
    this.dlgTxt  = document.getElementById('dialog-text');
    this.mmCanvas = document.getElementById('minimap');
    this.mmCtx   = this.mmCanvas.getContext('2d');
    this._drawMinimap();
  }

  _drawMinimap() {
    const ctx = this.mmCtx, mW = 120, mH = 96;
    const tw = mW / MAP_COLS, th = mH / MAP_ROWS;
    const CM = {
      [T.GRASS]:  '#5a8a3a', [T.GRASS2]: '#4a7a2a', [T.PATH]:  '#8a7a54',
      [T.WATER]:  '#3a6ab0', [T.STONE]:  '#6a6a7a', [T.DARK]:  '#182818',
      [T.TREE]:   '#2a4a18', [T.SAND]:   '#a8967a',
    };
    ctx.fillStyle = '#0f380f'; ctx.fillRect(0, 0, mW, mH);
    for (let r = 0; r < MAP_ROWS; r++) {
      for (let c = 0; c < MAP_COLS; c++) {
        ctx.fillStyle = CM[this.map[r][c]] ?? '#5a8a3a';
        ctx.fillRect(c * tw, r * th, tw + 0.3, th + 0.3);
      }
    }
    ZONES.forEach(z => {
      ctx.strokeStyle = '#9bbc0f'; ctx.lineWidth = 0.7; ctx.globalAlpha = 0.55;
      ctx.strokeRect(z.tx * tw, z.ty * th, z.tw * tw, z.th * th);
      ctx.globalAlpha = 1;
    });
  }

  _updateMinimap() {
    this._drawMinimap();
    const ctx = this.mmCtx, mW = 120, mH = 96;
    const ppx = (this.player.x / (MAP_COLS * TS)) * mW;
    const ppy = (this.player.y / (MAP_ROWS * TS)) * mH;
    ctx.fillStyle = '#9bbc0f';
    ctx.beginPath(); ctx.arc(ppx, ppy, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(155,188,15,0.35)';
    ctx.beginPath(); ctx.arc(ppx, ppy, 5,   0, Math.PI * 2); ctx.fill();
  }

  // ─── DIALOG / MODAL ──────────────────────────────────────────────
  _showDialog(txt) {
    this.dlgEl.classList.add('show');
    this.dlgTxt.textContent = txt;
    if (this.dialogTimer) clearTimeout(this.dialogTimer);
    this.dialogTimer = setTimeout(() => this.dlgEl.classList.remove('show'), 4200);
  }

  _openModal(zone) {
    if (this.paused) return;
    document.getElementById('modal-title').textContent = zone.title;
    document.getElementById('modal-body').innerHTML   = zone.body;
    document.getElementById('modal').classList.add('open');
    this.paused = true;
    this.player.setVelocity(0, 0);
  }

  _closeModal() {
    document.getElementById('modal').classList.remove('open');
    this.paused = false;
  }

  // ─── UPDATE ──────────────────────────────────────────────────────
  update(time, delta) {
    if (this.paused) { this.player.setVelocity(0, 0); return; }

    this._handleMovement(delta);
    this._checkZone();
    this._animFire(time);
    this._animFireflies(delta);
    this.shadow.setPosition(this.player.x + 2, this.player.y + 26);
    if (Math.floor(time) % 5 < delta) this._updateMinimap();
  }

  _handleMovement(delta) {
    const SPD = 130;
    const L = this.cursors.left.isDown  || this.wasd.left.isDown;
    const R = this.cursors.right.isDown || this.wasd.right.isDown;
    const U = this.cursors.up.isDown    || this.wasd.up.isDown;
    const D = this.cursors.down.isDown  || this.wasd.down.isDown;

    let vx = 0, vy = 0;
    if (L) vx = -SPD; if (R) vx = SPD;
    if (U) vy = -SPD; if (D) vy = SPD;
    if (vx && vy) { vx *= 0.707; vy *= 0.707; }

    // Tile-based collision
    const nx = this.player.x + vx * delta / 1000;
    const ny = this.player.y + vy * delta / 1000;
    if (!isWalkable(this.map, Math.floor(nx / TS), Math.floor(this.player.y / TS))) vx = 0;
    if (!isWalkable(this.map, Math.floor(this.player.x / TS), Math.floor(ny / TS))) vy = 0;
    this.player.setVelocity(vx, vy);

    // Animation
    const moving = vx !== 0 || vy !== 0;
    if (moving) {
      if (Math.abs(vx) >= Math.abs(vy)) this.player.play(vx < 0 ? 'walk_left' : 'walk_right', true);
      else this.player.play(vy < 0 ? 'walk_up' : 'walk_down', true);
    } else {
      this.player.play('idle', true);
    }

    // Interact
    if (Phaser.Input.Keyboard.JustDown(this.keyE) || Phaser.Input.Keyboard.JustDown(this.keySP)) {
      if (this.activeZone) this._openModal(this.activeZone);
    }
  }

  _checkZone() {
    const pc = Math.floor(this.player.x / TS);
    const pr = Math.floor(this.player.y / TS);
    let found = null;
    for (const z of ZONES) {
      if (pc > z.tx && pc < z.tx + z.tw && pr > z.ty && pr < z.ty + z.th) {
        found = z; break;
      }
    }
    if (found !== this.activeZone) {
      this.activeZone = found;
      if (found) this._showDialog(`${found.icon} ${found.label} — Appuie sur [E] pour explorer`);
      else this.dlgEl.classList.remove('show');
    }
  }

  _animFire(time) {
    this.fireGfx.clear();
    const x = this.fireX, y = this.fireY;
    const f = Math.sin(time * 0.007) * 0.15 + Math.random() * 0.06;

    this.fireGfx.fillStyle(0xff4400, 0.04 + f * 0.25);
    this.fireGfx.fillCircle(x, y, 80 + f * 22);
    this.fireGfx.fillStyle(0xffaa00, 0.06 + f * 0.35);
    this.fireGfx.fillCircle(x, y, 44 + f * 12);
    this.fireGfx.fillStyle(0xff6600, 0.55 + f);
    this.fireGfx.fillTriangle(x, y - 26, x - 11, y + 7, x + 11, y + 7);
    this.fireGfx.fillStyle(0xffcc00, 0.75);
    this.fireGfx.fillTriangle(x, y - 17, x - 7, y + 4, x + 7, y + 4);
    this.fireGfx.fillStyle(0xffff88, 0.45);
    this.fireGfx.fillTriangle(x, y - 10, x - 4, y + 2, x + 4, y + 2);
  }

  _animFireflies(delta) {
    this.ffGfx.clear();
    this.fireflies.forEach(ff => {
      ff.t   += delta * 0.002;
      ff.x   += ff.vx + (Math.random() - 0.5) * 0.1;
      ff.y   += ff.vy + (Math.random() - 0.5) * 0.08;
      ff.vx   = Phaser.Math.Clamp(ff.vx + (Math.random()-0.5)*0.04, -1, 1);
      ff.vy   = Phaser.Math.Clamp(ff.vy + (Math.random()-0.5)*0.03, -0.8, 0.8);
      if (ff.x < 0)           ff.x = MAP_COLS * TS;
      if (ff.x > MAP_COLS*TS) ff.x = 0;
      if (ff.y < 0)           ff.y = MAP_ROWS * TS;
      if (ff.y > MAP_ROWS*TS) ff.y = 0;
      const a = (Math.sin(ff.t) * 0.5 + 0.5) * 0.55;
      this.ffGfx.fillStyle(0x88ff88, a);
      this.ffGfx.fillCircle(ff.x, ff.y, ff.sz);
    });
  }
}
