// Vizinhos do diorama: Padaria Estrela (casinha baixa) e Edifício Coral com boteco.
// Texturas pintadas em canvas + volumes 3D próprios (telhado cerâmico, varandas, ACs).
import * as THREE from 'three';
import { Painter, makeCanvas, toTexture, addGrain, softStain, mulberry32, drawGlass, PAL } from './kit-core.js';
import { hipRoof, quadFacadeFront } from './kit-hero-3d.js';

export const PAD = { x0: -14.5, w: 13.6, z0: 0.15, d: 13.6, h: 7.6 };
export const BOT = { x0: 52.2, w: 17.4, z0: 0.2, d: 16.2, h: 9.72, gf: 3.8, fh: 2.85 };
export const BOT_BAY_W = BOT.w / 5;
export const BOT_AC = [
  { bay: 0, floor: 0 }, { bay: 2, floor: 1 }, { bay: 4, floor: 0 },
];

// ---------- utilitários de pintura ----------
function azulejo(p, x, yB, w, h, tile = 0.17, seed = 1, base = '#f3ecdb') {
  const ctx = p.ctx, ppm = p.ppm;
  p.rect(x, yB, w, h, base);
  ctx.save();
  ctx.beginPath(); ctx.rect(x * ppm, p.hpx - (yB + h) * ppm, w * ppm, h * ppm); ctx.clip();
  const rnd = mulberry32(seed);
  const nx = Math.ceil(w / tile) + 2, ny = Math.ceil(h / tile) + 2;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const tx = x + i * tile, ty = yB + j * tile;
    p.rect(tx, ty, tile, tile, rnd() > 0.5 ? 'rgba(255,255,255,0.26)' : 'rgba(110,140,145,0.10)');
    const m = rnd();
    ctx.save();
    ctx.translate(p.X(tx + tile / 2), p.Y(ty + tile / 2));
    if (m > 0.74) {
      ctx.fillStyle = 'rgba(42,100,132,0.52)';
      const r = tile * ppm * 0.25;
      ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r, 0); ctx.lineTo(0, r); ctx.lineTo(-r, 0); ctx.closePath(); ctx.fill();
    } else if (m > 0.52) {
      ctx.strokeStyle = 'rgba(42,100,132,0.40)'; ctx.lineWidth = 0.015 * ppm;
      ctx.beginPath(); ctx.arc(0, 0, tile * ppm * 0.25, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(70,100,105,0.34)'; ctx.lineWidth = Math.max(1, 0.012 * ppm);
    ctx.strokeRect(p.X(tx), p.Y(ty + tile), tile * ppm, tile * ppm);
  }
  ctx.fillStyle = p.gradY(yB + h, yB, [[0, 'rgba(255,255,255,0.16)'], [0.4, 'rgba(255,255,255,0)'], [1, 'rgba(40,60,60,0.16)']]);
  ctx.fillRect(x * ppm, p.Y(yB + h), w * ppm, h * ppm);
  for (let k = 0; k < 6; k++) softStain(ctx, p.X(x + rnd() * w), p.Y(yB + rnd() * h), (0.2 + rnd() * 0.5) * ppm, (0.1 + rnd() * 0.3) * ppm, '#5d5646', 0.16);
  ctx.restore();
}

function star(ctx, cx, cy, R, r, color, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot + (i * Math.PI) / 5, rr = i % 2 ? r : R;
    const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
}

function glassSheen(p, x, yB, w, h, strength = 0.18) {
  const ctx = p.ctx;
  p.clipRect(x, yB, w, h, () => {
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = `rgba(205,228,238,${strength})`;
    ctx.beginPath();
    ctx.moveTo(p.X(x + w * 0.08), p.Y(yB + h)); ctx.lineTo(p.X(x + w * 0.25), p.Y(yB + h));
    ctx.lineTo(p.X(x + w * 0.08), p.Y(yB)); ctx.lineTo(p.X(x - w * 0.09), p.Y(yB));
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = `rgba(205,228,238,${strength * 0.5})`;
    ctx.beginPath();
    ctx.moveTo(p.X(x + w * 0.68), p.Y(yB + h)); ctx.lineTo(p.X(x + w * 0.76), p.Y(yB + h));
    ctx.lineTo(p.X(x + w * 0.72), p.Y(yB)); ctx.lineTo(p.X(x + w * 0.64), p.Y(yB));
    ctx.closePath(); ctx.fill();
    ctx.restore();
    p.rect(x, yB + h * 0.86, w, h * 0.14, p.gradY(yB + h, yB + h * 0.86, [[0, 'rgba(15,10,8,0.42)'], [1, 'rgba(15,10,8,0)']]));
  });
}

