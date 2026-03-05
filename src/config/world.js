// ─── TILE TYPES ───────────────────────────────────────────────────
export const T = {
  VOID: 0, GRASS: 1, GRASS2: 2, PATH: 3, WATER: 4,
  STONE: 5, DARK: 6, TREE: 7, SAND: 8,
};

export const WALKABLE = new Set([T.GRASS, T.GRASS2, T.PATH, T.STONE, T.SAND]);

export const TILE_SIZE = 32;
export const MAP_COLS  = 80;
export const MAP_ROWS  = 60;

// ─── PORTFOLIO ZONES ──────────────────────────────────────────────
export const ZONES = [
  {
    id: 'experience',
    label: 'EXPÉRIENCE',
    icon: '★',
    tx: 6, ty: 6, tw: 22, th: 18,
    color: 0x8bac0f,
    colorHex: '#8bac0f',
    title: '★ EXPÉRIENCE',
    body: `
      <span class="tag">2023 → Présent</span><br>
      <b>PRODUCT MANAGER — Rhinov</b><br>
      Plateforme de décoration intérieure 3D<br>
      Roadmap produit · Specs fonctionnelles<br>
      Coordination tech/design · KPIs · OKRs<br>
      <br>
      <span class="tag">2021 → 2023</span><br>
      <b>CHEF DE PROJET DATA</b><br>
      Analytics · Dashboards · Reporting<br>
      SQL · Python · Power BI · Looker
    `,
  },
  {
    id: 'projets',
    label: 'PROJETS',
    icon: '⚔',
    tx: 52, ty: 6, tw: 22, th: 18,
    color: 0x306230,
    colorHex: '#306230',
    title: '⚔ PROJETS',
    body: `
      <span class="tag">PRODUIT</span><br>
      <b>CE PORTFOLIO</b><br>
      Jeu RPG interactif · Style Pokémon HGSS<br>
      Phaser 3 · Vite · Vibe Coding avec Claude<br>
      <br>
      <span class="tag">DATA</span><br>
      <b>DASHBOARD ANALYTICS</b><br>
      Segmentation clients · Funnel de conversion<br>
      Python · SQL · Looker Studio<br>
      <br>
      <span class="tag">STRATÉGIE</span><br>
      <b>ROADMAP PRODUIT</b><br>
      Priorisation RICE · A/B Testing · User Stories
    `,
  },
  {
    id: 'skills',
    label: 'COMPÉTENCES',
    icon: '⚡',
    tx: 6, ty: 36, tw: 22, th: 18,
    color: 0x0f380f,
    colorHex: '#0f380f',
    title: '⚡ COMPÉTENCES',
    body: `
      <span class="tag">PRODUIT</span><br>
      Roadmap · Backlog · Agile / Scrum<br>
      Sprint Planning · UX Research · A/B Testing<br>
      <br>
      <span class="tag">DATA</span><br>
      SQL &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span class="bar">████████░░</span> Avancé<br>
      Python &nbsp;&nbsp;<span class="bar">██████░░░░</span> Intermédiaire<br>
      Power BI <span class="bar">████████░░</span> Avancé<br>
      Looker &nbsp;&nbsp;<span class="bar">██████░░░░</span> Intermédiaire<br>
      <br>
      <span class="tag">OUTILS</span><br>
      Notion · Jira · Figma · Miro<br>
      Confluence · Amplitude · Mixpanel
    `,
  },
  {
    id: 'contact',
    label: 'CONTACT',
    icon: '✉',
    tx: 52, ty: 36, tw: 22, th: 18,
    color: 0x8bac0f,
    colorHex: '#8bac0f',
    title: '✉ CONTACT',
    body: `
      <b>HADRIEL DIÉ</b><br>
      Product Manager · Data<br>
      Paris, France 🗼<br>
      <br>
      <span class="tag">EMAIL</span><br>
      hadriel.die@email.com<br>
      <br>
      <span class="tag">LINKEDIN</span><br>
      linkedin.com/in/hadriel-die<br>
      <br>
      <span class="tag">DISPONIBILITÉ</span><br>
      Ouvert aux opportunités<br>
      CDI · Freelance · Remote ✓
    `,
  },
];

