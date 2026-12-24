// Núcleo do kit de arte próprio — medidas reais do edifício + helpers de desenho.
// Prédio: OSM way 1049103516 (R. Barata Ribeiro, 502) + DATA.RIO 2013 (ALTURA 36,17 m).
import * as THREE from 'three';

export const BUILDING = {
  W: 45.2,            // frente ao longo da Rua Barata Ribeiro (m)
  D: 18.8,            // profundidade (m)
  GF: 4.3,            // altura do térreo comercial
  FLOORS: 11,         // pavimentos residenciais
  FH: 2.56,           // pé-direito (m)
  get Y_ROOF() { return this.GF + this.FLOORS * this.FH; }, // 32.46
  PARAPET: 1.1,
  H_TOTAL: 36.17,     // DATA.RIO ALTURA (m)
  FRONT_BAYS: 10,
  SIDE_BAYS: 4,
  get FRONT_BAY_W() { return this.W / this.FRONT_BAYS; },   // 4.52
  get SIDE_BAY_W() { return this.D / this.SIDE_BAYS; },     // 4.70
};

// Paleta quente "tiny-realista"
export const PAL = {
  wall: '#ead4ad',
  wallDark: '#d9bd90',
  wallLight: '#f4e4c6',
  trim: '#f7eedd',
  green: '#0f4a40',
  greenDeep: '#0b3831',
  greenLight: '#1c6a5a',
  terracotta: '#b5533a',
  terracottaDark: '#8f3f2d',
  cream: '#f4e6c8',
  concrete: '#c8bfae',
  glass: '#8aa7b6',
  sky: '#dfe9ed',
  backdropTop: '#e9eff1',
  backdropBottom: '#c9d6dc',
};

// PRNG determinístico (para a "arte" ser reproduzível)
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.round(w); c.height = Math.round(h);
  return c;
}

let _maxAniso = 8;
export function setMaxAniso(v) { _maxAniso = Math.max(1, Math.min(16, v || 8)); }

export function toTexture(canvas, { repeat = false, srgb = true, name = '' } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = _maxAniso;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.name = name;
  t.needsUpdate = true;
  return t;
}