// Janela / porta-balcão genérica dos vizinhos (com venezianas, floreira, varanda e varal)
function neighborWindow(p, cx, yB, w, h, o) {
  const ctx = p.ctx;
  const x = cx - w / 2;
  const frame = o.frame || '#f7eedd';
  const variant = o.variant || 'day';
  const seed = o.seed || 1;
  p.rect(x - 0.16, yB + h + 0.14, w + 0.32, 0.12, 'rgba(50,35,22,0.12)');
  p.rect(x - 0.11, yB - 0.1, w + 0.22, h + 0.2, frame);
  p.rect(x - 0.11, yB + h + 0.04, w + 0.22, 0.06, 'rgba(255,255,255,0.5)');
  p.rect(x - 0.11, yB - 0.1, w + 0.22, 0.05, 'rgba(70,50,32,0.3)');
  p.rect(x, yB, w, h, '#222a2f');
  drawGlass(p, x + 0.03, yB + 0.03, w - 0.06, h - 0.06, variant, mulberry32(seed));
  const fr = o.mullion || frame;
  const leaves = o.leaves || 2;
  for (let i = 1; i < leaves; i++) p.rect(x + (w * i) / leaves - 0.026, yB, 0.052, h, fr);
  p.rect(x, yB + h * 0.72, w, 0.045, fr);
  p.rect(x - 0.16, yB - 0.09, w + 0.32, 0.075, o.sill || frame);
  p.rect(x - 0.14, yB - 0.125, w + 0.28, 0.045, 'rgba(60,42,28,0.35)');
  const g = p.gradY(yB - 0.125, yB - 0.7, [[0, 'rgba(70,55,38,0.16)'], [1, 'rgba(70,55,38,0)']]);
  p.rect(x + 0.04, yB - 0.7, 0.26, 0.58, g); p.rect(x + w - 0.3, yB - 0.72, 0.28, 0.6, g);
  if (o.shutter) {
    const sw = 0.34, col = o.shutter;
    for (const s of [-1, 1]) {
      const sx = s < 0 ? x - 0.11 - sw - 0.02 : x + w + 0.11 + 0.02;
      p.rect(sx, yB - 0.06, sw, h + 0.12, col);
      p.rect(sx, yB - 0.06, sw, 0.05, 'rgba(255,255,255,0.25)');
      p.rect(sx, yB - 0.06, 0.04, h + 0.12, 'rgba(255,255,255,0.18)');
      p.rect(sx + sw - 0.04, yB - 0.06, 0.04, h + 0.12, 'rgba(0,0,0,0.25)');
      for (let yy = yB + 0.05; yy < yB + h; yy += 0.085) p.rect(sx + 0.035, yy, sw - 0.07, 0.026, 'rgba(15,30,22,0.35)');
    }
  }
  if (o.flower) {
    p.rect(x - 0.08, yB - 0.3, w + 0.16, 0.2, '#6f4a2c');
    p.rect(x - 0.08, yB - 0.12, w + 0.16, 0.035, 'rgba(255,220,170,0.35)');
    const r = mulberry32(seed + 9);
    for (let i = 0; i < Math.floor(w * 16); i++) {
      const fx = x + r() * w, fy = yB - 0.32 + r() * 0.26;
      ctx.fillStyle = r() > 0.5 ? '#4f8045' : '#3c6a3b';
      ctx.beginPath(); ctx.arc(p.X(fx), p.Y(fy), (0.05 + r() * 0.04) * p.ppm, 0, Math.PI * 2); ctx.fill();
      if (r() > 0.55) {
        ctx.fillStyle = r() > 0.5 ? '#e0484e' : '#f2a7b8';
        ctx.beginPath(); ctx.arc(p.X(fx + (r() - 0.5) * 0.1), p.Y(fy + 0.06), 0.034 * p.ppm, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  if (o.balcony) {
    p.rect(x - 0.55, yB - 0.16, w + 1.1, 0.13, '#d2c8b5');
    p.rect(x - 0.55, yB - 0.035, w + 1.1, 0.045, 'rgba(255,255,255,0.6)');
    p.rect(x - 0.55, yB - 0.2, w + 1.1, 0.05, 'rgba(40,28,18,0.45)');
    const railTop = yB + 0.86;
    ctx.strokeStyle = '#2b3330';
    ctx.lineWidth = 0.022 * p.ppm;
    ctx.beginPath(); ctx.moveTo(p.X(x - 0.5), p.Y(railTop)); ctx.lineTo(p.X(x + w + 0.5), p.Y(railTop)); ctx.stroke();
    ctx.lineWidth = 0.016 * p.ppm;
    for (let bx = x - 0.46; bx <= x + w + 0.48; bx += 0.105) {
      ctx.beginPath(); ctx.moveTo(p.X(bx), p.Y(yB - 0.03)); ctx.lineTo(p.X(bx), p.Y(railTop)); ctx.stroke();
    }
    // roupas no varal da varanda
    if (o.laundry) {
      for (let i = 0; i < o.laundry.length; i++) {
        const lw = 0.26, lh = 0.4 + (i % 2) * 0.14;
        const lx = x - 0.25 + i * 0.62;
        const top = railTop + 0.02, bot = top - lh;
        ctx.fillStyle = o.laundry[i];
        ctx.beginPath();
        ctx.moveTo(p.X(lx), p.Y(top)); ctx.lineTo(p.X(lx + lw), p.Y(top));
        ctx.lineTo(p.X(lx + lw * 0.96), p.Y(bot + 0.08)); ctx.quadraticCurveTo(p.X(lx + lw * 0.5), p.Y(bot - 0.03), p.X(lx + lw * 0.04), p.Y(bot + 0.08));
        ctx.closePath(); ctx.fill();
        p.rect(lx + lw * 0.72, bot + 0.06, lw * 0.14, lh * 0.84, 'rgba(0,0,0,0.13)');
        p.rect(lx + 0.02, top - 0.025, lw - 0.04, 0.03, 'rgba(0,0,0,0.22)');
      }
    }
    // vaso com planta
    const px = x + w + 0.28, py = yB - 0.02;
    p.rect(px - 0.1, py, 0.2, 0.2, '#b25a3f');
    for (let k = 0; k < 6; k++) {
      ctx.fillStyle = k % 2 ? '#3f7a48' : '#5c9460';
      ctx.beginPath(); ctx.arc(p.X(px + Math.cos(k * 1.1) * 0.12), p.Y(py + 0.24 + k * 0.05), 0.085 * p.ppm, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// ---------- PADARIA ESTRELA ----------
function bakeryInterior(p, x, yB, w, h, seed) {
  const ctx = p.ctx, ppm = p.ppm, rnd = mulberry32(seed);
  p.clipRect(x, yB, w, h, () => {
    p.rect(x, yB, w, h, p.gradY(yB + h, yB, [[0, '#fff1cd'], [0.3, '#f7d79c'], [0.62, '#dc9d5e'], [1, '#9c673b']]));
    p.rect(x, yB + h * 0.15, w, h * 0.62, 'rgba(250,236,204,0.55)');
    p.rect(x, yB + h * 0.86, w, h * 0.14, '#f8e6bd');
    const lamps = Math.max(2, Math.round(w / 1.1));
    for (let i = 0; i < lamps; i++) {
      const lx = x + w * (i + 0.5) / lamps, ly = yB + h * 0.86;
      p.rect(lx - 0.012, ly - 0.16, 0.024, 0.16, 'rgba(70,50,30,0.7)');
      softStain(ctx, p.X(lx), p.Y(ly - 0.2), 0.42 * ppm, 0.3 * ppm, '#fff5cf', 0.9);
      ctx.fillStyle = '#3c3226';
      ctx.beginPath(); ctx.moveTo(p.X(lx - 0.13), p.Y(ly - 0.16)); ctx.quadraticCurveTo(p.X(lx), p.Y(ly - 0.05), p.X(lx + 0.13), p.Y(ly - 0.16)); ctx.closePath(); ctx.fill();
    }
    const shelfYs = [yB + h * 0.62, yB + h * 0.44];
    for (let s = 0; s < 2; s++) {
      const sy = shelfYs[s];
      p.rect(x + 0.06, sy - 0.035, w - 0.12, 0.055, '#7c4f2c');
      p.rect(x + 0.06, sy - 0.06, w - 0.12, 0.025, 'rgba(255,220,170,0.55)');
      let bx = x + 0.14;
      while (bx < x + w - 0.26) {
        const kind = rnd();
        if (kind < 0.4) {
          const rr = 0.11 + rnd() * 0.04;
          ctx.fillStyle = '#c98330'; ctx.beginPath(); ctx.ellipse(p.X(bx + rr), p.Y(sy + rr * 0.86), rr * ppm, rr * 0.86 * ppm, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(250,205,120,0.75)'; ctx.beginPath(); ctx.ellipse(p.X(bx + rr * 0.8), p.Y(sy + rr * 1.15), rr * 0.55 * ppm, rr * 0.36 * ppm, 0, 0, Math.PI * 2); ctx.fill();
          bx += rr * 2 + 0.07;
        } else if (kind < 0.7) {
          const lw = 0.34 + rnd() * 0.12, lh = 0.09;
          ctx.fillStyle = '#d99a45'; ctx.beginPath(); ctx.ellipse(p.X(bx + lw / 2), p.Y(sy + lh / 2), (lw / 2) * ppm, lh * 0.62 * ppm, -0.12, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(255,224,170,0.65)'; ctx.lineWidth = 0.018 * ppm;
          ctx.beginPath(); ctx.moveTo(p.X(bx + lw * 0.22), p.Y(sy + lh * 0.85)); ctx.lineTo(p.X(bx + lw * 0.4), p.Y(sy + lh * 0.35)); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(p.X(bx + lw * 0.58), p.Y(sy + lh * 0.9)); ctx.lineTo(p.X(bx + lw * 0.76), p.Y(sy + lh * 0.4)); ctx.stroke();
          bx += lw + 0.06;
        } else if (kind < 0.86) {
          const cw = 0.34, ch = 0.1;
          p.rect(bx, sy, cw, ch * 0.55, '#9b6b3d');
          for (let k = 0; k < 5; k++) {
            ctx.fillStyle = k % 2 ? '#e0a853' : '#c98c3e';
            ctx.beginPath(); ctx.ellipse(p.X(bx + 0.06 + k * 0.055), p.Y(sy + ch * 0.6), 0.045 * ppm, 0.055 * ppm, 0, 0, Math.PI * 2); ctx.fill();
          }
          bx += cw + 0.07;
        } else {
          const cw = 0.24 + rnd() * 0.08;
          p.rect(bx, sy, cw, 0.13, '#f3dcc2'); p.rect(bx, sy + 0.13, cw, 0.035, '#8a4a3a');
          ctx.fillStyle = '#d64e5a';
          for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(p.X(bx + 0.045 + k * cw * 0.3), p.Y(sy + 0.15), 0.022 * ppm, 0, Math.PI * 2); ctx.fill(); }
          bx += cw + 0.07;
        }
      }
    }
    // balcão e vitrine de doces
    p.rect(x, yB + h * 0.05, w, h * 0.2, '#7b4d2b');
    p.rect(x, yB + h * 0.24, w, 0.06, '#b98147');
    p.rect(x, yB + h * 0.05, w, h * 0.03, '#5c381e');
    const n = Math.max(4, Math.floor(w / 0.42));
    for (let i = 0; i < n; i++) {
      const dx = x + 0.08 + i * (w - 0.16) / n, dy = yB + h * 0.155, dw = (w - 0.16) / n - 0.06;
      p.rect(dx, dy, dw, h * 0.075, 'rgba(250,240,222,0.75)');
      ctx.fillStyle = ['#c43c3c', '#e6a43a', '#6b3b2b', '#f0d9a8', '#d76b8e'][i % 5];
      ctx.beginPath(); ctx.ellipse(p.X(dx + dw / 2), p.Y(dy + h * 0.035), dw * 0.32 * ppm, 0.055 * ppm, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.arc(p.X(dx + dw / 2 - dw * 0.1), p.Y(dy + h * 0.05), 0.016 * ppm, 0, Math.PI * 2); ctx.fill();
    }
    // padeira de avental e chapéu
    const sx = x + w * (0.3 + rnd() * 0.35);
    p.rect(sx, yB + h * 0.08, 0.38, h * 0.46, 'rgba(248,238,214,0.85)');
    ctx.fillStyle = 'rgba(70,45,28,0.62)';
    ctx.beginPath(); ctx.arc(p.X(sx + 0.19), p.Y(yB + h * 0.62), 0.145 * ppm, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f4ecdd';
    ctx.beginPath(); ctx.ellipse(p.X(sx + 0.19), p.Y(yB + h * 0.74), 0.16 * ppm, 0.085 * ppm, 0, 0, Math.PI * 2); ctx.fill();
    // plaquinha "PÃO QUENTE"
    if (w > 2.2) {
      p.rect(x + w * 0.58, yB + h * 0.64, 0.9, 0.2, '#27534a');
      p.text('PÃO QUENTE', x + w * 0.58 + 0.45, yB + h * 0.64 + 0.065, 0.105, '#f3e3c0', { weight: 800, align: 'center', spacing: 0.012 });
    }
    p.rect(x, yB, w, h * 0.04, '#a58f78');
  });
}

function padariaWindow(p, x, yB, w, h, seed) {
  const wood = '#6a3122', woodD = '#4d2116';
  p.rect(x - 0.13, yB - 0.11, w + 0.26, h + 0.22, wood);
  p.rect(x - 0.13, yB + h + 0.02, w + 0.26, 0.07, 'rgba(255,215,170,0.28)');
  p.rect(x - 0.13, yB - 0.11, w + 0.26, 0.06, woodD);
  bakeryInterior(p, x, yB, w, h, seed);
  glassSheen(p, x, yB, w, h, 0.2);
  p.rect(x + w / 2 - 0.032, yB, 0.064, h, wood);
  p.rect(x, yB + h * 0.7, w, 0.05, wood);
  p.rect(x - 0.13, yB - 0.11, 0.07, h + 0.22, wood);
  p.rect(x + w + 0.06, yB - 0.11, 0.07, h + 0.22, wood);
  p.rect(x - 0.19, yB - 0.15, w + 0.38, 0.085, '#efe2c8');
  p.rect(x - 0.17, yB - 0.19, w + 0.34, 0.05, 'rgba(60,40,25,0.4)');
}

export function makePadariaTexture() {
  const W = PAD.w, H = PAD.h, ppm = 72;
  const c = makeCanvas(W * ppm, H * ppm), ctx = c.getContext('2d');
  const p = new Painter(ctx, W, H, ppm);
  // parede pêssego
  ctx.fillStyle = p.gradY(H, 0, [[0, '#f0b790'], [0.5, '#e7a67f'], [1, '#dc9872']]);
  ctx.fillRect(0, 0, p.wpx, p.hpx);
  const rnd = mulberry32(411);
  for (let i = 0; i < 26; i++) softStain(ctx, rnd() * p.wpx, rnd() * p.hpx, (0.4 + rnd() * 1.6) * ppm, (0.3 + rnd() * 1.0) * ppm, rnd() > 0.5 ? '#8a5a3c' : '#fff0dc', 0.05 + rnd() * 0.06);
  addGrain(ctx, c, 412, 0.24, 'overlay');

  // térreo: reboco creme
  p.rect(0, 0, W, 3.62, p.gradY(3.62, 0, [[0, '#f6e7cb'], [0.6, '#efdcbc'], [1, '#e2caa4']]));
  // rodapé + azulejos
  p.rect(0, 0, W, 0.2, '#8c7a64');
  p.rect(0, 0.19, W, 0.035, 'rgba(255,255,255,0.25)');
  azulejo(p, 0.02, 0.2, W - 0.04, 0.84, 0.17, 12);

  // vitrines e porta
  padariaWindow(p, 0.42, 1.15, 2.56, 1.7, 51);
  padariaWindow(p, 7.22, 1.15, 2.56, 1.7, 52);
  padariaWindow(p, 10.7, 1.2, 1.75, 1.62, 53);
  {
    // porta de madeira e vidro (bay 1: x 4.32..5.98)
    const x = 4.32, w = 1.66, yB = 0.1, hTop = 2.86;
    p.rect(x - 0.15, yB - 0.04, w + 0.3, hTop + 0.28, '#6a3122');
    p.rect(x, yB, w, 2.32, '#3a1d13');
    const lw = (w - 0.08) / 2;
    bakeryInterior(p, x + 0.04, yB + 0.12, lw - 0.03, 1.95, 54);
    bakeryInterior(p, x + w / 2 + 0.04, yB + 0.12, lw - 0.03, 1.95, 55);
    glassSheen(p, x + 0.04, yB + 0.12, w - 0.08, 1.95, 0.17);
    p.rect(x + w / 2 - 0.035, yB, 0.07, 2.32, '#6a3122');
    p.rect(x, yB + 0.12 + 1.95, w, 0.12, '#6a3122');
    // bandeira de vidro com estrela
    p.rect(x + 0.03, yB + 2.22, w - 0.06, 0.5, '#1f2a2d');
    drawGlass(p, x + 0.05, yB + 2.24, w - 0.1, 0.46, 'lit', mulberry32(8));
    ctx.save();
    const cxs = p.X(x + w / 2), cys = p.Y(yB + 2.47);
    star(ctx, cxs, cys, 0.16 * ppm, 0.07 * ppm, '#fff0cf');
    ctx.restore();
    // puxadores dourados
    p.rect(x + w / 2 - 0.16, yB + 0.95, 0.04, 0.34, '#d9b05c');
    p.rect(x + w / 2 + 0.12, yB + 0.95, 0.04, 0.34, '#d9b05c');
    // tapete e degrau
    p.rect(x - 0.2, 0, w + 0.4, 0.14, '#cdbfa6');
    p.rect(x + 0.2, 0.15, w - 0.4, 0.03, '#8a3a2e');
    // quadro de horários ao lado
    p.rect(6.25, 1.3, 0.42, 0.55, '#f6ecd8');
    p.text('6h', 6.46, 1.66, 0.14, '#8e3b2c', { weight: 800, align: 'center' });
    p.text('19h', 6.46, 1.44, 0.13, '#8e3b2c', { weight: 800, align: 'center' });
  }
  // letreiro: faixa vinho 2.94..3.62
  p.rect(0, 2.94, W, 0.68, '#7d2f24');
  p.rect(0, 2.94, W, 0.075, 'rgba(0,0,0,0.32)');
  p.rect(0, 2.94, W, 0.03, '#f2d9a8');
  p.rect(0, 3.575, W, 0.035, '#f2d9a8');
  p.rect(0, 2.98, W, 0.6, p.gradY(3.58, 2.98, [[0, 'rgba(255,255,255,0.10)'], [0.6, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.22)']]));
  ctx.save(); star(ctx, p.X(0.82), p.Y(3.28), 0.22 * ppm, 0.095 * ppm, '#f2c35b'); ctx.restore();
  p.text('PADARIA ESTRELA', 1.28, 3.2, 0.4, '#f6e6c8', { weight: 900, spacing: 0.045, shadow: 'rgba(0,0,0,0.5)', shadowBlur: 0.03, shadowY: 0.025 });
  p.text('PÃES  ·  CONFEITARIA  ·  CAFÉ', 1.3, 3.02, 0.105, 'rgba(246,230,200,0.82)', { weight: 700, spacing: 0.035 });
  p.text('desde 1978', 13.15, 3.14, 0.12, 'rgba(246,230,200,0.6)', { weight: 600, align: 'right', spacing: 0.02 });

  // cimalha / marquise entre pavimentos
  p.rect(0, 3.62, W, 0.34, '#f5ead4');
  p.rect(0, 3.62, W, 0.06, 'rgba(60,40,25,0.38)');
  p.rect(0, 3.9, W, 0.06, 'rgba(255,255,255,0.55)');
  for (let x = 0.15; x < W - 0.1; x += 0.32) { p.rect(x, 3.69, 0.16, 0.1, 'rgba(90,65,40,0.14)'); p.rect(x, 3.69, 0.16, 0.02, 'rgba(255,255,255,0.5)'); }

  // pavimento superior (4 janelas com venezianas verdes e varandinha)
  const centers = [1.72, 5.1, 8.5, 11.88];
  const variants = ['curtain', 'day', 'lit', 'day'];
  for (let i = 0; i < 4; i++) {
    neighborWindow(p, centers[i], 4.98, 1.34, 1.62, {
      frame: '#f7ecd8', shutter: '#2f6b4f', variant: variants[i], seed: 600 + i * 13, leaves: 2,
      balcony: true, flower: i === 2, laundry: i === 0 ? ['#f5f0e4', '#e27763'] : null,
    });
  }
  // vaso com folhagem sob a janela 1, marquise e beiral
  // (ac) — janela 1 com ar-condicionado desenhado na parede
  p.rect(5.72, 4.32, 0.64, 0.4, '#e9e3d5');
  p.rect(5.72, 4.68, 0.64, 0.05, 'rgba(255,255,255,0.6)');
  p.rect(5.72, 4.3, 0.64, 0.04, 'rgba(50,35,20,0.4)');
  for (let yy = 4.38; yy < 4.66; yy += 0.055) p.rect(5.76, yy, 0.56, 0.018, 'rgba(100,95,85,0.5)');
  const gac = p.gradY(4.3, 3.6, [[0, 'rgba(70,55,38,0.2)'], [1, 'rgba(70,55,38,0)']]);
  p.rect(5.74, 3.6, 0.3, 0.7, gac);

  // marquise do telhado + sujeira de chuva
  p.rect(0, 7.2, W, 0.1, 'rgba(60,42,28,0.25)');
  p.rect(0, 7.26, W, 0.34, '#f3e6cd');
  p.rect(0, 7.26, W, 0.05, 'rgba(60,40,24,0.35)');
  p.rect(0, 7.55, W, 0.05, 'rgba(255,255,255,0.55)');
  for (let i = 0; i < 12; i++) {
    const x = rnd() * W;
    const g = p.gradY(7.2, 6.1, [[0, 'rgba(80,55,35,0.16)'], [1, 'rgba(80,55,35,0)']]);
    p.rect(x, 6.1, 0.35 + rnd() * 0.5, 1.1, g);
  }
  addGrain(ctx, c, 413, 0.12, 'overlay');
  return toTexture(c, { name: 'padaria-front' });
}

// ---------- EDIFÍCIO CORAL (boteco na térreo, 2 pavimentos de apartamentos) ----------
function coralEmblem(ctx, cx, cy, r, color = '#f08a4b') {
  // coral ramificado estilizado
  ctx.save();
  ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.lineWidth = r * 0.26;
  ctx.beginPath(); ctx.moveTo(cx, cy - r * 0.72); ctx.lineTo(cx, cy + r * 0.78); ctx.stroke();
  const branches = [
    [-0.12, r * 0.7, -r * 0.85, -r * 0.15],
    [0.12, r * 0.7, r * 0.85, -r * 0.2],
    [-0.2, -r * 0.05, -r * 0.95, -r * 0.78],
    [0.2, -r * 0.08, r * 0.9, -r * 0.8],
    [-0.2, r * 0.2, -r * 0.72, -r * 0.15],
    [0.2, r * 0.2, r * 0.66, -r * 0.1],
  ];
  ctx.lineWidth = r * 0.2;
  for (const [x0, y0, x1, y1] of branches) {
    ctx.beginPath(); ctx.moveTo(cx + x0, cy + y0); ctx.quadraticCurveTo(cx + (x0 + x1) * 0.8, cy + y0 - r * 0.1, cx + x1, cy + y1); ctx.stroke();
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(cx + x1, cy + y1, r * 0.13, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function barInterior(p, x, yB, w, h, seed) {
  const ctx = p.ctx, ppm = p.ppm, rnd = mulberry32(seed);
  p.clipRect(x, yB, w, h, () => {
    p.rect(x, yB, w, h, p.gradY(yB + h, yB, [[0, '#ffe4b0'], [0.3, '#f0b56e'], [0.65, '#b06f3e'], [1, '#6d4528']]));
    // lambri de madeira
    p.rect(x, yB, w, h * 0.34, '#6d4426');
    for (let px = x + 0.1; px < x + w - 0.2; px += 0.55) {
      p.rect(px, yB + h * 0.05, 0.46, h * 0.24, 'rgba(255,215,160,0.10)');
      p.rect(px, yB + h * 0.05, 0.46, 0.03, 'rgba(30,18,10,0.4)');
    }
    // prateleiras de bebidas
    const shelfY = [yB + h * 0.74, yB + h * 0.6, yB + h * 0.46];
    const bottleCols = ['#3f7a46', '#7a4a22', '#c9a23a', '#9c2f2f', '#2f5f8a', '#e7dcc4', '#b35a2a', '#5c8a3a', '#d7c06a', '#7e3f6b'];
    for (const sy of shelfY) {
      p.rect(x + 0.05, sy - 0.04, w - 0.1, 0.05, '#4a2c17');
      p.rect(x + 0.05, sy - 0.015, w - 0.1, 0.02, 'rgba(255,220,160,0.45)');
      let bx = x + 0.1;
      while (bx < x + w - 0.16) {
        const bw = 0.065 + rnd() * 0.035, bh = 0.2 + rnd() * 0.1, col = bottleCols[Math.floor(rnd() * bottleCols.length)];
        bx += rnd() * 0.09;
        if (bx + bw > x + w - 0.1) break;
        ctx.fillStyle = col;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(p.X(bx), p.Y(sy + bh), bw * ppm, bh * ppm, 0.02 * ppm);
        else ctx.rect(p.X(bx), p.Y(sy + bh), bw * ppm, bh * ppm);
        ctx.fill();
        p.rect(bx + bw * 0.32, sy + bh, bw * 0.36, 0.055, col);
        p.rect(bx + 0.008, sy + bh * 0.35, bw - 0.016, bh * 0.28, 'rgba(246,238,214,0.78)');
        p.rect(bx + 0.01, sy + bh * 0.95, 0.014, bh * 0.8, 'rgba(255,255,255,0.3)');
        bx += bw + 0.018;
      }
    }
    // balcão comprido
    p.rect(x, yB + h * 0.06, w, h * 0.17, '#5d361d');
    p.rect(x, yB + h * 0.22, w, 0.075, '#a86a35');
    p.rect(x, yB + h * 0.285, w, 0.02, 'rgba(255,220,160,0.6)');
    // chopeiras
    for (const tx of [x + w * 0.2, x + w * 0.8]) {
      p.rect(tx, yB + h * 0.28, 0.075, 0.56, '#c9c6ba');
      p.rect(tx + 0.01, yB + h * 0.3, 0.02, 0.52, 'rgba(255,255,255,0.5)');
      p.rect(tx - 0.045, yB + h * 0.56, 0.05, 0.12, '#8a3a2a'); p.rect(tx + 0.07, yB + h * 0.56, 0.05, 0.12, '#8a3a2a');
      ctx.fillStyle = '#5c3a20'; ctx.beginPath(); ctx.arc(p.X(tx + 0.035), p.Y(yB + h * 0.86), 0.02 * ppm, 0, Math.PI * 2); ctx.fill();
    }
    // copos no balcão
    for (let i = 0; i < Math.floor(w * 2.2); i++) {
      const gx = x + 0.15 + rnd() * (w - 0.3), gh = 0.09 + rnd() * 0.04;
      p.rect(gx, yB + h * 0.285, 0.045, gh, 'rgba(245,225,170,0.85)');
      p.rect(gx, yB + h * 0.285, 0.045, 0.02, '#fbf4df');
    }
    // luminárias pendentes
    const lamps = Math.max(3, Math.round(w / 2.4));
    for (let i = 0; i < lamps; i++) {
      const lx = x + w * (i + 0.5) / lamps, ly = yB + h * 0.88;
      p.rect(lx - 0.01, ly - 0.1, 0.02, 0.1, 'rgba(40,26,14,0.8)');
      softStain(ctx, p.X(lx), p.Y(ly - 0.28), 0.5 * ppm, 0.36 * ppm, '#ffe9a8', 0.85);
      ctx.fillStyle = '#3a2f22';
      ctx.beginPath(); ctx.moveTo(p.X(lx - 0.14), p.Y(ly - 0.1)); ctx.lineTo(p.X(lx + 0.14), p.Y(ly - 0.1)); ctx.lineTo(p.X(lx + 0.07), p.Y(ly - 0.22)); ctx.lineTo(p.X(lx - 0.07), p.Y(ly - 0.22)); ctx.closePath(); ctx.fill();
    }
    // silhuetas de clientes
    for (let i = 0; i < 3; i++) {
      const px0 = x + w * (0.15 + i * 0.3) + rnd() * 0.3, py0 = yB + h * 0.05;
      ctx.fillStyle = 'rgba(45,28,18,0.6)';
      ctx.beginPath(); ctx.arc(p.X(px0 + 0.1), p.Y(py0 + h * 0.52), 0.125 * ppm, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(p.X(px0 + 0.1), p.Y(py0 + h * 0.24), 0.24 * ppm, h * 0.26 * ppm, 0, 0, Math.PI * 2); ctx.fill();
    }
    // quadro de menu
    p.rect(x + w * 0.055, yB + h * 0.6, 0.82, 0.36, '#1d2a26');
    p.text('CHOPP', x + w * 0.055 + 0.41, yB + h * 0.6 + 0.25, 0.115, 'rgba(244,232,206,0.92)', { weight: 800, align: 'center', spacing: 0.02 });
    p.text('GELADO', x + w * 0.055 + 0.41, yB + h * 0.6 + 0.1, 0.08, 'rgba(244,232,206,0.72)', { weight: 700, align: 'center', spacing: 0.015 });
    p.rect(x, yB, w, h * 0.05, '#8d7862');
  });
}

export function makeBotecoTexture() {
  const W = BOT.w, H = BOT.h, ppm = 72;
  const c = makeCanvas(W * ppm, H * ppm), ctx = c.getContext('2d');
  const p = new Painter(ctx, W, H, ppm);
  const rnd = mulberry32(521);
  // parede verde-água
  ctx.fillStyle = p.gradY(H - 0.4, 0, [[0, '#bfe0d0'], [0.45, '#a6d2c0'], [1, '#8fc0ad']]);
  ctx.fillRect(0, 0, p.wpx, p.hpx);
  addGrain(ctx, c, 522, 0.24, 'overlay');
  for (let i = 0; i < 30; i++) softStain(ctx, rnd() * p.wpx, rnd() * p.hpx, (0.4 + rnd() * 1.8) * ppm, (0.3 + rnd() * 1.1) * ppm, rnd() > 0.5 ? '#4e7a6c' : '#e2f4ea', 0.05 + rnd() * 0.07);
  // faixa fina de azulejo creme entre pavimentos
  p.rect(0, 6.45, W, 0.2, 'rgba(247,238,220,0.85)');
  p.rect(0, 6.45, W, 0.04, 'rgba(50,70,65,0.4)');
  p.rect(0, 6.61, W, 0.04, 'rgba(255,255,255,0.6)');

  // ----- térreo -----
  p.rect(0, 0, W, 3.8, p.gradY(3.8, 0, [[0, '#f2e8d2'], [0.55, '#e9dcc2'], [1, '#d8c7a8']]));
  p.rect(0, 0, W, 0.22, '#5e6a64');
  p.rect(0, 0.2, W, 0.04, 'rgba(255,255,255,0.22)');
  azulejo(p, 0.04, 0.22, W - 0.08, 0.82, 0.165, 22, '#eef0e2');
  // pilastras verde-água escuro
  const pil = '#1d645c', pilD = '#154c46';
  for (const x of [0, BOT_BAY_W * 1, BOT_BAY_W * 2, BOT_BAY_W * 3, BOT_BAY_W * 4, W]) {
    const w = 0.22, x0 = Math.max(0, Math.min(W - w, x - w / 2));
    p.rect(x0, 0.2, w, 2.98 - 0.2, pil);
    p.rect(x0, 0.2, 0.05, 2.98 - 0.2, 'rgba(255,255,255,0.14)');
    p.rect(x0 + w - 0.05, 0.2, 0.05, 2.98 - 0.2, 'rgba(0,0,0,0.3)');
    p.rect(x0 - 0.02, 2.9, w + 0.04, 0.1, '#f2e8d2');
  }
  // bay 0: porta de madeira verde + janelinha + menu
  {
    const x = 0.98, w = 1.38, yB = 0.12, h = 2.3;
    p.rect(x - 0.1, yB - 0.04, w + 0.2, h + 0.16, '#173f3a');
    p.rect(x, yB, w, h, p.gradY(yB + h, yB, [[0, '#2a6f62'], [1, '#1c5147']]));
    p.rect(x + 0.12, yB + 1.22, w - 0.24, 0.9, '#1a2b2e');
    drawGlass(p, x + 0.15, yB + 1.25, w - 0.3, 0.84, 'lit', mulberry32(31));
    glassSheen(p, x + 0.15, yB + 1.25, w - 0.3, 0.84, 0.16);
    p.rect(x + w / 2 - 0.03, yB + 1.25, 0.06, 0.84, '#173f3a');
    for (const py of [yB + 0.15, yB + 0.68]) {
      p.rect(x + 0.14, py, w - 0.28, 0.42, 'rgba(0,0,0,0.16)');
      p.rect(x + 0.17, py + 0.03, w - 0.34, 0.03, 'rgba(255,255,255,0.14)');
    }
    p.rect(x + 0.14, yB + 0.72, w - 0.28, 0.025, 'rgba(255,255,255,0.14)');
    p.rect(x + w - 0.22, yB + 1.0, 0.055, 0.3, '#d9b05c');
    p.rect(x + w - 0.27, yB + 1.02, 0.14, 0.035, '#d9b05c');
    p.rect(x - 0.2, 0, w + 0.4, 0.15, '#c7bca6');
    p.rect(x - 0.2, 0.12, w + 0.4, 0.035, 'rgba(255,255,255,0.5)');
    // quadro de menu
    p.rect(2.7, 1.42, 0.52, 0.74, '#20302b');
    p.rect(2.73, 1.45, 0.46, 0.68, 'rgba(0,0,0,0.2)');
    for (let i = 0; i < 5; i++) p.rect(2.8, 1.98 - i * 0.1, 0.32, 0.028, 'rgba(242,235,214,0.72)');
    p.rect(2.8, 2.09, 0.2, 0.035, 'rgba(240,150,90,0.9)');
  }
  // bays 1-3: bar aberto (x 3.52 .. 13.88), y 0.24..2.9
  {
    const bx = 3.56, bw = 10.3, by = 0.24, bh = 2.68;
    p.rect(bx - 0.09, by - 0.1, bw + 0.18, bh + 0.22, '#173f3a');
    p.rect(bx - 0.09, by + bh + 0.04, bw + 0.18, 0.06, 'rgba(255,255,255,0.16)');
    barInterior(p, bx, by, bw, bh, 71);
    glassSheen(p, bx, by, bw, bh, 0.14);
    // montantes / batentes
    for (const dx of [BOT_BAY_W * 2 - bx, BOT_BAY_W * 3 - bx]) {
      p.rect(bx + dx - 0.065, by, 0.13, bh, '#1d645c');
      p.rect(bx + dx - 0.065, by, 0.035, bh, 'rgba(255,255,255,0.2)');
      p.rect(bx + dx + 0.035, by, 0.03, bh, 'rgba(0,0,0,0.3)');
    }
    // portas sanfonadas de madeira recolhidas nas bordas
    for (const ex of [bx + 0.02, bx + bw - 0.34]) {
      p.rect(ex, by, 0.32, bh, '#236a5e');
      for (let yy = by + 0.06; yy < by + bh - 0.05; yy += 0.11) p.rect(ex + 0.03, yy, 0.26, 0.035, 'rgba(10,35,30,0.4)');
      p.rect(ex, by, 0.06, bh, 'rgba(255,255,255,0.16)');
    }
    // peitoril/soleira
    p.rect(bx - 0.12, 0, bw + 0.24, 0.08, '#c9bea8');
  }
  // bay 4: porta de enrolar metálica (x 14.36..16.94, y 0.14..2.8)
  {
    const x = 14.36, w = 2.62, yB = 0.14, h = 2.68;
    p.rect(x - 0.12, yB - 0.08, w + 0.24, h + 0.2, '#173f3a');
    p.rect(x, yB, w, h, p.gradY(yB + h, yB, [[0, '#b4b2a2'], [0.45, '#93917f'], [1, '#737263']]));
    for (let yy = yB + 0.02; yy < yB + h; yy += 0.112) {
      p.rect(x, yy, w, 0.026, 'rgba(255,255,255,0.22)');
      p.rect(x, yy - 0.03, w, 0.032, 'rgba(20,22,20,0.36)');
    }
    p.text('DEPÓSITO', x + w / 2, yB + 2.05, 0.2, 'rgba(30,50,48,0.55)', { weight: 800, align: 'center', spacing: 0.04 });
    // pichação
    ctx.save(); ctx.globalAlpha = 0.55; ctx.strokeStyle = '#c9467e'; ctx.lineWidth = 0.055 * ppm; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.X(x + 0.3), p.Y(yB + 0.9)); ctx.bezierCurveTo(p.X(x + 0.8), p.Y(yB + 1.4), p.X(x + 1.3), p.Y(yB + 0.6), p.X(x + 2.2), p.Y(yB + 1.15)); ctx.stroke();
    ctx.strokeStyle = '#2d7f8c';
    ctx.beginPath(); ctx.moveTo(p.X(x + 0.5), p.Y(yB + 0.55)); ctx.quadraticCurveTo(p.X(x + 1.2), p.Y(yB + 0.9), p.X(x + 2.1), p.Y(yB + 0.5)); ctx.stroke();
    ctx.restore();
    softStain(ctx, p.X(x + 0.4), p.Y(yB + 0.4), 0.55 * ppm, 0.7 * ppm, '#8a4a2a', 0.28);
    p.rect(x - 0.2, 0, w + 0.4, 0.13, '#c7bca6');
  }
  // letreiro verde-água escuro 2.98..3.62
  p.rect(0, 2.98, W, 0.66, '#124f49');
  p.rect(0, 2.98, W, 0.075, 'rgba(0,0,0,0.34)');
  p.rect(0, 2.98, W, 0.028, '#f2dfb6');
  p.rect(0, 3.61, W, 0.035, '#f2dfb6');
  p.rect(0, 3.02, W, 0.58, p.gradY(3.6, 3.02, [[0, 'rgba(255,255,255,0.10)'], [0.6, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.2)']]));
  coralEmblem(ctx, p.X(0.86), p.Y(3.3), 0.2 * ppm);
  p.text('BOTECO CORAL', 1.34, 3.2, 0.4, '#f7e7c8', { weight: 900, spacing: 0.055, shadow: 'rgba(0,0,0,0.5)', shadowBlur: 0.03, shadowY: 0.025 });
  p.text('PETISCOS  ·  CHOPP  ·  MÚSICA AO VIVO', 17.1, 3.08, 0.1, 'rgba(247,231,200,0.78)', { weight: 700, align: 'right', spacing: 0.03 });
  // cimalha do térreo
  p.rect(0, 3.62, W, 0.2, '#f3ead6');
  p.rect(0, 3.62, W, 0.055, 'rgba(40,55,50,0.42)');
  p.rect(0, 3.785, W, 0.045, 'rgba(255,255,255,0.6)');

  // ----- 2 pavimentos -----
  const bayCenters = [0, 1, 2, 3, 4].map((b) => (b + 0.5) * BOT_BAY_W);
  const winVariants = [['curtain', 'day'], ['day', 'lit'], ['blind', 'curtain'], ['lit', 'day'], ['day', 'dark']];
  for (let f = 0; f < 2; f++) {
    const fb = BOT.gf + f * BOT.fh;
    p.rect(0, fb - 0.035, W, 0.045, 'rgba(50,80,70,0.2)');
    for (let b = 0; b < 5; b++) {
      const cx = bayCenters[b];
      const seed = 800 + f * 37 + b * 11;
      if (b === 1 || b === 3) {
        neighborWindow(p, cx, fb + 0.14, 2.05, 1.98, {
          frame: '#f6efdd', variant: winVariants[b][f], seed, leaves: 3, balcony: true,
          laundry: (f === 0 && b === 1) ? ['#f5f0e4', '#e27763', '#f2c14e'] : (f === 1 && b === 3 ? ['#72a7c7', '#f5f0e4'] : null),
        });
      } else {
        neighborWindow(p, cx, fb + 0.82, 1.46, 1.56, {
          frame: '#f6efdd', shutter: '#1f7268', variant: winVariants[b][f], seed, leaves: 2,
          flower: (f === 1 && b === 2) || (f === 0 && b === 4),
        });
      }
    }
  }
  // marcas de AC (casam com caixas 3D)
  for (const ac of BOT_AC) {
    const cx = bayCenters[ac.bay] + 0.55, y = BOT.gf + ac.floor * BOT.fh + 0.45;
    const g = p.gradY(y, y - 0.85, [[0, 'rgba(40,70,62,0.22)'], [1, 'rgba(40,70,62,0)']]);
    p.rect(cx - 0.3, y - 0.85, 0.64, 0.85, g);
    p.rect(cx - 0.42, y + 0.2, 0.86, 0.05, 'rgba(30,50,45,0.4)');
  }
  // escoamentos de chuva / umidade
  for (let i = 0; i < 22; i++) {
    const x = rnd() * W, y = 4.4 + rnd() * 4.3;
    const g = p.gradY(y, y - 1.4, [[0, 'rgba(45,80,70,0.16)'], [1, 'rgba(45,80,70,0)']]);
    p.rect(x, y - 1.4, 0.22 + rnd() * 0.5, 1.4, g);
  }
  // tubulação descendo do telhado
  p.rect(W - 0.36, 4.0, 0.08, 5.42, '#8f9a92');
  p.rect(W - 0.36, 4.0, 0.025, 5.42, 'rgba(255,255,255,0.3)');
  for (let yy = 4.4; yy < 9.3; yy += 0.85) p.rect(W - 0.38, yy, 0.12, 0.055, '#6f7a72');
  // cornija superior
  p.rect(0, H - 0.4, W, 0.1, 'rgba(40,65,58,0.32)');
  p.rect(0, H - 0.32, W, 0.32, '#f1e8d4');
  p.rect(0, H - 0.32, W, 0.06, 'rgba(60,45,30,0.35)');
  p.rect(0, H - 0.06, W, 0.06, 'rgba(255,255,255,0.55)');
  for (let x = 0.18; x < W - 0.1; x += 0.36) p.rect(x, H - 0.25, 0.18, 0.1, 'rgba(80,65,45,0.15)');
  // sujeira junto ao chão
  p.rect(0, 0, W, 0.55, p.gradY(0.55, 0, [[0, 'rgba(80,70,50,0)'], [1, 'rgba(80,70,50,0.2)']]));
  addGrain(ctx, c, 523, 0.12, 'overlay');
  return toTexture(c, { name: 'boteco-front' });
}

// ---------- volumes 3D dos vizinhos ----------
function box(parent, w, h, d, mat, x, y, z, { cast = true, recv = true, ry = 0 } = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.rotation.y = ry;
  m.castShadow = cast; m.receiveShadow = recv; parent.add(m);
  return m;
}

// Fachada lateral em +x (texto não espelhado: u=1 em z0)
function sideQuad(x, z0, z1, h, mat) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([x, 0, z0, x, 0, z1, x, h, z0, x, h, z1], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 1, 0, 1], 2));
  g.setIndex([0, 2, 1, 1, 2, 3]); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}

function instanced(parent, geo, mat, list, shadow = true) {
  if (!list.length) return null;
  const mesh = new THREE.InstancedMesh(geo, mat, list.length);
  const d = new THREE.Object3D();
  list.forEach((it, i) => {
    d.position.set(it.p[0], it.p[1], it.p[2]);
    d.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
    const s = it.s ?? 1; d.scale.set(it.sx ?? s, it.sy ?? s, it.sz ?? s);
    d.updateMatrix(); mesh.setMatrixAt(i, d.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = shadow; mesh.receiveShadow = shadow; parent.add(mesh);
  return mesh;
}

function stripedAwning(len, stripeTex, valTex, run = 1.0, drop = 0.28, metalMat) {
  const g = new THREE.Group();
  const slope = Math.hypot(run, drop), ang = Math.atan2(drop, run);
  const map = stripeTex.clone(); map.needsUpdate = true; map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(len / 1.7, 1);
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.86, side: THREE.DoubleSide });
  const top = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, slope), mat);
  top.rotation.x = -ang; top.position.set(0, -drop / 2, -run / 2);
  top.castShadow = true; top.receiveShadow = true; g.add(top);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.055, 0.05), metalMat);
  bar.position.set(0, -drop - 0.02, -run - 0.01); bar.castShadow = true; g.add(bar);
  const vmap = valTex.clone(); vmap.needsUpdate = true; vmap.wrapS = vmap.wrapT = THREE.RepeatWrapping;
  vmap.repeat.set(len / 1.6, 1);
  const vmat = new THREE.MeshStandardMaterial({ map: vmap, roughness: 0.86, side: THREE.DoubleSide, alphaTest: 0.5 });
  const val = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.26), vmat);
  val.position.set(0, -drop - 0.15, -run - 0.025); val.castShadow = true; g.add(val);
  for (const sx of [-len / 2 + 0.35, len / 2 - 0.35]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, slope, 8), metalMat);
    rod.position.set(sx, -drop / 2 - 0.04, -run / 2); rod.rotation.x = Math.PI / 2 - ang; g.add(rod);
  }
  return g;
}

export function buildNeighbors(T) {
  const group = new THREE.Group(); group.name = 'neighbors';
  const metal = new THREE.MeshStandardMaterial({ color: '#5f6a64', roughness: 0.5, metalness: 0.35 });
  const trim = new THREE.MeshStandardMaterial({ color: '#f3ead8', roughness: 0.86 });
  const iron = new THREE.MeshStandardMaterial({ color: '#2c3532', roughness: 0.55, metalness: 0.35 });
  const potMat = new THREE.MeshStandardMaterial({ color: '#b25a3f', roughness: 0.9 });
  const leafMats = [
    new THREE.MeshStandardMaterial({ color: '#3f7a48', roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: '#5c9460', roughness: 0.86 }),
  ];

  // ===== PADARIA ESTRELA =====
  {
    const g = new THREE.Group(); g.name = 'padaria';
    const wallMat = new THREE.MeshStandardMaterial({ color: '#e3a078', roughness: 0.92 });
    box(g, PAD.w, PAD.h, PAD.d, wallMat, PAD.x0 + PAD.w / 2, PAD.h / 2, PAD.z0 + PAD.d / 2);
    const front = quadFacadeFront(PAD.w, PAD.h, new THREE.MeshStandardMaterial({ map: T.padaria, roughness: 0.87 }));
    front.position.set(PAD.x0, 0, PAD.z0 - 0.02); front.receiveShadow = true; g.add(front);
    g.add(sideQuad(PAD.x0 + PAD.w + 0.012, PAD.z0, PAD.z0 + PAD.d, PAD.h,
      new THREE.MeshStandardMaterial({ map: T.padariaSide, roughness: 0.87 })));
    // beiral + telhado de quatro águas
    box(g, PAD.w + 0.56, 0.16, PAD.d + 0.56, trim, PAD.x0 + PAD.w / 2, PAD.h - 0.06, PAD.z0 + PAD.d / 2);
    hipRoof(g, PAD.w + 0.8, PAD.d + 0.8, 1.55, T.tiles, PAD.x0 + PAD.w / 2, PAD.h + 0.01, PAD.z0 + PAD.d / 2, '#fff2e6');
    // toldo listrado sobre as duas vitrines da esquerda
    const aw = stripedAwning(6.3, T.awning, T.valance, 1.0, 0.28, metal);
    aw.position.set(PAD.x0 + 0.24 + 3.15, 3.0, PAD.z0 - 0.03); g.add(aw);
    // antena e chaminé no telhado
    const ant = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 2.8, 8), iron); pole.position.y = 1.4; pole.castShadow = true; ant.add(pole);
    for (let i = 0; i < 4; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.0 - i * 0.12, 0.03, 0.03), iron);
      bar.position.y = 2.0 + i * 0.2; bar.castShadow = true; ant.add(bar);
    }
    ant.position.set(PAD.x0 + 3.2, PAD.h + 0.95, PAD.z0 + 5.2); g.add(ant);
    const chim = new THREE.MeshStandardMaterial({ color: '#b8674a', roughness: 0.9 });
    box(g, 0.5, 1.1, 0.5, chim, PAD.x0 + 11.2, PAD.h + 0.95, PAD.z0 + 8.4);
    box(g, 0.66, 0.12, 0.66, trim, PAD.x0 + 11.2, PAD.h + 1.52, PAD.z0 + 8.4);
    // floreira / arbusto no cantinho entre a padaria e o prédio
    group.add(g);
  }

  // ===== EDIFÍCIO CORAL =====
  {
    const g = new THREE.Group(); g.name = 'boteco';
    const wallMat = new THREE.MeshStandardMaterial({ color: '#a6d2c0', roughness: 0.92 });
    box(g, BOT.w, BOT.h, BOT.d, wallMat, BOT.x0 + BOT.w / 2, BOT.h / 2, BOT.z0 + BOT.d / 2);
    const front = quadFacadeFront(BOT.w, BOT.h, new THREE.MeshStandardMaterial({ map: T.boteco, roughness: 0.87 }));
    front.position.set(BOT.x0, 0, BOT.z0 - 0.02); front.receiveShadow = true; g.add(front);
    g.add(sideQuad(BOT.x0 + BOT.w + 0.012, BOT.z0, BOT.z0 + BOT.d, BOT.h,
      new THREE.MeshStandardMaterial({ map: T.botecoSide, roughness: 0.87 })));
    box(g, BOT.w + 0.56, 0.16, BOT.d + 0.56, trim, BOT.x0 + BOT.w / 2, BOT.h - 0.06, BOT.z0 + BOT.d / 2);
    hipRoof(g, BOT.w + 0.8, BOT.d + 0.8, 1.95, T.tiles, BOT.x0 + BOT.w / 2, BOT.h + 0.01, BOT.z0 + BOT.d / 2, '#fff0e2');
    // toldo verde-água sobre o bar (mais curto para não cobrir o letreiro)
    const aw = stripedAwning(10.5, T.awningTeal, T.valanceTeal, 0.72, 0.26, metal);
    aw.position.set(BOT.x0 + 3.56 + 5.15, 2.95, BOT.z0 - 0.03); g.add(aw);

    // varandas (lajes + guarda-corpos) nos bays 1 e 3
    const bayC = [0, 1, 2, 3, 4].map((b) => BOT.x0 + (b + 0.5) * BOT_BAY_W);
    const slabs = [], rails = [], pickets = [], pots = [], foll = [];
    for (const b of [1, 3]) {
      for (let f = 0; f < 2; f++) {
        const fb = BOT.gf + f * BOT.fh;
        const cx = bayC[b], zF = BOT.z0 - 0.6;
        slabs.push({ p: [cx, fb - 0.06, BOT.z0 - 0.31] });
        rails.push({ p: [cx, fb + 0.9, zF] });
        rails.push({ p: [cx, fb + 0.04, zF] });
        for (let i = 0; i < 27; i++) pickets.push({ p: [cx - 1.38 + i * (2.76 / 26), fb + 0.47, zF] });
        for (const sx of [-1.43, 1.43]) {
          rails.push({ p: [cx + sx, fb + 0.9, BOT.z0 - 0.31], ry: Math.PI / 2, sx: 0.05, sz: 0.62 });
          rails.push({ p: [cx + sx, fb + 0.47, BOT.z0 - 0.31], ry: Math.PI / 2, sy: 0.04, sz: 0.58 });
        }
        // vasos com plantas
        const r = mulberry32(f * 7 + b * 13);
        for (const dx of [-1.08, 1.1 - r() * 0.4]) {
          pots.push({ p: [cx + dx, fb + 0.1, BOT.z0 - 0.32], s: 0.95 });
          for (let k = 0; k < 4; k++) foll.push({ p: [cx + dx + (r() - 0.5) * 0.28, fb + 0.45 + r() * 0.32, BOT.z0 - 0.32 + (r() - 0.5) * 0.18], s: 0.15 + r() * 0.1 });
        }
      }
    }
    instanced(g, new THREE.BoxGeometry(2.94, 0.1, 0.62), trim, slabs);
    instanced(g, new THREE.BoxGeometry(2.8, 0.045, 0.045), iron, rails);
    instanced(g, new THREE.BoxGeometry(0.022, 0.84, 0.022), iron, pickets);
    instanced(g, new THREE.CylinderGeometry(0.15, 0.11, 0.27, 10), potMat, pots);
    // varandas 3D na fachada lateral (+x), bays 1 e 3 da textura lateral
    const sideX = BOT.x0 + BOT.w;
    const sSlabs = [], sRails = [], sPickets = [], sPots = [], sFoll = [];
    for (const dOff of [5.85, 13.25]) {
      const cz = BOT.z0 + dOff;
      for (let f = 0; f < 2; f++) {
        const fb = BOT.gf + f * BOT.fh;
        sSlabs.push({ p: [sideX + 0.31, fb - 0.06, cz] });
        for (const yy of [fb + 0.9, fb + 0.04]) sRails.push({ p: [sideX + 0.6, yy, cz], ry: Math.PI / 2 });
        for (let i = 0; i < 17; i++) sPickets.push({ p: [sideX + 0.6, fb + 0.47, cz - 0.84 + i * (1.68 / 16)] });
        for (const sz of [-0.9, 0.9]) {
          sRails.push({ p: [sideX + 0.31, fb + 0.9, cz + sz], sx: 0.34, sy: 0.95, sz: 0.9 });
          sRails.push({ p: [sideX + 0.31, fb + 0.47, cz + sz], sx: 0.34, sy: 0.9, sz: 0.88 });
        }
        const rr = mulberry32(f * 11 + Math.round(dOff));
        for (const dz of [-0.68, 0.62 - rr() * 0.3]) {
          sPots.push({ p: [sideX + 0.32, fb + 0.1, cz + dz], s: 0.95 });
          for (let k = 0; k < 4; k++) sFoll.push({ p: [sideX + 0.32 + (rr() - 0.5) * 0.18, fb + 0.45 + rr() * 0.3, cz + dz + (rr() - 0.5) * 0.26], s: 0.15 + rr() * 0.1 });
        }
      }
    }
    instanced(g, new THREE.BoxGeometry(0.62, 0.1, 1.94), trim, sSlabs);
    instanced(g, new THREE.BoxGeometry(1.86, 0.045, 0.045), iron, sRails);
    instanced(g, new THREE.BoxGeometry(0.022, 0.84, 0.022), iron, sPickets);
    instanced(g, new THREE.CylinderGeometry(0.15, 0.11, 0.27, 10), potMat, sPots);
    instanced(g, new THREE.IcosahedronGeometry(1, 1), leafMats[0], sFoll.filter((_, i) => i % 2 === 0));
    instanced(g, new THREE.IcosahedronGeometry(1, 1), leafMats[1], sFoll.filter((_, i) => i % 2 === 1));

    const folGeo = new THREE.IcosahedronGeometry(1, 1);
    instanced(g, folGeo, leafMats[0], foll.filter((_, i) => i % 2 === 0));
    instanced(g, folGeo, leafMats[1], foll.filter((_, i) => i % 2 === 1));

    // ares-condicionados 3D (casam com as manchas na textura)
    const acBodyMat = new THREE.MeshStandardMaterial({ color: '#e6e1d3', roughness: 0.7 });
    const acGrilleMat = new THREE.MeshStandardMaterial({ map: T.acGrille, roughness: 0.65 });
    for (const ac of BOT_AC) {
      const cx = bayC[ac.bay] + 0.55, y = BOT.gf + ac.floor * BOT.fh + 0.45;
      box(g, 0.84, 0.48, 0.3, acBodyMat, cx, y, BOT.z0 - 0.16);
      const gr = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.42), acGrilleMat);
      gr.position.set(cx, y, BOT.z0 - 0.315); gr.rotation.y = Math.PI; g.add(gr);
      box(g, 0.9, 0.04, 0.34, iron, cx, y - 0.27, BOT.z0 - 0.17);
    }
    // ACs 3D na fachada lateral (+x), casando com as manchas da textura
    for (const [ay, az] of [[4.32, 5.3], [7.17, 8.9]]) {
      box(g, 0.3, 0.48, 0.84, acBodyMat, sideX + 0.15, ay, BOT.z0 + az);
      const gr = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.42), acGrilleMat);
      gr.position.set(sideX + 0.305, ay, BOT.z0 + az); gr.rotation.y = Math.PI / 2; g.add(gr);
      box(g, 0.34, 0.04, 0.9, iron, sideX + 0.16, ay - 0.27, BOT.z0 + az);
    }

    // cobertura: antena, chaminé, placa de água
    const top = BOT.h + 1.95;
    {
      const ant = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 3.0, 8), iron); pole.position.y = 1.5; pole.castShadow = true; ant.add(pole);
      for (let i = 0; i < 5; i++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(1.1 - i * 0.12, 0.03, 0.03), iron);
        bar.position.y = 2.1 + i * 0.2; bar.castShadow = true; ant.add(bar);
      }
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.2, 0.16, 20), new THREE.MeshStandardMaterial({ color: '#ddd9cd', roughness: 0.6 }));
      dish.position.set(0.42, 1.6, -0.12); dish.rotation.set(0.8, 0.3, 0.3); ant.add(dish);
      ant.position.set(BOT.x0 + 12.6, top - 0.35, BOT.z0 + BOT.d * 0.5); g.add(ant);
    }
    const chim = new THREE.MeshStandardMaterial({ color: '#b0603f', roughness: 0.9 });
    box(g, 0.55, 1.2, 0.55, chim, BOT.x0 + 15.3, top - 0.35, BOT.z0 + BOT.d * 0.46);
    box(g, 0.72, 0.12, 0.72, trim, BOT.x0 + 15.3, top + 0.3, BOT.z0 + BOT.d * 0.46);
    // caixa d'água pequena em suporte sobre a água do telhado (fundo)
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.64, 1.05, 20),
      new THREE.MeshStandardMaterial({ color: '#2f7fa3', roughness: 0.45 }));
    tank.position.set(BOT.x0 + 3.0, top + 0.15, BOT.z0 + 5.2); tank.castShadow = true; g.add(tank);
    const lid = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.26, 20), new THREE.MeshStandardMaterial({ color: '#1f5f7d', roughness: 0.5 }));
    lid.position.set(BOT.x0 + 3.0, top + 0.8, BOT.z0 + 5.2); g.add(lid);
    group.add(g);
  }

  return group;
}