// ─── MAP GENERATION ───────────────────────────────────────────────
export function generateMap() {
  const map = [];
  for (let r = 0; r < MAP_ROWS; r++) {
    map[r] = new Uint8Array(MAP_COLS);
    for (let c = 0; c < MAP_COLS; c++) map[r][c] = T.GRASS;
  }

  // Dark border + tree belt
  for (let r = 0; r < MAP_ROWS; r++) {
    for (let c = 0; c < MAP_COLS; c++) {
      if (r < 2 || r >= MAP_ROWS - 2 || c < 2 || c >= MAP_COLS - 2) map[r][c] = T.DARK;
      else if (r < 6 || r >= MAP_ROWS - 6 || c < 6 || c >= MAP_COLS - 6) map[r][c] = T.TREE;
    }
  }

  // Water ring inside forest
  for (let c = 6; c < MAP_COLS - 6; c++) {
    map[6][c] = T.WATER; map[7][c] = T.WATER;
    map[MAP_ROWS - 7][c] = T.WATER; map[MAP_ROWS - 8][c] = T.WATER;
  }
  for (let r = 6; r < MAP_ROWS - 6; r++) {
    map[r][6] = T.WATER; map[r][7] = T.WATER;
    map[r][MAP_COLS - 7] = T.WATER; map[r][MAP_COLS - 8] = T.WATER;
  }

  // Main cross paths
  const cy = Math.floor(MAP_ROWS / 2);
  const cx = Math.floor(MAP_COLS / 2);
  for (let c = 8; c < MAP_COLS - 8; c++) {
    map[cy][c] = T.PATH; map[cy + 1][c] = T.PATH;
  }
  for (let r = 8; r < MAP_ROWS - 8; r++) {
    map[r][cx] = T.PATH; map[r][cx + 1] = T.PATH;
  }

  // Central plaza (stone)
  for (let r = cy - 3; r <= cy + 4; r++) {
    for (let c = cx - 3; c <= cx + 4; c++) map[r][c] = T.STONE;
  }

  // Zone areas + borders
  ZONES.forEach(z => {
    for (let r = z.ty; r < z.ty + z.th; r++) {
      for (let c = z.tx; c < z.tx + z.tw; c++) map[r][c] = T.SAND;
    }
    // Stone border around zone
    for (let c = z.tx; c < z.tx + z.tw; c++) {
      map[z.ty][c] = T.STONE;
      map[z.ty + z.th - 1][c] = T.STONE;
    }
    for (let r = z.ty; r < z.ty + z.th; r++) {
      map[r][z.tx] = T.STONE;
      map[r][z.tx + z.tw - 1] = T.STONE;
    }
    // Path connecting zone to main road
    const zoneCX = Math.floor(z.tx + z.tw / 2);
    const zoneCY = Math.floor(z.ty + z.th / 2);
    if (zoneCX < cx) { // left zones
      for (let c = z.tx + z.tw; c <= cx; c++) {
        if (map[cy][c] !== T.STONE) map[cy][c] = T.PATH;
        if (map[cy+1][c] !== T.STONE) map[cy+1][c] = T.PATH;
      }
    } else { // right zones
      for (let c = cx; c <= z.tx; c++) {
        if (map[cy][c] !== T.STONE) map[cy][c] = T.PATH;
        if (map[cy+1][c] !== T.STONE) map[cy+1][c] = T.PATH;
      }
    }
  });

  // Tall grass patches
  const rand = seededRandom(42);
  for (let r = 8; r < MAP_ROWS - 8; r++) {
    for (let c = 8; c < MAP_COLS - 8; c++) {
      if (map[r][c] === T.GRASS && rand() < 0.07) map[r][c] = T.GRASS2;
    }
  }

  return map;
}

function seededRandom(seed) {
  let s = seed;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}

export function isWalkable(map, col, row) {
  if (col < 0 || row < 0 || col >= MAP_COLS || row >= MAP_ROWS) return false;
  return WALKABLE.has(map[row][col]);
}