// Ruído em padrão tileável (sutil) para dar "matéria" às paredes
export function noisePattern(seed = 1, size = 256, dark = 0.35) {
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const rnd = mulberry32(seed);
  for (let i = 0; i < size * size; i++) {
    const v = 128 + (rnd() - 0.5) * 255 * 0.55;
    img.data[i * 4] = v; img.data[i * 4 + 1] = v; img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = Math.floor(255 * dark * (0.4 + rnd() * 0.6));
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

export function addGrain(ctx, canvas, seed = 1, alpha = 0.35, composite = 'overlay') {
  const pat = ctx.createPattern(noisePattern(seed, 256, 1), 'repeat');
  ctx.save();
  ctx.globalCompositeOperation = composite;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = pat;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.restore();
}

// Manchas / umidade suaves (em coords de pixel)
export function softStain(ctx, x, y, rx, ry, color, alpha = 0.16) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, hexA(color, alpha));
  g.addColorStop(0.55, hexA(color, alpha * 0.55));
  g.addColorStop(1, hexA(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function hexA(hex, a) {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
}

// Pintor de fachada: trabalha em METROS (x para direita, y para CIMA, origem embaixo-esquerda)
export class Painter {
  constructor(ctx, wM, hM, ppm) {
    this.ctx = ctx;
    this.wM = wM; this.hM = hM; this.ppm = ppm;
    this.wpx = Math.round(wM * ppm); this.hpx = Math.round(hM * ppm);
  }
  X(m) { return m * this.ppm; }
  Y(m) { return this.hpx - m * this.ppm; }
  rect(x, yB, w, h, fill) {
    const { ctx, ppm, hpx } = this;
    ctx.fillStyle = fill;
    ctx.fillRect(x * ppm, hpx - (yB + h) * ppm, w * ppm, h * ppm);
  }
  stroke(x, yB, w, h, color, lw = 0.03) {
    const { ctx, ppm, hpx } = this;
    ctx.strokeStyle = color; ctx.lineWidth = lw * ppm;
    ctx.strokeRect(x * ppm, hpx - (yB + h) * ppm, w * ppm, h * ppm);
  }
  line(x1, y1, x2, y2, color, lw = 0.03) {
    const { ctx, ppm } = this;
    ctx.strokeStyle = color; ctx.lineWidth = lw * ppm; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(this.X(x1), this.Y(y1)); ctx.lineTo(this.X(x2), this.Y(y2)); ctx.stroke();
  }
  gradY(yTop, yBottom, stops) {
    const { ctx } = this;
    const g = ctx.createLinearGradient(0, this.Y(yTop), 0, this.Y(yBottom));
    for (const [o, c] of stops) g.addColorStop(o, c);
    return g;
  }
  text(str, xM, yBaseM, sizeM, color, o = {}) {
    const { ctx, ppm, hpx } = this;
    const px = sizeM * ppm;
    ctx.save();
    ctx.font = `${o.weight || 800} ${px}px ${o.family || "'DejaVu Sans', Arial, sans-serif"}`;
    ctx.fillStyle = color;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = 'alphabetic';
    if (o.spacing != null) ctx.letterSpacing = `${o.spacing * ppm}px`;
    if (o.shadow) { ctx.shadowColor = o.shadow; ctx.shadowBlur = (o.shadowBlur || 0.04) * ppm; ctx.shadowOffsetY = (o.shadowY || 0.02) * ppm; }
    ctx.fillText(str, xM * ppm, hpx - yBaseM * ppm);
    ctx.restore();
  }
  // Clip em retângulo de metros com callback
  clipRect(x, yB, w, h, fn) {
    const { ctx } = this;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x * this.ppm, this.hpx - (yB + h) * this.ppm, w * this.ppm, h * this.ppm);
    ctx.clip();
    fn();
    ctx.restore();
  }
}

// ---- Helpers de "vidro" arquitetônico -------------------------------------
// Desenha um vidro com reflexo de céu, cortina e/ou interior aceso.
// variant: 'day' | 'lit' | 'curtain' | 'blind' | 'dark' | 'tv'
export function drawGlass(p, x, y, w, h, variant, rnd) {
  const ctx = p.ctx;
  p.clipRect(x, y, w, h, () => {
    // Base
    let g = p.gradY(y + h, y, [
      [0, '#a9c2cf'], [0.35, '#7e9aa9'], [0.75, '#50646e'], [1, '#34444c'],
    ]);
    p.rect(x, y, w, h, g);

    // Céu refletido (faixa superior mais clara)
    g = p.gradY(y + h, y + h * 0.45, [[0, 'rgba(232,242,246,0.55)'], [1, 'rgba(232,242,246,0)']]);
    p.rect(x, y + h * 0.45, w, h * 0.55, g);

    if (variant === 'lit') {
      // Interior quente: gradiente âmbar + móveis/silhuetas
      g = p.gradY(y + h, y, [[0, '#f6d592'], [0.45, '#e0a960'], [0.8, '#9c6c3c'], [1, '#5d4127']]);
      p.rect(x, y, w, h, g);
      // Luminária de teto
      softStain(ctx, p.X(x + w * 0.55), p.Y(y + h * 0.9), w * 0.34 * p.ppm, w * 0.26 * p.ppm, '#fff3c4', 0.85);
      // Silhueta de móvel/estante
      p.rect(x + w * 0.08, y, w * 0.85, h * 0.3, 'rgba(70,42,22,0.38)');
      p.rect(x + w * 0.55, y, w * 0.06, h * 0.3, 'rgba(40,25,12,0.45)');
      // Cortina leve nas laterais
      drawCurtains(p, x, y, w, h, rnd, variant === 'lit' ? 0.28 : 0.2, 'rgba(244,232,204,0.72)');
    } else if (variant === 'curtain') {
      // Cortina de renda/voil fechada (deixa passar luz)
      g = p.gradY(y + h, y, [[0, '#f3ead8'], [0.5, '#e6d8c0'], [1, '#c4b094']]);
      p.rect(x, y, w, h, g);
      // Pregueado vertical
      const folds = 12;
      for (let i = 0; i < folds; i++) {
        const t = i / folds;
        const shade = i % 2 === 0 ? 'rgba(255,255,255,0.20)' : 'rgba(90,72,50,0.16)';
        p.rect(x + w * t, y, w / folds, h, shade);
      }
      // Barra de cortina
      p.rect(x, y + h * 0.93, w, h * 0.05, 'rgba(60,48,35,0.55)');
    } else if (variant === 'blind') {
      // Persiana com ripas (meio aberta embaixo)
      g = p.gradY(y + h, y, [[0, '#d8c8aa'], [1, '#a58f70']]);
      p.rect(x, y + h * 0.18, w, h * 0.82, g);
      const slats = 12;
      for (let i = 0; i < slats; i++) {
        const yy = y + h * 0.18 + (h * 0.82) * (i / slats);
        p.rect(x, yy, w, 0.022, 'rgba(255,255,255,0.22)');
        p.rect(x, yy - 0.03, w, 0.03, 'rgba(40,30,20,0.24)');
      }
      // Vão de baixo escuro
      p.rect(x, y, w, h * 0.18, 'rgba(25,30,34,0.6)');
    } else if (variant === 'tv') {
      g = p.gradY(y + h, y, [[0, '#4f5c68'], [0.5, '#2f3b45'], [1, '#1d272e']]);
      p.rect(x, y, w, h, g);
      softStain(ctx, p.X(x + w * 0.62), p.Y(y + h * 0.38), w * 0.42 * p.ppm, h * 0.3 * p.ppm, '#79b8d6', 0.55);
      // Corte de móvel
      p.rect(x, y, w, h * 0.2, 'rgba(10,14,18,0.6)');
    } else if (variant === 'dark') {
      g = p.gradY(y + h, y, [[0, '#5d737f'], [0.4, '#344750'], [1, '#1a262d']]);
      p.rect(x, y, w, h, g);
      drawCurtains(p, x, y, w, h, rnd, 0.18, 'rgba(227,214,190,0.6)');
    } else {
      // 'day' — reflexivo, cortina parcial
      drawCurtains(p, x, y, w, h, rnd, 0.25, 'rgba(248,241,228,0.65)');
    }

    // Reflexo diagonal de vidro (sempre)
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const rx1 = x + w * 0.15, rx2 = x + w * 0.55;
    ctx.fillStyle = 'rgba(230,242,248,0.20)';
    ctx.beginPath();
    ctx.moveTo(p.X(rx1), p.Y(y + h)); ctx.lineTo(p.X(rx1 + w * 0.18), p.Y(y + h));
    ctx.lineTo(p.X(rx1 + w * 0.18 - h * 0.35), p.Y(y)); ctx.lineTo(p.X(rx1 - h * 0.35), p.Y(y));
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(230,242,248,0.10)';
    ctx.beginPath();
    ctx.moveTo(p.X(rx2), p.Y(y + h)); ctx.lineTo(p.X(rx2 + w * 0.08), p.Y(y + h));
    ctx.lineTo(p.X(rx2 + w * 0.08 - h * 0.35), p.Y(y)); ctx.lineTo(p.X(rx2 - h * 0.35), p.Y(y));
    ctx.closePath(); ctx.fill();
    ctx.restore();

    // Sombra de verga (topo do vão)
    g = p.gradY(y + h, y + h * 0.78, [[0, 'rgba(10,12,14,0.55)'], [1, 'rgba(10,12,14,0)']]);
    p.rect(x, y + h * 0.78, w, h * 0.22, g);
    // Sombra lateral esquerda
    g = ctx.createLinearGradient(p.X(x), 0, p.X(x + w * 0.16), 0);
    g.addColorStop(0, 'rgba(10,12,14,0.35)'); g.addColorStop(1, 'rgba(10,12,14,0)');
    p.rect(x, y, w * 0.16, h, g);
  });
}

function drawCurtains(p, x, y, w, h, rnd, frac, color) {
  const left = frac * (0.7 + rnd() * 0.9);
  const right = frac * (0.7 + rnd() * 0.9);
  p.rect(x, y, w * left, h, color);
  p.rect(x + w * (1 - right), y, w * right, h, color);
  // Pregas
  const nL = 5, nR = 5;
  for (let i = 0; i < nL; i++) p.rect(x + w * left * (i / nL), y, w * left / nL * 0.45, h, 'rgba(90,75,55,0.12)');
  for (let i = 0; i < nR; i++) p.rect(x + w * (1 - right) + w * right * (i / nR), y, w * right / nR * 0.45, h, 'rgba(90,75,55,0.12)');
  // Barra
  p.rect(x, y + h * 0.94, w, 0.05, 'rgba(75,60,45,0.5)');
}