// ---------- Fachadas laterais (faces +x, visíveis para a câmera diagonal) ----------
// O canvas mapeia x=0 na frente (z0, junto à rua) até x=profundidade (fundos).
function barredWindow(p, cx, yB, w, h, o = {}) {
  const ctx = p.ctx, x = cx - w / 2;
  p.rect(x - 0.09, yB - 0.09, w + 0.18, h + 0.18, o.frame || '#f5eddc');
  p.rect(x - 0.09, yB - 0.09, 0.05, h + 0.18, 'rgba(0,0,0,0.18)');
  p.rect(x, yB, w, h, '#1d2528');
  drawGlass(p, x + 0.03, yB + 0.03, w - 0.06, h - 0.06, o.variant || 'dark', mulberry32(o.seed || 3));
  // gradil de ferro
  ctx.strokeStyle = o.barColor || '#2a3230';
  ctx.lineWidth = 0.02 * p.ppm;
  for (let bx = x + 0.9; bx < x + w - 0.05; bx += 0.19) {
    ctx.beginPath(); ctx.moveTo(p.X(bx), p.Y(yB)); ctx.lineTo(p.X(bx), p.Y(yB + h)); ctx.stroke();
  }
  for (const f of [0.33, 0.66]) {
    ctx.beginPath(); ctx.moveTo(p.X(x), p.Y(yB + h * f)); ctx.lineTo(p.X(x + w), p.Y(yB + h * f)); ctx.stroke();
  }
  p.rect(x - 0.18, yB - 0.15, w + 0.36, 0.085, o.sill || '#e9dfc9');
  p.rect(x - 0.16, yB - 0.19, w + 0.32, 0.05, 'rgba(40,30,20,0.35)');
  const g = p.gradY(yB - 0.19, yB - 0.8, [[0, 'rgba(60,50,35,0.18)'], [1, 'rgba(60,50,35,0)']]);
  p.rect(x + 0.05, yB - 0.8, 0.24, 0.61, g); p.rect(x + w - 0.27, yB - 0.82, 0.24, 0.63, g);
}

