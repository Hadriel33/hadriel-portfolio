// Le gluant : une vraie matière brillante, dessinée en WebGL brut (moteur repris de la version B).
// Un champ de distance signée (SDF) plein écran : chaque forme (rectangle arrondi, goutte, fil) est une distance
// en pixels, fusionnée aux autres par un minimum lissé. Deux formes proches se tendent un pont, comme du miel.
// Le relief vient du gradient de la distance (normale) : reflet spéculaire net, reflet large, bord plus sombre,
// ombre portée en option. Rien n'est alloué à chaque image.
//
// Deux usages :
//  - initGoo(canvas) : la transition d'entrée dans un projet (la carte gonfle, la matière jaillit, engloutit
//    l'écran, puis se retire en coulures). API : play({ from, bg, acc, onCovered, onDone }) et busy().
//  - new Goo(canvas) : un calque libre (la flaque et les ponts sous la matrice, dans main.ts).
// Sans WebGL ou en mouvement réduit : pas de matière, la page s'ouvre directement.
// ?slow=N dans l'adresse ralentit la transition N fois (pour la vérifier image par image).

const MAXP = 28
const MAXH = 6

const VERT = `attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }`

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform vec4 uP[${MAXP}];   // centre x, y, demi-largeur, demi-hauteur (pixels écran, y vers le bas)
uniform vec3 uR[${MAXP}];   // rayon d'arrondi, lissage propre (0 = global), inutilisé
uniform vec3 uC[${MAXP}];   // couleur (linéaire)
uniform int uN;
uniform vec4 uH[${MAXH}];   // trous : là où le DOM doit rester lisible (intérieur d'un bouton survolé)
uniform float uHR[${MAXH}];
uniform int uHN;
uniform float uK;           // lissage global de la fusion, en pixels
uniform float uTime;
uniform float uWobble;      // vie de la matière (0 en mouvement réduit)
uniform float uShadow;      // ombre portée sous la matière (calque du dessous)
uniform float uOpacity;

