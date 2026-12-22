// Boîte à outils : une grille de tuiles plein cadre, une couleur par outil (choix d'Hadriel). Le nom est du vrai texte,
// net, dans la police des titres. Derrière, un motif animé au grain fin, fait des mêmes glyphes que le monde : il montre
// à quoi sert l'outil (des barres qui montent pour la mesure, une file pour les tâches de fond, des cadres qu'on aligne
// pour la maquette). Aucun logo copié.
//
// Un seul shader pour toute la grille : chaque case de glyphe connaît sa tuile et calcule son motif. Rien ne se dessine
// hors de l'écran ; le contexte est rendu quand la section est loin. Sans WebGL 2 : les tuiles en aplat, tout se lit.
import * as THREE from 'three'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'
import { TOOLS, TOOLS_MORE } from './content'
import { esc } from './charts'
import { canRender3D } from './journey'
import { engineAtlas, ai, ACOLS, AROWS } from './engine/atlas'

/** bg : fond ; ink : le motif ; hi : ses points forts ; fg : le texte ; k : numéro du motif dans le shader */
type Look = { bg: string; ink: string; hi: string; fg: string; k: number }
const LOOK: Record<string, Look> = {
  Figma: { bg: '#dfe5ec', ink: '#7d93ad', hi: '#d4472f', fg: '#141218', k: 0 },
  Redmine: { bg: '#a3172b', ink: '#e2565f', hi: '#ffd9c2', fg: '#fff3ec', k: 14 },
  GA4: { bg: '#efb63c', ink: '#a45d12', hi: '#5b2208', fg: '#1c1206', k: 1 },
  'Claude Code': { bg: '#15110f', ink: '#7a5a46', hi: '#ff8a4c', fg: '#f3e9da', k: 3 },
  Trello: { bg: '#0b4bd6', ink: '#6f9bff', hi: '#ffffff', fg: '#ffffff', k: 16 },
  'Dialog Insight': { bg: '#e8e0ff', ink: '#9b84de', hi: '#4a1fb8', fg: '#1b0f3d', k: 17 },
  HubSpot: { bg: '#141030', ink: '#3f7fa8', hi: '#ff7a59', fg: '#f2efe8', k: 2 },
  'Power BI': { bg: '#f5d53a', ink: '#b98c08', hi: '#3a2a00', fg: '#1a1400', k: 18 },
  'Tag Manager': { bg: '#0d5b63', ink: '#4fa9ad', hi: '#d6fff4', fg: '#f0fffb', k: 7 },
  Clarity: { bg: '#d9562b', ink: '#ff9b6e', hi: '#fff0c9', fg: '#fff6ee', k: 19 },
  'Search Console': { bg: '#1a5f42', ink: '#4fae74', hi: '#e2f55c', fg: '#ffffff', k: 4 },
  Strapi: { bg: '#2a1a6e', ink: '#7a66e0', hi: '#e5dcff', fg: '#ffffff', k: 10 },
  Shopify: { bg: '#cfe29a', ink: '#7f9a3c', hi: '#23340a', fg: '#141d06', k: 20 },
  'Meta Ads': { bg: '#e9e1d2', ink: '#d08a72', hi: '#b8371d', fg: '#17120e', k: 5 },
  'Google Ads': { bg: '#101c4a', ink: '#4a69c8', hi: '#ffd84d', fg: '#ffffff', k: 15 },
  Python: { bg: '#101440', ink: '#3f8fd0', hi: '#ffe14d', fg: '#f5f0e8', k: 6 },
  MCP: { bg: '#d3ea38', ink: '#8aa016', hi: '#2f3a02', fg: '#0d0f02', k: 21 },
  Supabase: { bg: '#0b3d2e', ink: '#2f8a68', hi: '#7df5c1', fg: '#eafff6', k: 12 },
  'Next.js': { bg: '#c4126f', ink: '#ff62b0', hi: '#ffe0f0', fg: '#ffffff', k: 9 },
  Stripe: { bg: '#4b3fd6', ink: '#968dff', hi: '#ffffff', fg: '#ffffff', k: 11 },
  Vercel: { bg: '#0a0910', ink: '#5e5a70', hi: '#ffffff', fg: '#f2efe8', k: 13 },
  'three.js': { bg: '#d8322f', ink: '#ff8674', hi: '#ffe9dc', fg: '#fff7ec', k: 8 },
}
const N = TOOLS.length
const RAMP = ' .:-=+*#%@'