function meterBox(p, x, yB, color = '#cfd3cc') {
  p.rect(x, yB, 0.42, 0.56, color);
  p.rect(x, yB, 0.42, 0.05, 'rgba(255,255,255,0.5)');
  p.rect(x + 0.38, yB, 0.04, 0.56, 'rgba(0,0,0,0.28)');
  p.rect(x, yB, 0.42, 0.04, 'rgba(0,0,0,0.3)');
  p.rect(x + 0.07, yB + 0.36, 0.28, 0.15, '#1e2627');
  p.rect(x + 0.1, yB + 0.39, 0.1, 0.09, 'rgba(180,230,210,0.5)');
  p.rect(x + 0.22, yB + 0.4, 0.06, 0.06, '#c9463e');
  // eletroduto descendo
  p.rect(x + 0.18, yB - 1.2, 0.055, 1.2, 'rgba(60,70,68,0.65)');
  p.rect(x + 0.18, yB - 1.2, 0.02, 1.2, 'rgba(255,255,255,0.25)');
  const g = p.gradY(yB, yB - 0.9, [[0, 'rgba(40,50,45,0.2)'], [1, 'rgba(40,50,45,0)']]);
  p.rect(x + 0.05, yB - 0.9, 0.3, 0.9, g);
}

function downpipe(p, x, yTop, yBot, col = '#8f9a92') {
  p.rect(x, yBot, 0.085, yTop - yBot, col);
  p.rect(x, yBot, 0.025, yTop - yBot, 'rgba(255,255,255,0.3)');
  p.rect(x + 0.06, yBot, 0.025, yTop - yBot, 'rgba(0,0,0,0.3)');
  for (let y = yBot + 0.5; y < yTop; y += 0.9) p.rect(x - 0.025, y, 0.135, 0.055, '#6f7a72');
  // mancha de umidade na base
  const g = p.gradY(yBot + 1.1, yBot, [[0, 'rgba(50,60,50,0)'], [1, 'rgba(50,60,50,0.32)']]);
  p.rect(x - 0.25, yBot, 0.62, 1.1, g);
}