float sdBox(vec2 p, vec2 b, float r){
  r = min(r, min(b.x, b.y));
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

// Distance au champ et couleur fusionnée.
float field(vec2 p, out vec3 col){
  float d = 1e5;
  col = vec3(0.0);
  for (int i = 0; i < ${MAXP}; i++) {
    if (i >= uN) break;
    float di = sdBox(p - uP[i].xy, uP[i].zw, uR[i].x);
    float k = uR[i].y > 0.0 ? uR[i].y : uK;
    float h = clamp(0.5 + 0.5 * (d - di) / k, 0.0, 1.0);
    d = mix(d, di, h) - k * h * (1.0 - h);
    col = mix(col, uC[i], h);
  }
  for (int j = 0; j < ${MAXH}; j++) {
    if (j >= uHN) break;
    float dh = sdBox(p - uH[j].xy, uH[j].zw, uHR[j]);
    d = max(d, -dh);
  }
  // La matière respire : une ondulation lente de 1 à 2 pixels sur le bord, jamais assez pour gêner la lecture.
  d += uWobble * (sin(p.x * 0.021 + uTime * 1.3) + sin(p.y * 0.017 - uTime * 1.1)) * 0.9;
  return d;
}

void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec3 col;
  float d = field(p, col);
  float px = 1.0;

  // Ombre portée (seulement sur le calque du dessous) : la matière flotte au-dessus du monde.
  float sh = 0.0;
  if (uShadow > 0.0 && d > -1.0) {
    vec3 c2;
    float ds = field(p - vec2(0.0, 14.0), c2);
    sh = (1.0 - smoothstep(-10.0, 34.0, ds)) * 0.55 * uShadow;
  }
  if (d > px && sh <= 0.001) discard;

  // Relief : la normale suit le gradient de la distance ; plat au centre, bombé près du bord (profil de goutte).
  vec3 cx; vec3 cy;
  float dx = field(p + vec2(1.5, 0.0), cx) - d;
  float dy = field(p + vec2(0.0, 1.5), cy) - d;
  vec2 g = vec2(dx, dy) / 1.5;
  float T = 26.0;                         // épaisseur apparente de la matière (pixels)
  float s = clamp(-d / T, 0.0, 1.0);      // 0 au bord, 1 au cœur
  float slope = pow(1.0 - s, 2.0) * 2.2;
  vec3 n = normalize(vec3(-g * slope, 1.0));
  // y écran vers le bas : la lampe en haut à gauche a une composante y négative
  vec3 L = normalize(vec3(-0.45, -0.65, 0.62));
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 H = normalize(L + V);
  float diff = clamp(dot(n, L), 0.0, 1.0);
  float spec = pow(clamp(dot(n, H), 0.0, 1.0), 90.0) * 1.35;
  float broad = pow(clamp(dot(n, H), 0.0, 1.0), 12.0) * 0.22;
  float rim = 1.0 - s;
  vec3 base = col * (0.55 + 0.55 * diff) * (1.0 - rim * 0.35);
  // reflet de l'environnement : un ciel nuit en bas, plus clair en haut de chaque goutte
  base += col * max(0.0, -n.y) * 0.25;
  // volume des grandes nappes (transition) : plus sombre en bas, un reflet large qui glisse lentement en diagonale
  base *= 1.06 - 0.16 * (p.y / uRes.y);
  float band = sin((p.x * 0.7 + p.y) * 0.0035 - uTime * 0.5);
  base += col * smoothstep(0.75, 1.0, band) * 0.14 * s;
  vec3 c = base + vec3(spec + broad);
  // passage linéaire -> sRGB approché
  c = pow(max(c, 0.0), vec3(1.0 / 2.2));

  float a = clamp(0.5 - d / px, 0.0, 1.0) * uOpacity;
  // l'ombre se compose sous la matière
  float aOut = a + sh * (1.0 - a);
  vec3 cOut = c * a;                       // prémultiplié ; l'ombre est noire
  gl_FragColor = vec4(cOut, aOut);
}`

/** Couleur hex vers RGB linéaire (le shader travaille en linéaire, comme le cerveau de Biped). */
export function lin(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16)
  const f = (v: number) => Math.pow(v / 255, 2.2)
  return [f((n >> 16) & 255), f((n >> 8) & 255), f(n & 255)]
}

export class Goo {
  readonly canvas: HTMLCanvasElement
  private gl: WebGLRenderingContext | null
  private u: Record<string, WebGLUniformLocation | null> = {}
  private P = new Float32Array(MAXP * 4)
  private R = new Float32Array(MAXP * 3)
  private C = new Float32Array(MAXP * 3)
  private Hh = new Float32Array(MAXH * 4)
  private HR = new Float32Array(MAXH)
  private n = 0
  private hn = 0
  private dpr = 1
  private cleared = false
  k = 36
  shadow = 0
  wobble = 1
  opacity = 1

  constructor(canvas: HTMLCanvasElement, maxDpr = 1.5) {
    this.canvas = canvas
    const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false })
    this.gl = gl
    this.dpr = Math.min(devicePixelRatio || 1, maxDpr)
    if (!gl) return
    const sh = (t: number, src: string) => { const s = gl.createShader(t)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s)); return s }
    const pr = gl.createProgram()!
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT))
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(pr)
    gl.useProgram(pr)
    const b = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, b)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(pr, 'a')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    for (const k of ['uRes', 'uP', 'uR', 'uC', 'uN', 'uH', 'uHR', 'uHN', 'uK', 'uTime', 'uWobble', 'uShadow', 'uOpacity']) this.u[k] = gl.getUniformLocation(pr, k)
    gl.clearColor(0, 0, 0, 0)
    this.resize()
  }

  get ok() { return !!this.gl }

  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight
    this.canvas.width = Math.round(w * this.dpr)
    this.canvas.height = Math.round(h * this.dpr)
    this.gl?.viewport(0, 0, this.canvas.width, this.canvas.height)
  }

  begin() { this.n = 0; this.hn = 0 }

  /** Rectangle arrondi (ou goutte si hx = hy = r), coordonnées CSS. k : lissage propre (0 = global). */
  add(cx: number, cy: number, hx: number, hy: number, r: number, c: [number, number, number], k = 0) {
    if (this.n >= MAXP || hx <= 0 || hy <= 0) return
    const i = this.n++, d = this.dpr
    this.P[i * 4] = cx * d; this.P[i * 4 + 1] = cy * d; this.P[i * 4 + 2] = hx * d; this.P[i * 4 + 3] = hy * d
    this.R[i * 3] = r * d; this.R[i * 3 + 1] = k * d
    this.C[i * 3] = c[0]; this.C[i * 3 + 1] = c[1]; this.C[i * 3 + 2] = c[2]
  }
  drop(x: number, y: number, r: number, c: [number, number, number], k = 0) { this.add(x, y, r, r, r, c, k) }

  hole(cx: number, cy: number, hx: number, hy: number, r: number) {
    if (this.hn >= MAXH) return
    const i = this.hn++, d = this.dpr
    this.Hh[i * 4] = cx * d; this.Hh[i * 4 + 1] = cy * d; this.Hh[i * 4 + 2] = hx * d; this.Hh[i * 4 + 3] = hy * d
    this.HR[i] = r * d
  }

  get count() { return this.n }

  draw(time: number) {
    const gl = this.gl
    if (!gl) return
    if (this.n === 0) {
      if (!this.cleared) { gl.clear(gl.COLOR_BUFFER_BIT); this.cleared = true }
      return
    }
    this.cleared = false
    const u = this.u
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform2f(u.uRes, this.canvas.width, this.canvas.height)
    gl.uniform4fv(u.uP, this.P)
    gl.uniform3fv(u.uR, this.R)
    gl.uniform3fv(u.uC, this.C)
    gl.uniform1i(u.uN, this.n)
    gl.uniform4fv(u.uH, this.Hh)
    gl.uniform1fv(u.uHR, this.HR)
    gl.uniform1i(u.uHN, this.hn)
    gl.uniform1f(u.uK, this.k * this.dpr)
    gl.uniform1f(u.uTime, time)
    gl.uniform1f(u.uWobble, this.wobble * this.dpr)
    gl.uniform1f(u.uShadow, this.shadow)
    gl.uniform1f(u.uOpacity, this.opacity)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}


// ---------- la transition ----------
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ss = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t) }
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const SLOW = Math.max(1, Number(new URLSearchParams(location.search).get('slow')) || 1)

type Rect = { x: number; y: number; w: number; h: number }
type Opts = { from?: DOMRect | null; bg: string; acc: string; onCovered: () => void; onDone?: () => void }

// coulures du retrait : positions, largeurs et retards fixés une fois (pas d'aléatoire par image)
const DRIPS = Array.from({ length: 11 }, (_, k) => ({ x: (k + 0.3 + ((k * 37) % 10) / 25) / 11, w: 12 + ((k * 53) % 7) * 4, lag: 0.05 + ((k * 29) % 9) / 32 }))
const MAXLAG = Math.max(...DRIPS.map((d) => d.lag)) + 0.12

export function initGoo(canvas: HTMLCanvasElement) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const goo = new Goo(canvas)
  goo.k = 22
  goo.wobble = reduced ? 0 : 1
  addEventListener('resize', () => goo.resize())
  let busy = false

  /** cover : la carte gonfle, des gouttes jaillissent de ses bords et la nappe couvre l'écran.
   *  drain : la nappe se retire vers le bas en laissant des coulures, puis des gouttes qui se détachent. */
  function shape(kind: 'cover' | 'drain', raw: number, c: [number, number, number], r: Rect) {
    const W = innerWidth, H = innerHeight
    if (kind === 'cover') {
      const e = raw
      const rcx = r.x + r.w / 2, rcy = r.y + r.h / 2, hx0 = r.w / 2, hy0 = r.h / 2
      const M = Math.max(W, H)
      const g3 = ease(ss((e - 0.42) / 0.58))
      const inf = 6 + ss(e / 0.3) * 18
      goo.add(lerp(rcx, W / 2, g3), lerp(rcy, H / 2, g3), lerp(hx0 + inf, W / 2 + 340, g3), lerp(hy0 + inf, H / 2 + 340, g3), lerp(24, 340, g3), c, 80)
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * Math.PI * 2 + 0.35 + (k % 2) * 0.2
        const ek = ss((e - 0.08 - (k % 3) * 0.05) / 0.62)
        if (ek <= 0) continue
        const ca = Math.cos(a), sa = Math.sin(a)
        const bx = rcx + ca * hx0 * 0.95, by = rcy + sa * hy0 * 0.95
        const dist = ek * M * (0.28 + (k % 4) * 0.06)
        goo.drop(bx + ca * dist, by + sa * dist, 10 + ek * ek * M * 0.26 + ek * 30, c, 60)
      }
      // au début, la matière borde la carte sans la couvrir : le trou se referme peu à peu
      const hole = 1 - ss(e / 0.34)
      if (hole > 0.01) goo.hole(rcx, rcy, hx0 * hole, hy0 * hole, 20 * hole)
    } else {
      const e = raw * (1 + MAXLAG)
      const Y = (t: number) => -60 + Math.pow(clamp(t, 0, 1.6), 1.6) * (H + 260)
      const y = Y(e)
      goo.add(W / 2, (y + H + 700) / 2, W / 2 + 80, (H + 700 - y) / 2, 0, c, 40)
      for (const d of DRIPS) {
        const top = Y(e - d.lag)
        const x = d.x * W
        if (y - top > 2) goo.add(x, (top + y + 40) / 2, d.w, (y + 40 - top) / 2, d.w, c, 26)
        const dropY = Y(e - d.lag - 0.1) - d.w * 1.2
        if (d.w > 18 && e - d.lag > 0.12 && dropY < y - d.w) goo.drop(x, dropY, d.w * 0.62, c, 14)
      }
    }
  }

  function phase(kind: 'cover' | 'drain', dur: number, c: [number, number, number], r: Rect) {
    return new Promise<void>((res) => {
      const t0 = performance.now()
      const tick = (now: number) => {
        const raw = clamp((now - t0) / (dur * SLOW))
        goo.begin()
        shape(kind, raw, c, r)
        goo.draw(now / 1000)
        if (raw >= 1) res()
        else requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    })
  }

  async function play(o: Opts) {
    if (busy) return
    if (reduced || !goo.ok) { o.onCovered(); o.onDone?.(); return }
    busy = true
    canvas.classList.add('on')
    goo.resize()
    const W = innerWidth, H = innerHeight
    const f = o.from
    const r: Rect = f && f.width > 0 ? { x: f.left, y: f.top, w: f.width, h: f.height } : { x: W / 2 - 150, y: H / 2 - 200, w: 300, h: 400 }
    const c = lin(o.acc)
    await phase('cover', 720, c, r)
    o.onCovered()
    await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)))
    await phase('drain', 1150, c, r)
    goo.begin(); goo.draw(0)
    canvas.classList.remove('on')
    busy = false
    o.onDone?.()
  }
  return { play, busy: () => busy }
}