const FRAG = /* glsl */ `
precision highp float;
layout(location = 0) out vec4 outC;
uniform sampler2D uAtlas;
uniform vec4 uTile[${N}];      // x, y, largeur, hauteur, en px de tampon (y vers le bas)
uniform float uKind[${N}], uHover[${N}];
uniform vec3 uBg[${N}], uInk[${N}], uHi[${N}];
uniform vec2 uRes, uCell, uPtr;
uniform float uT, uIdx[10];
float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float box(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
float ring(float d, float w) { return 1.0 - smoothstep(0.0, w, abs(d)); }
float seg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }

// p : centré, hauteur 1, y vers le haut ; a : largeur / hauteur ; t : le temps de la tuile. Rend (motif, point fort).
vec2 motif(int k, vec2 p, float a, float t) {
  float v = 0.0, s = 0.0;
  if (k == 0) {                                   // maquetter : des cadres qui s'alignent sur une grille
    float g = max(ring(mod(p.x + 0.0, 0.16) - 0.08, 0.012), ring(mod(p.y, 0.16) - 0.08, 0.012)) * 0.22;
    float e = smoothstep(0.0, 1.0, abs(fract(t * 0.09) * 2.0 - 1.0));
    vec2 c1 = mix(vec2(-0.24 * a, 0.16), vec2(-0.2 * a, 0.2), e), c2 = mix(vec2(0.2 * a, 0.05), vec2(0.16 * a, 0.2), e);
    float d1 = box(p - c1, vec2(0.17 * a, 0.2)), d2 = box(p - c2, vec2(0.13 * a, 0.12)), d3 = box(p - vec2(0.16 * a, -0.06), vec2(0.13 * a, 0.08));
    v = max(g, max(step(d1, 0.0) * 0.55, max(step(d2, 0.0) * 0.8, step(d3, 0.0) * 0.38)));
    s = max(ring(d2, 0.016), 0.0);
  } else if (k == 1) {                            // mesurer : des barres qui montent
    float n = floor(a * 7.0), i = floor((p.x / a + 0.5) * n), f = fract((p.x / a + 0.5) * n);
    p.y -= 0.16; float hgt = 0.12 + 0.6 * (i / n) * (0.75 + 0.25 * h1(i + 3.0)) + 0.06 * sin(t * 0.9 + i * 1.7);
    float in1 = step(0.16, f) * step(p.y + 0.5, hgt) * step(-0.5, p.y);
    v = in1 * (0.35 + 0.5 * (p.y + 0.5) / hgt); s = step(0.16, f) * ring(p.y + 0.5 - hgt, 0.022);
  } else if (k == 2) {                            // la relation client : des contacts reliés, un message qui passe
    vec2 q[6]; for (int i = 0; i < 6; i++) { float fi = float(i); float an = fi * 1.047 + 0.4 + 0.12 * sin(t * 0.5 + fi); q[i] = vec2(cos(an) * 0.34 * a, sin(an) * 0.32 + 0.08); }
    vec2 c = vec2(0.0, 0.08);
    for (int i = 0; i < 6; i++) { v = max(v, (1.0 - smoothstep(0.004, 0.018, seg(p, c, q[i]))) * 0.5); v = max(v, 1.0 - smoothstep(0.035, 0.05, length(p - q[i])));
      float u = fract(t * 0.22 + h1(float(i))); s = max(s, 1.0 - smoothstep(0.018, 0.03, length(p - mix(c, q[i], u)))); }
    s = max(s, 1.0 - smoothstep(0.075, 0.09, length(p - c)));
  } else if (k == 3) {                            // coder avec l'IA : des lignes de code qui s'écrivent
    float rows = 13.0, y = (0.5 - p.y) * rows + t * 0.35, r = floor(y), fy = fract(y), x = p.x / a + 0.5;
    float ind = 0.05 + 0.07 * floor(h1(r + 1.0) * 4.0), len = 0.18 + 0.5 * h1(r + 7.0);
    float on = step(0.3, fy) * step(ind, x) * step(x, ind + len) * step(0.18, h2(vec2(floor(x * 34.0), r)));
    v = on * (0.45 + 0.4 * h1(r + 2.0)); s = on * step(0.72, h1(r + 11.0)) * step(x, ind + 0.12);
  } else if (k == 4) {                            // le référencement : une courbe qui grimpe, l'aire dessous
    float x = p.x / a + 0.5, c = 0.26 + 0.52 * pow(x, 2.1) + 0.05 * sin(x * 13.0 + t * 0.5) + 0.025 * sin(x * 31.0 - t * 0.7), y = p.y + 0.5;
    v = step(y, c) * (0.18 + 0.55 * y / max(c, 0.01)); s = ring(y - c, 0.028);
  } else if (k == 5) {                            // la publicité : une onde qui part et touche des gens
    float d = length((p - vec2(-0.36 * a, 0.06))); v = (0.5 + 0.5 * sin(d * 34.0 - t * 1.8)) * (1.0 - smoothstep(0.1, 0.95 * a, d));
    vec2 g = floor(p * 9.0), f = fract(p * 9.0) - 0.5; float w = exp(-pow((fract(t * 0.16) * 1.3 * a - d) * 9.0, 2.0));
    s = step(0.84, h2(g)) * step(length(f), 0.3) * step(0.25, w); v = v * v;
  } else if (k == 6) {                            // la donnée : deux courbes tressées, et leurs mesures
    float y1 = 0.2 * sin(p.x * 5.0 + t * 0.7) + 0.08, y2 = 0.2 * sin(p.x * 5.0 + t * 0.7 + 3.1416) + 0.08;
    v = max(ring(p.y - y1, 0.075), ring(p.y - y2, 0.05) * 0.6); float bx = mod(p.x, 0.12) - 0.06;
    v = max(v, ring(bx, 0.012) * step(min(y1, y2), p.y) * step(p.y, max(y1, y2)) * 0.6); s = ring(p.y - y2, 0.045);
  } else if (k == 7) {                            // connecter : une prise et ses fils
    for (int i = 0; i < 5; i++) { float fi = float(i) - 2.0, y0 = fi * 0.17 + 0.06; float xx = p.x / a + 0.5; float yy = mix(y0, 0.06, smoothstep(0.3, 0.75, xx));
      v = max(v, ring(p.y - yy, 0.018) * 0.8 * step(xx, 0.8)); float u = fract(t * 0.2 + h1(fi + 9.0)) * 0.8; s = max(s, step(length(vec2((xx - u) * a, p.y - yy)), 0.035)); }
    v = max(v, step(box(p - vec2(0.34 * a, 0.06), vec2(0.07 * a, 0.16)), 0.0));
  } else if (k == 8) {                            // la 3D : une sphère qui tourne, éclairée
    vec2 q = p - vec2(0.0, 0.06); float r = 0.36, d = length(q);
    if (d < r) { float z = sqrt(r * r - d * d); vec3 n = vec3(q, z) / r; float lo = atan(n.x, n.z) + t * 0.35, la = asin(clamp(n.y, -1.0, 1.0));
      float gr = max(ring(fract(lo * 1.91) - 0.5, 0.12), ring(fract(la * 1.91) - 0.5, 0.12)); float l = max(dot(n, normalize(vec3(-0.5, 0.6, 0.65))), 0.0);
      v = 0.12 + 0.75 * l; s = gr * step(0.35, l); }
  } else if (k == 9) {                            // les pages : un damier de vues qui se rafraîchissent en diagonale
    vec2 c = vec2(6.0 * a / 1.4, 5.0), i = floor((p / vec2(a, 1.0) + 0.5) * c), f = fract((p / vec2(a, 1.0) + 0.5) * c);
    float w = 0.5 + 0.5 * sin((i.x + i.y) * 0.8 - t * 1.1); float in1 = step(0.12, f.x) * step(0.12, f.y);
    v = in1 * (0.15 + 0.6 * w); s = in1 * step(0.93, w);
  } else if (k == 10) {                           // les données rangées : des lignes, une qui s'allume
    float r = floor((0.5 - p.y) * 9.0), fy = fract((0.5 - p.y) * 9.0), x = p.x / a + 0.5; float col = floor(x * 4.0), fx = fract(x * 4.0);
    float in1 = step(0.28, fy) * step(0.06, fx) * step(fx, 0.35 + 0.55 * h2(vec2(col, r))); v = in1 * (0.35 + 0.3 * h2(vec2(r, col)));
    s = in1 * step(abs(r - floor(mod(t * 0.8, 9.0))), 0.5);
  } else if (k == 11) {                           // le paiement : des ondes de billets, obliques
    float d = p.x * 0.8 + p.y * 1.2 + 0.05 * sin(p.x * 7.0 + t * 0.6); float f = fract(d * 5.0 - t * 0.12); v = smoothstep(0.0, 0.5, f) * (1.0 - smoothstep(0.55, 0.62, f)) * 0.8; s = ring(f - 0.55, 0.05);
  } else if (k == 12) {                           // le temps réel : une voie qui file
    float y = 0.42 - p.y, z = 0.13 / max(y, 0.02), x = p.x * z * 7.0; float rail = max(ring(abs(x) - 1.0, 0.11), 0.0), tie = step(fract(z * 6.0 + t * 0.9), 0.32) * step(abs(x), 1.35);
    float on = step(0.02, y); s = rail * on; v = tie * on * clamp(y * 1.7, 0.12, 0.8);
  } else if (k == 13) {                           // la mise en ligne : ce qui part vers le haut
    float c = floor((p.x / a + 0.5) * 22.0 * a / 1.4), f = fract((p.x / a + 0.5) * 22.0 * a / 1.4); float sp = 0.12 + 0.25 * h1(c), y = fract(p.y + 0.5 - t * sp - h1(c + 5.0));
    v = step(0.25, f) * smoothstep(0.35, 1.0, y) * 0.75; s = step(0.25, f) * step(0.965, y);
  } else if (k == 14) {                           // la file : des tâches qui avancent, une à la fois
    float r = floor((0.5 - p.y) * 5.0), fy = fract((0.5 - p.y) * 5.0); float x = (p.x / a + 0.5) * 7.0 + t * (0.25 + 0.2 * h1(r)); float i = floor(x), f = fract(x);
    float in1 = step(0.22, fy) * step(fy, 0.86) * step(0.1, f) * step(0.3, h2(vec2(i, r))); v = in1 * (0.4 + 0.35 * h2(vec2(r, i))); s = in1 * step(0.88, h2(vec2(i + 4.0, r)));
  } else if (k == 16) {                           // le tableau : trois colonnes de cartes, une qui passe à la suivante
    vec2 u = vec2(p.x / a + 0.5, 0.5 - p.y); float cx = u.x * 3.2 - 0.1, col = floor(cx), fx = fract(cx), n = 3.0 - col + 1.0 * h1(col + 2.0), ry = (u.y - 0.08) * 6.4, row = floor(ry), fy = fract(ry);
    float in1 = step(0.08, fx) * step(fx, 0.9) * step(0.0, col) * step(col, 2.5); v = in1 * (0.12 + step(0.14, fy) * step(row, n) * step(0.0, ry) * (0.4 + 0.2 * h2(vec2(col, row))));
    float e = smoothstep(0.15, 0.85, fract(t * 0.16)), mx = mix(0.5, 1.5, e) + floor(mod(t * 0.16, 2.0)); s = step(box(vec2(cx - mx, ry - 1.55 + 0.5 * sin(e * 3.14)), vec2(0.4, 0.42)), 0.0);
  } else if (k == 17) {                           // l'e-mail : des enveloppes qui partent
    vec2 q = vec2(p.x * 2.6 - t * 0.28, p.y * 3.4 + 0.12), i = floor(q); q.x += mod(i.y, 2.0) * 0.5; i = floor(q); vec2 f = fract(q) - 0.5; float d = box(f, vec2(0.36, 0.26));
    float o = step(d, 0.0), l = max(ring(d, 0.035), o * ring(f.y - 0.02 - 0.26 + abs(f.x) * 0.72 + 0.26 - 0.06, 0.05) * step(-0.02, f.y)); v = o * 0.34 + l * 0.4; s = l * step(0.62, h2(i + 3.0));
  } else if (k == 18) {                           // le rapport : un anneau de parts, et ses barres
    vec2 q = p - vec2(-0.17 * a, 0.08); float d = length(q), an = fract(atan(q.x, q.y) / 6.2832 + 0.02), ringA = smoothstep(0.31, 0.3, d) * smoothstep(0.15, 0.16, d), part = an < 0.45 ? 0.85 : an < 0.72 ? 0.5 : 0.28;
    v = ringA * part * step(0.012, abs(fract(an * 1.0) - 0.45)) * step(0.012, abs(an - 0.72)); s = ringA * step(an, 0.45) * (0.4 + 0.4 * sin(t * 0.8));
    float bx = (p.x / a - 0.12) * 11.0, bi = floor(bx), h = 0.14 + 0.34 * h1(bi + 4.0) + 0.03 * sin(t + bi); v = max(v, step(0.0, bi) * step(bi, 3.0) * step(0.2, fract(bx)) * step(p.y + 0.22, h) * step(-0.22, p.y) * 0.6);
  } else if (k == 19) {                           // le comportement : un curseur, et la chaleur là où il s'arrête
    for (int i = 0; i < 5; i++) { float fi = float(i); vec2 c = vec2((h1(fi + 1.0) - 0.5) * 0.8 * a, (h1(fi + 7.0) - 0.5) * 0.6 + 0.08); v += exp(-dot(p - c, p - c) * 34.0) * (0.45 + 0.3 * sin(t * 0.7 + fi * 2.0)); }
    vec2 cu = vec2(sin(t * 0.5) * 0.3 * a, 0.1 + 0.2 * sin(t * 0.83)), q = p - cu; s = step(0.0, q.x) * step(q.x, 0.13) * step(q.y, -q.x * 0.5) * step(-q.x * 1.15 - 0.17 + q.x * 0.6, q.y); v = min(v, 0.85);
  } else if (k == 20) {                           // la caisse : un ticket qui défile
    vec2 q = vec2(p.x + 0.08 * a, p.y); float w = 0.2, y = (q.y + t * 0.05) * 13.0, r = floor(y), in1 = step(abs(q.x), w); v = in1 * 0.22 + in1 * step(0.35, fract(y)) * step(abs(q.x + w * (1.0 - h1(r)) * 0.4), w * (0.3 + 0.5 * h1(r))) * 0.5;
    s = in1 * step(0.35, fract(y)) * step(w * 0.5, q.x) * step(q.x, w * 0.86) * step(0.5, h1(r + 3.0)); v = max(v, ring(abs(q.x) - w, 0.014) * 0.6);
  } else if (k == 21) {                           // le connecteur : deux blocs qui s'emboîtent, un message passe
    float e = 0.05 + 0.05 * sin(t * 0.7); float l1 = box(p - vec2(-0.21 * a - e, 0.06), vec2(0.14 * a, 0.2)), l2 = box(p - vec2(0.21 * a + e, 0.06), vec2(0.14 * a, 0.2)), n1 = box(p - vec2(-0.06 * a - e, 0.06), vec2(0.05 * a, 0.07));
    v = max(step(min(l1, n1), 0.0) * 0.75, step(l2, 0.0) * step(0.0, box(p - vec2(0.09 * a + e, 0.06), vec2(0.045 * a, 0.09))) * 0.45); s = max(ring(min(l1, n1), 0.018), step(length(p - vec2((fract(t * 0.25) - 0.5) * 0.8 * a, 0.06)), 0.035));
  } else {                                        // les tests : une grille de points qui passent au vert
    vec2 c = vec2(floor(9.0 * a / 1.4), 7.0), i = floor((p / vec2(a, 1.0) + 0.5) * c), f = fract((p / vec2(a, 1.0) + 0.5) * c) - 0.5; float o = i.x + (c.y - 1.0 - i.y) * c.x, n = c.x * c.y;
    float done = step(o, mod(t * 5.0, n * 1.25)); float dot1 = step(length(f * vec2(1.0, 0.9)), 0.3); v = dot1 * 0.4 * (1.0 - done); s = dot1 * done;
  }
  return clamp(vec2(v, s), 0.0, 1.0);
}
void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  int id = -1;
  for (int i = 0; i < ${N}; i++) { vec4 r = uTile[i]; if (px.x >= r.x && px.x < r.x + r.z && px.y >= r.y && px.y < r.y + r.w) { id = i; break; } }
  if (id < 0) { outC = vec4(0.0); return; }
  vec4 r = uTile[id];
  vec2 cells = max(vec2(1.0), floor(r.zw / uCell)), cs = r.zw / cells;
  vec2 q = (px - r.xy) / cs, c = floor(q), f = fract(q);
  vec2 uv = (c + 0.5) / cells;
  float a = r.z / r.w;
  vec2 p = vec2((uv.x - 0.5) * a, 0.5 - uv.y);
  // le pointeur écarte doucement le motif, comme l'herbe sous les pas
  vec2 m = (uPtr - (r.xy + uv * r.zw)) / r.w; float md = length(m);
  p += m * vec2(1.0, -1.0) * uHover[id] * exp(-md * md * 9.0) * 0.35;
  float t = uT * (1.0 + 0.0 * uHover[id]) + float(id) * 3.7;
  vec2 mo = motif(int(uKind[id] + 0.5), p, a, t);
  // le bas de la tuile se calme : c'est la place du texte
  float calm = smoothstep(0.98, 0.42, uv.y);
  float v = mo.x * mix(0.16, 1.0, calm), s = mo.y * mix(0.1, 1.0, calm);
  float lum = max(v * 0.92, s);
  float dn = h2(c + float(id) * 17.0) - 0.5;
  int lv = int(clamp(floor(lum * 10.0 + dn * 1.1), 0.0, 9.0));
  float gi = uIdx[lv];
  vec2 ac = vec2(mod(gi, ${ACOLS}.0), floor(gi / ${ACOLS}.0));
  vec2 g = (ac + f * 0.86 + 0.07) / vec2(${ACOLS}.0, ${AROWS}.0);
  float ink = textureLod(uAtlas, g, max(0.0, log2(48.0 / cs.y) - 0.6)).r;
  vec3 col = mix(uInk[id], uHi[id], smoothstep(0.25, 0.7, s));
  // un voile de la couleur du motif sous les glyphes : la forme se lit de loin, les caractères de près
  vec3 base = mix(uBg[id], col, lum * 0.34);
  outC = vec4(mix(base, col, min(1.0, ink * 1.25) * smoothstep(0.02, 0.2, lum)), 1.0);
}`