function ghostText(p, text, cx, cy, size, color, rot = 0, alpha = 0.26) {
  const ctx = p.ctx;
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(p.X(cx), p.Y(cy)); ctx.rotate(rot);
  ctx.font = `900 ${Math.round(size * p.ppm)}px 'DejaVu Sans', Arial, sans-serif`;
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 0); ctx.restore();
}

export function makeBotecoSideTexture() {
  const W = BOT.d, H = BOT.h, ppm = 64;
  const c = makeCanvas(W * ppm, H * ppm), ctx = c.getContext('2d');
  const p = new Painter(ctx, W, H, ppm);
  const rnd = mulberry32(731);
  ctx.fillStyle = p.gradY(H - 0.4, 0, [[0, '#bfe0d0'], [0.45, '#a8d3c1'], [1, '#8fc0ad']]);
  ctx.fillRect(0, 0, p.wpx, p.hpx);
  addGrain(ctx, c, 732, 0.24, 'overlay');
  for (let i = 0; i < 34; i++) softStain(ctx, rnd() * p.wpx, rnd() * p.hpx, (0.4 + rnd() * 1.9) * ppm, (0.3 + rnd() * 1.2) * ppm, rnd() > 0.5 ? '#4e7a6c' : '#e2f4ea', 0.05 + rnd() * 0.075);
  // faixa fina de azulejo entre pavimentos (casa com a frente)
  p.rect(0, 6.45, W, 0.2, 'rgba(247,238,220,0.85)');
  p.rect(0, 6.45, W, 0.04, 'rgba(50,70,65,0.4)');
  p.rect(0, 6.61, W, 0.04, 'rgba(255,255,255,0.6)');

  // ----- térreo -----
  p.rect(0, 0, W, 3.8, p.gradY(3.8, 0, [[0, '#f2e8d2'], [0.55, '#e9dcc2'], [1, '#d8c7a8']]));
  p.rect(0, 0, W, 0.22, '#5e6a64');
  p.rect(0, 0.2, W, 0.04, 'rgba(255,255,255,0.22)');
  azulejo(p, 0.02, 0.22, W - 0.04, 0.82, 0.165, 29, '#eef0e2');
  // pilastras de quina (continuam as da frente)
  for (const x of [0.02, W - 0.24]) {
    p.rect(x, 0.2, 0.22, 2.72, '#1d645c');
    p.rect(x, 0.2, 0.05, 2.72, 'rgba(255,255,255,0.14)');
    p.rect(x + 0.17, 0.2, 0.05, 2.72, 'rgba(0,0,0,0.3)');
    p.rect(x - 0.02, 2.9, 0.26, 0.1, '#f2e8d2');
  }
  // janelas com gradil (depósito / copa)
  barredWindow(p, 1.75, 1.62, 1.5, 1.1, { seed: 41 });
  barredWindow(p, 9.35, 1.62, 1.5, 1.1, { seed: 42, variant: 'curtain' });
  barredWindow(p, 13.3, 1.75, 1.2, 0.95, { seed: 43 });
  // porta de serviço verde-água
  {
    const x = 4.35, w = 1.05, yB = 0.12, h = 2.28;
    p.rect(x - 0.1, yB - 0.04, w + 0.2, h + 0.14, '#173f3a');
    p.rect(x, yB, w, h, p.gradY(yB + h, yB, [[0, '#2a6f62'], [1, '#1c5147']]));
    for (const py of [yB + 0.14, yB + 1.2]) {
      p.rect(x + 0.12, py, w - 0.24, 0.86, 'rgba(0,0,0,0.15)');
      p.rect(x + 0.15, py + 0.03, w - 0.3, 0.03, 'rgba(255,255,255,0.12)');
    }
    p.rect(x + w - 0.2, yB + 1.05, 0.05, 0.26, '#d9b05c');
    p.rect(x - 0.18, 0, w + 0.36, 0.14, '#c7bca6');
    // caixa de correio ao lado
    p.rect(x + w + 0.25, yB + 1.05, 0.34, 0.4, '#8f9790');
    p.rect(x + w + 0.28, yB + 1.34, 0.28, 0.035, 'rgba(0,0,0,0.45)');
    p.rect(x + w + 0.3, yB + 1.16, 0.12, 0.09, '#e9e2c8');
    p.rect(x + w + 0.25, yB + 1.05, 0.34, 0.04, 'rgba(255,255,255,0.45)');
  }
  // relógios/medidores de luz e água
  meterBox(p, 6.55, 1.62, '#cfd3cc');
  meterBox(p, 7.2, 1.5, '#b9bfc2');
  meterBox(p, 11.2, 1.62, '#cfd3cc');
  // pichação leve + cartaz de show na parede
  {
    ctx.save(); ctx.globalAlpha = 0.4; ctx.strokeStyle = '#c9467e'; ctx.lineWidth = 0.05 * ppm; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.X(14.3), p.Y(0.7)); ctx.bezierCurveTo(p.X(14.7), p.Y(1.2), p.X(15.3), p.Y(0.6), p.X(15.8), p.Y(1.05)); ctx.stroke();
    ctx.restore();
    p.rect(11.85, 1.28, 0.62, 0.84, '#efe5c8');
    p.rect(11.9, 1.82, 0.52, 0.22, '#1d6b62');
    p.text('FORRÓ', 12.16, 1.86, 0.085, '#f5e7c2', { weight: 800, align: 'center', spacing: 0.01 });
    p.text('SÁB 22h', 12.16, 1.6, 0.07, '#7d2f24', { weight: 700, align: 'center' });
    p.rect(12.0, 1.34, 0.32, 0.03, 'rgba(30,30,25,0.45)');
    p.rect(12.0, 1.43, 0.24, 0.03, 'rgba(30,30,25,0.35)');
    p.rect(11.85, 1.28, 0.62, 0.03, 'rgba(255,255,255,0.5)');
  }
  // letreiro velho pintado na parede (fantasma) na quina da frente
  ghostText(p, 'ARMAZÉM', 2.6, 2.62, 0.3, '#1b4a44', 0, 0.22);
  // cimalha do térreo (casa com a frente)
  p.rect(0, 3.62, W, 0.2, '#f3ead6');
  p.rect(0, 3.62, W, 0.055, 'rgba(40,55,50,0.42)');
  p.rect(0, 3.785, W, 0.045, 'rgba(255,255,255,0.6)');

  // ----- 2 pavimentos: 4 bays ao longo da profundidade -----
  const centers = [2.1, 5.85, 9.6, 13.25];
  const balconyBays = [1, 3];
  const variants = [['curtain', 'lit'], ['day', 'curtain'], ['lit', 'day'], ['dark', 'curtain']];
  for (let f = 0; f < 2; f++) {
    const fb = BOT.gf + f * BOT.fh;
    p.rect(0, fb - 0.035, W, 0.045, 'rgba(50,80,70,0.2)');
    for (let b = 0; b < centers.length; b++) {
      const cx = centers[b], seed = 900 + f * 31 + b * 13;
      if (balconyBays.includes(b)) {
        neighborWindow(p, cx, fb + 0.14, 1.72, 1.98, {
          frame: '#f6efdd', variant: variants[b][f], seed, leaves: 3, balcony: true,
          laundry: (f === 0 && b === 1) ? ['#f5f0e4', '#e27763', '#72a7c7'] : (f === 1 && b === 3 ? ['#f2c14e', '#f5f0e4'] : null),
        });
      } else {
        neighborWindow(p, cx, fb + 0.82, 1.46, 1.56, {
          frame: '#f6efdd', shutter: '#1f7268', variant: variants[b][f], seed, leaves: 2,
          flower: (f === 1 && b === 0) || (f === 0 && b === 2),
        });
      }
    }
  }
  // manchas de AC + marcas de chuva
  for (const [ax, ay] of [[5.0, 4.35], [8.6, 7.2], [13.9, 4.3]]) {
    const g = p.gradY(ay, ay - 0.9, [[0, 'rgba(40,70,62,0.22)'], [1, 'rgba(40,70,62,0)']]);
    p.rect(ax - 0.3, ay - 0.9, 0.64, 0.9, g);
  }
  for (let i = 0; i < 26; i++) {
    const x = rnd() * W, y = 4.4 + rnd() * 4.4;
    const g = p.gradY(y, y - 1.5, [[0, 'rgba(45,80,70,0.16)'], [1, 'rgba(45,80,70,0)']]);
    p.rect(x, y - 1.5, 0.24 + rnd() * 0.5, 1.5, g);
  }
  // tubulação descendo na quina dos fundos
  downpipe(p, W - 0.34, 9.3, 0.1);
  // cornija superior
  p.rect(0, H - 0.4, W, 0.1, 'rgba(40,65,58,0.32)');
  p.rect(0, H - 0.32, W, 0.32, '#f1e8d4');
  p.rect(0, H - 0.32, W, 0.06, 'rgba(60,45,30,0.35)');
  p.rect(0, H - 0.06, W, 0.06, 'rgba(255,255,255,0.55)');
  for (let x = 0.2; x < W - 0.1; x += 0.38) p.rect(x, H - 0.25, 0.19, 0.1, 'rgba(80,65,45,0.15)');
  // sujeira junto ao chão
  p.rect(0, 0, W, 0.6, p.gradY(0.6, 0, [[0, 'rgba(80,70,50,0)'], [1, 'rgba(80,70,50,0.22)']]));
  addGrain(ctx, c, 733, 0.12, 'overlay');
  return toTexture(c, { name: 'boteco-side' });
}

export function makePadariaSideTexture() {
  const W = PAD.d, H = PAD.h, ppm = 64;
  const c = makeCanvas(W * ppm, H * ppm), ctx = c.getContext('2d');
  const p = new Painter(ctx, W, H, ppm);
  const rnd = mulberry32(841);
  ctx.fillStyle = p.gradY(H, 0, [[0, '#f0b790'], [0.5, '#e7a67f'], [1, '#dc9872']]);
  ctx.fillRect(0, 0, p.wpx, p.hpx);
  addGrain(ctx, c, 842, 0.24, 'overlay');
  for (let i = 0; i < 26; i++) softStain(ctx, rnd() * p.wpx, rnd() * p.hpx, (0.4 + rnd() * 1.6) * ppm, (0.3 + rnd() * 1.0) * ppm, rnd() > 0.5 ? '#8a5a3c' : '#fff0dc', 0.055 + rnd() * 0.06);

  // térreo creme com azulejo
  p.rect(0, 0, W, 3.62, p.gradY(3.62, 0, [[0, '#f6e7cb'], [0.6, '#efdcbc'], [1, '#e2caa4']]));
  p.rect(0, 0, W, 0.2, '#8c7a64');
  p.rect(0, 0.19, W, 0.035, 'rgba(255,255,255,0.25)');
  azulejo(p, 0.02, 0.2, W - 0.04, 0.84, 0.17, 17);
  // janelas com gradil (cozinha / despensa) e porta de serviço
  barredWindow(p, 2.35, 1.58, 1.45, 1.12, { seed: 61, variant: 'curtain' });
  barredWindow(p, 6.55, 1.58, 1.45, 1.12, { seed: 62 });
  meterBox(p, 4.25, 1.55, '#d9d5c8');
  meterBox(p, 4.92, 1.45, '#c3c7c2');
  {
    const x = 9.75, w = 1.2, yB = 0.12, h = 2.22;
    p.rect(x - 0.12, yB - 0.06, w + 0.24, h + 0.16, '#8a8478');
    p.rect(x, yB, w, h, p.gradY(yB + h, yB, [[0, '#a9a698'], [1, '#86847a']]));
    for (let yy = yB + 0.03; yy < yB + h; yy += 0.11) {
      p.rect(x, yy, w, 0.024, 'rgba(255,255,255,0.22)');
      p.rect(x, yy - 0.03, w, 0.03, 'rgba(20,22,20,0.34)');
    }
    p.rect(x - 0.1, yB - 0.06, 0.1, h + 0.16, '#6f6c62');
    p.rect(x + w, yB - 0.06, 0.1, h + 0.16, '#6f6c62');
    p.rect(x - 0.2, 0, w + 0.4, 0.13, '#cdbfa6');
    softStain(ctx, p.X(x + w * 0.35), p.Y(yB + 0.45), 0.5 * ppm, 0.6 * ppm, '#8a4a2a', 0.3);
    // gancho com sacolas penduradas
    p.rect(x + w + 0.35, yB + 1.75, 0.05, 0.05, '#4a4a46');
    p.rect(x + w + 0.22, yB + 1.25, 0.3, 0.48, 'rgba(236,222,188,0.92)');
    p.rect(x + w + 0.24, yB + 1.62, 0.05, 0.14, 'rgba(0,0,0,0.3)');
    p.rect(x + w + 0.42, yB + 1.6, 0.05, 0.16, 'rgba(0,0,0,0.3)');
  }
  // vaso de planta na quina e caixa de ar-condicionado pintada
  p.rect(0.95, 0.0, 0.46, 0.46, '#b25a3f');
  for (let k = 0; k < 7; k++) {
    ctx.fillStyle = k % 2 ? '#3f7a48' : '#5c9460';
    ctx.beginPath(); ctx.arc(p.X(1.18 + Math.cos(k * 1.2) * 0.2), p.Y(0.52 + k * 0.075), (0.11 + (k % 2) * 0.035) * ppm, 0, Math.PI * 2);
    ctx.fill();
  }
  ghostText(p, 'TRIGO & MEL', 6.9, 2.62, 0.3, '#7d2f24', 0, 0.2);

  // cimalha entre pavimentos (casa com a frente 3.62..3.96)
  p.rect(0, 3.62, W, 0.34, '#f5ead4');
  p.rect(0, 3.62, W, 0.06, 'rgba(60,40,25,0.38)');
  p.rect(0, 3.9, W, 0.06, 'rgba(255,255,255,0.55)');
  for (let x = 0.15; x < W - 0.1; x += 0.32) { p.rect(x, 3.69, 0.16, 0.1, 'rgba(90,65,40,0.14)'); p.rect(x, 3.69, 0.16, 0.02, 'rgba(255,255,255,0.5)'); }

  // pavimento superior: 3 janelas com venezianas verdes
  const centers = [2.0, 6.3, 10.6];
  const variants = ['day', 'curtain', 'day'];
  for (let i = 0; i < 3; i++) {
    neighborWindow(p, centers[i], 4.98, 1.34, 1.62, {
      frame: '#f7ecd8', shutter: '#2f6b4f', variant: variants[i], seed: 650 + i * 13, leaves: 2,
      balcony: true, flower: i === 1, laundry: i === 2 ? ['#f5f0e4', '#72a7c7'] : null,
    });
  }
  // AC pintado + sujeira
  p.rect(8.5, 4.32, 0.64, 0.4, '#e9e3d5');
  p.rect(8.5, 4.68, 0.64, 0.05, 'rgba(255,255,255,0.6)');
  p.rect(8.5, 4.3, 0.64, 0.04, 'rgba(50,35,20,0.4)');
  for (let yy = 4.38; yy < 4.66; yy += 0.055) p.rect(8.54, yy, 0.56, 0.018, 'rgba(100,95,85,0.5)');
  const gac = p.gradY(4.3, 3.6, [[0, 'rgba(70,55,38,0.2)'], [1, 'rgba(70,55,38,0)']]);
  p.rect(8.52, 3.6, 0.3, 0.7, gac);
  downpipe(p, 0.3, 6.95, 0.1);
  p.rect(0, 7.2, W, 0.1, 'rgba(60,42,28,0.25)');
  p.rect(0, 7.26, W, 0.34, '#f3e6cd');
  p.rect(0, 7.26, W, 0.05, 'rgba(60,40,24,0.35)');
  p.rect(0, 7.55, W, 0.05, 'rgba(255,255,255,0.55)');
  for (let i = 0; i < 12; i++) {
    const x = rnd() * W;
    const g = p.gradY(7.2, 6.1, [[0, 'rgba(80,55,35,0.16)'], [1, 'rgba(80,55,35,0)']]);
    p.rect(x, 6.1, 0.35 + rnd() * 0.5, 1.1, g);
  }
  p.rect(0, 0, W, 0.5, p.gradY(0.5, 0, [[0, 'rgba(80,60,40,0)'], [1, 'rgba(80,60,40,0.2)']]));
  addGrain(ctx, c, 843, 0.12, 'overlay');
  return toTexture(c, { name: 'padaria-side' });
}