export function initToolbox(root: HTMLElement) {
  const grid = root.querySelector<HTMLElement>('.tb-grid')!
  let cv = root.querySelector<HTMLCanvasElement>('.tb-cv')!
  const box = cv.parentElement!
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  grid.innerHTML = TOOLS.map((t, i) => {
    const L = LOOK[t.name]
    return `<li${i < 4 ? ' class="big"' : ''} style="--fg:${L.fg};--bg:${L.bg}"><p><b>${esc(t.name)}</b><span class="u">${esc(t.use)}</span><span class="s" aria-hidden="true">${esc(t.short)}</span></p></li>`
  }).join('')
  const more = root.querySelector('.tb-more span'); if (more) more.textContent = TOOLS_MORE.join(', ') + '.'
  if (!canRender3D()) { cv.remove(); return }
  const lis = [...grid.children] as HTMLElement[]
  const lin = (h: string) => { const v = parseInt(h.slice(1), 16); return new THREE.Vector3((v >> 16) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255) } // couleurs telles quelles : pas de conversion à la sortie
  const L = TOOLS.map((t) => LOOK[t.name])
  const u = {
    uAtlas: { value: null as THREE.Texture | null }, uTile: { value: lis.map(() => new THREE.Vector4()) },
    uKind: { value: L.map((l) => l.k) }, uHover: { value: lis.map(() => 0) },
    uBg: { value: L.map((l) => lin(l.bg)) }, uInk: { value: L.map((l) => lin(l.ink)) }, uHi: { value: L.map((l) => lin(l.hi)) },
    uRes: { value: new THREE.Vector2() }, uCell: { value: new THREE.Vector2() }, uPtr: { value: new THREE.Vector2(-9999, -9999) },
    uT: { value: 0 }, uIdx: { value: [...RAMP].map(ai) },
  }
  let r: THREE.WebGLRenderer | null = null, quad: FullScreenQuad | null = null, visible = false, raf = 0, last = 0, dropT = 0, hov = -1, fonts = false

  function ensure() {
    if (r || !fonts) return
    try { r = new THREE.WebGLRenderer({ canvas: cv, antialias: false, alpha: true, powerPreference: 'low-power' }) } catch { cv.remove(); return }
    r.outputColorSpace = THREE.LinearSRGBColorSpace
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2))
    u.uAtlas.value = engineAtlas(48)
    quad = new FullScreenQuad(new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: FRAG, depthTest: false, depthWrite: false }))
    layout()
  }
  function layout() {
    if (!r) return
    const W = box.clientWidth, H = grid.offsetHeight, pr = r.getPixelRatio()
    r.setSize(W, H, false)
    cv.style.height = H + 'px'
    u.uRes.value.set(Math.floor(W * pr), Math.floor(H * pr))
    const cell = (W < 700 ? 6 : 7) * pr
    u.uCell.value.set(cell * 0.62, cell)
    lis.forEach((li, i) => {
      // bords calés au pixel : aucune ligne entre deux tuiles
      const x0 = Math.round(li.offsetLeft * pr), y0 = Math.round(li.offsetTop * pr), x1 = Math.round((li.offsetLeft + li.offsetWidth) * pr), y1 = Math.round((li.offsetTop + li.offsetHeight) * pr)
      u.uTile.value[i].set(x0, y0, x1 - x0, y1 - y0)
    })
    draw()
  }
  function draw() { if (!r || !quad) return; r.setRenderTarget(null); quad.render(r) }
  function loop(now: number) {
    raf = 0
    if (!visible || document.hidden || !r) return
    raf = requestAnimationFrame(loop)
    if (now - last < 1000 / 31) return // trente images par seconde suffisent à un motif lent
    const dt = Math.min(0.1, (now - last) / 1000); last = now
    u.uT.value += dt
    for (let i = 0; i < N; i++) u.uHover.value[i] += ((i === hov ? 1 : 0) - u.uHover.value[i]) * Math.min(1, dt * 6)
    draw()
  }
  const wake = () => { ensure(); if (reduced) draw(); else if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(loop) } }
  /** loin de la section depuis 20 s : le contexte est rendu, un canvas neuf attend le retour */
  function release() {
    if (!r) return
    cancelAnimationFrame(raf); raf = 0
    u.uAtlas.value?.dispose(); u.uAtlas.value = null
    ;(quad!.material as THREE.Material).dispose(); quad!.dispose(); quad = null
    r.dispose(); r.forceContextLoss(); r = null
    const fresh = cv.cloneNode(false) as HTMLCanvasElement
    cv.replaceWith(fresh); cv = fresh
  }
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) wake() }, { rootMargin: '120px 0px' }).observe(box)
  new IntersectionObserver(([en]) => { clearTimeout(dropT); if (!en.isIntersecting) dropT = window.setTimeout(release, 20000) }, { rootMargin: '150% 0px' }).observe(box)
  document.addEventListener('visibilitychange', () => { if (!document.hidden && visible) wake() })
  if (matchMedia('(hover: hover)').matches && !reduced) {
    grid.addEventListener('pointermove', (e) => {
      const b = grid.getBoundingClientRect(), pr = r?.getPixelRatio() ?? 1
      u.uPtr.value.set((e.clientX - b.left) * pr, (e.clientY - b.top) * pr)
      hov = lis.indexOf((e.target as HTMLElement).closest('li') as HTMLElement)
    }, { passive: true })
    grid.addEventListener('pointerleave', () => { hov = -1 })
  }
  let rt = 0
  new ResizeObserver(() => { clearTimeout(rt); rt = window.setTimeout(layout, 120) }).observe(grid)
  document.fonts.load('48px "Departure Mono"').catch(() => null).then(() => { fonts = true; if (visible) wake() })
}
