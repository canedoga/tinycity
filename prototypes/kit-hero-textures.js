// Texturas procedurais "HD" da fachada do Mercado Ondina (prédio real OSM/DATA.RIO).
// Regra da casa: forma real + arte própria desenhada por código (kit modular).
import {
  BUILDING as B, PAL, Painter, makeCanvas, toTexture, addGrain, softStain, hexA, mulberry32, drawGlass,
} from './kit-core.js';

export const FRONT_BALCONY_BAYS = [1, 3, 5, 7, 9];
export const FRONT_WINDOW_BAYS = [0, 2, 4, 6, 8];
export const SIDE_BALCONY_BAYS = [1, 3];
export const SIDE_WINDOW_BAYS = [0, 2];

// Posições determinísticas de ar-condicionado (para casar mancha na textura + caixa 3D)
export const FRONT_AC = FRONT_WINDOW_BAYS.flatMap((bay) => {
  const k = bay / 2;
  return [0, 1, 2].map((j) => ({ bay, floor: (k * 3 + j * 4) % B.FLOORS }));
});
export const SIDE_AC = [
  { bay: 0, floor: 2 }, { bay: 0, floor: 6 }, { bay: 0, floor: 10 },
  { bay: 2, floor: 4 }, { bay: 2, floor: 9 },
];

const PPM = 80;

function wallBase(p, seed, wallColor = PAL.wall) {
  const { ctx } = p;
  ctx.fillStyle = p.gradY(B.Y_ROOF, 0, [
    [0, '#f3e2c1'], [0.35, wallColor], [0.75, '#e6cda2'], [1, '#dcc196'],
  ]);
  ctx.fillRect(0, 0, p.wpx, p.hpx);
  addGrain(ctx, ctx.canvas, seed, 0.26, 'overlay');
  // Grandes manchas de umidade / repintura
  const rnd = mulberry32(seed + 7);
  for (let i = 0; i < 26; i++) {
    softStain(ctx, rnd() * p.wpx, rnd() * p.hpx, (1.5 + rnd() * 4) * p.ppm, (1 + rnd() * 3) * p.ppm,
      rnd() > 0.5 ? '#8a6a45' : '#fff6e6', 0.05 + rnd() * 0.06);
  }
  // Faixa de respingo/umidade perto do chão
  const g = p.gradY(1.6, 0, [[0, 'rgba(90,70,45,0)'], [1, 'rgba(90,70,45,0.22)']]);
  p.rect(0, 0, B.W, 1.6, g);
}

function cracks(ctx, p, seed, n = 7, region = [0, B.Y_ROOF * 0.55, B.W, B.Y_ROOF * 0.45]) {
  const rnd = mulberry32(seed + 31);
  for (let i = 0; i < n; i++) {
    let x = region[0] + rnd() * region[2], y = region[1] + rnd() * region[3];
    ctx.strokeStyle = 'rgba(70,55,40,0.22)'; ctx.lineWidth = 0.018 * p.ppm;
    ctx.beginPath(); ctx.moveTo(p.X(x), p.Y(y));
    const steps = 4 + Math.floor(rnd() * 5);
    for (let s = 0; s < steps; s++) {
      x += (rnd() - 0.5) * 0.55; y -= rnd() * 0.45;
      ctx.lineTo(p.X(x), p.Y(y));
    }
    ctx.stroke();
  }
}

function grimeBelow(p, x, yTop, w, len, alpha = 0.18) {
  const g = p.gradY(yTop, yTop - len, [[0, `rgba(78,62,42,${alpha})`], [1, 'rgba(78,62,42,0)']]);
  p.rect(x, yTop - len, w, len, g);
}

// Janela de apartamento: moldura, verga, vidro, cortina, persiana, peitoril e sujeira
function drawUpperWindow(p, bx, bayW, fb, idx, rnd) {
  const w = 1.72, h = 1.42;
  const x = bx + (bayW - w) / 2;
  const y = fb + 0.95;
  // sombra da verga na parede
  p.rect(x - 0.22, y + h + 0.16, w + 0.44, 0.14, 'rgba(60,45,30,0.12)');
  // moldura externa clara (com chanfro)
  p.rect(x - 0.15, y - 0.12, w + 0.30, h + 0.30, PAL.trim);
  p.rect(x - 0.15, y + h + 0.06, w + 0.30, 0.12, 'rgba(255,255,255,0.55)');
  p.rect(x - 0.15, y - 0.12, w + 0.30, 0.10, 'rgba(95,75,50,0.25)');
  // vão
  p.rect(x, y, w, h, '#232a2f');
  const variants = ['day', 'day', 'lit', 'curtain', 'day', 'blind', 'tv', 'lit', 'day', 'curtain', 'dark'];
  const variant = variants[(idx * 3 + 1) % variants.length];
  drawGlass(p, x + 0.035, y + 0.035, w - 0.07, h - 0.07, variant, rnd);

  // Esquadrias (2 folhas + travessa superior)
  const fr = rnd() > 0.3 ? '#e9e0cf' : '#6c5a45';
  p.rect(x + w / 2 - 0.035, y, 0.07, h, fr);
  p.rect(x, y + h * 0.72, w, 0.055, fr);
  // Brilho nas esquadrias
  p.rect(x + w / 2 - 0.035, y, 0.018, h, 'rgba(255,255,255,0.35)');

  // Bomba de rolô (caixa acima da janela) — clássico carioca
  p.rect(x - 0.20, y + h + 0.14, w + 0.40, 0.20, '#efe4cf');
  p.rect(x - 0.20, y + h + 0.14, w + 0.40, 0.045, 'rgba(90,70,45,0.28)');
  p.rect(x - 0.20, y + h + 0.30, w + 0.40, 0.035, 'rgba(255,255,255,0.5)');
  if (rnd() > 0.55) {
    p.text('ROLÔ', x + 0.03, y + h + 0.185, 0.075, 'rgba(110,90,70,0.55)', { weight: 700, spacing: 0.012 });
  }

  // Peitoril + sombra
  p.rect(x - 0.18, y - 0.10, w + 0.36, 0.085, '#fbf2df');
  p.rect(x - 0.16, y - 0.14, w + 0.32, 0.05, 'rgba(66,50,34,0.35)');
  // Escorrido de chuva sob o peitoril
  grimeBelow(p, x + 0.05, y - 0.14, 0.28, 0.55, 0.12);
  grimeBelow(p, x + w - 0.5, y - 0.14, 0.34, 0.8, 0.09);
}

// Porta-balcão de vidro (varanda)
function drawBalconyDoor(p, bx, bayW, fb, idx, rnd) {
  const w = 2.42, h = 2.0;
  const x = bx + (bayW - w) / 2;
  const y = fb + 0.12;
  // Sombra projetada pela laje da varanda de cima
  const g = p.gradY(y + h + 0.14, y + h - 0.55, [[0, 'rgba(40,30,20,0.28)'], [1, 'rgba(40,30,20,0)']]);
  p.rect(bx + 0.1, y + h - 0.55, bayW - 0.2, 0.69, g);
  // moldura
  p.rect(x - 0.12, y - 0.04, w + 0.24, h + 0.16, PAL.trim);
  p.rect(x - 0.12, y + h + 0.04, w + 0.24, 0.08, 'rgba(255,255,255,0.5)');
  p.rect(x, y, w, h, '#20272c');
  const variants = ['day', 'lit', 'day', 'curtain', 'day', 'lit', 'blind', 'tv'];
  const variant = variants[(idx * 2 + 3) % variants.length];
  drawGlass(p, x + 0.035, y + 0.035, w - 0.07, h - 0.07, variant, rnd);
  // 3 ou 4 folhas de correr
  const leaves = rnd() > 0.5 ? 3 : 4;
  const fr = '#e8dfcd';
  for (let i = 1; i < leaves; i++) p.rect(x + (w * i) / leaves - 0.032, y, 0.064, h, fr);
  p.rect(x, y + h * 0.78, w, 0.05, fr);
  // Sombra da esquadria
  for (let i = 1; i < leaves; i++) p.rect(x + (w * i) / leaves + 0.032, y, 0.035, h, 'rgba(0,0,0,0.25)');
  // Trilho inferior
  p.rect(x - 0.12, y - 0.08, w + 0.24, 0.09, '#d5cab6');
}

// Janela de loja com interior quente (hortifruti/padaria/adega)
function drawShopInterior(p, x, y, w, h, seed, kind = 'mixed') {
  const ctx = p.ctx;
  const rnd = mulberry32(seed);
  p.clipRect(x, y, w, h, () => {
    // Fundo quente
    p.rect(x, y, w, h, p.gradY(y + h, y, [
      [0, '#fff0c9'], [0.3, '#f6d79b'], [0.65, '#d59a5e'], [1, '#8a5a36'],
    ]));
    // Teto com luminárias pendentes
    p.rect(x, y + h * 0.86, w, h * 0.14, '#f8e5bd');
    for (let i = 0; i < 5; i++) {
      const lx = x + w * (0.1 + i * 0.2) + (rnd() - 0.5) * 0.15;
      const ly = y + h * 0.86;
      p.rect(lx - 0.015, ly, 0.03, 0.18, 'rgba(70,52,30,0.7)');
      softStain(ctx, p.X(lx), p.Y(ly - 0.04), 0.42 * p.ppm, 0.26 * p.ppm, '#ffe7a4', 0.95);
      p.rect(lx - 0.14, ly - 0.1, 0.28, 0.1, '#3a3024');
      softStain(ctx, p.X(lx), p.Y(ly - 0.14), 0.2 * p.ppm, 0.12 * p.ppm, '#fff6d8', 1);
    }
    // Prateleiras ao fundo com produtos coloridos
    const rows = [[y + h * 0.44, h * 0.16], [y + h * 0.62, h * 0.15], [y + h * 0.26, h * 0.15]];
    const prodCols = ['#d8443c', '#f2b233', '#3d8f5a', '#3476b8', '#e77b2f', '#f4e6c8', '#9c4f9e', '#c6d94e', '#f28ca0'];
    for (const [ry, rh] of rows) {
      p.rect(x, ry - 0.03, w, 0.05, 'rgba(60,38,20,0.65)');
      let px0 = x + 0.08;
      while (px0 < x + w - 0.12) {
        const pw = 0.07 + rnd() * 0.13;
        const ph = rh * (0.45 + rnd() * 0.4);
        p.rect(px0, ry, Math.min(pw, x + w - 0.1 - px0), ph, prodCols[Math.floor(rnd() * prodCols.length)]);
        p.rect(px0, ry, Math.min(pw, x + w - 0.1 - px0), ph * 0.16, 'rgba(255,255,255,0.35)');
        px0 += pw + 0.025;
      }
    }
    // Balcão de hortifruti na base: caixotes com frutas
    p.rect(x, y + h * 0.08, w, h * 0.17, '#6b4526');
    const bins = Math.max(5, Math.floor(w / 0.62));
    const binW = w / bins;
    for (let i = 0; i < bins; i++) {
      const bx0 = x + i * binW + 0.035;
      const bw = binW - 0.07;
      p.rect(bx0, y + h * 0.11, bw, h * 0.105, '#9a6a38');
      p.rect(bx0, y + h * 0.205, bw, 0.06, '#d9b077');
      const fruitCols = ['#f28a1e', '#f6c42c', '#c62828', '#4e9c3b', '#6a9c3a', '#8e3b8e', '#e85d75', '#e9c23c'];
      const fc = fruitCols[Math.floor(rnd() * fruitCols.length)];
      for (let k = 0; k < 26; k++) {
        const fx = bx0 + rnd() * bw, fy = y + h * 0.12 + rnd() * h * 0.075;
        ctx.fillStyle = fc; ctx.beginPath();
        ctx.arc(p.X(fx), p.Y(fy), (0.035 + rnd() * 0.02) * p.ppm, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath();
        ctx.arc(p.X(fx - 0.012), p.Y(fy + 0.012), 0.012 * p.ppm, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Piso de ladrilho no rodapé
    p.rect(x, y, w, h * 0.07, '#b9a58a');
    // Silhueta de atendente/balcão
    if (kind !== 'flowers') {
      const px0 = x + w * (0.2 + rnd() * 0.55);
      p.rect(px0, y + h * 0.09, 0.32, h * 0.5, 'rgba(45,30,20,0.42)');
      ctx.fillStyle = 'rgba(45,30,20,0.42)'; ctx.beginPath();
      ctx.arc(p.X(px0 + 0.16), p.Y(y + h * 0.9), 0.17 * p.ppm, 0, Math.PI * 2); ctx.fill();
    }
  });
}

// Janela de loja completa: moldura verde, interior, reflexo e adesivos
function drawShopWindow(p, x, yB, w, h, seed, kind = 'mixed') {
  const ctx = p.ctx;
  const rnd = mulberry32(seed);
  // Moldura verde escura com friso
  p.rect(x - 0.11, yB - 0.10, w + 0.22, h + 0.22, PAL.greenDeep);
  p.rect(x - 0.11, yB + h + 0.06, w + 0.22, 0.06, '#2b8170');
  p.rect(x - 0.11, yB - 0.10, w + 0.22, 0.05, 'rgba(0,0,0,0.35)');
  drawShopInterior(p, x, yB, w, h, seed, kind);
  // Reflexos de vidro
  p.clipRect(x, yB, w, h, () => {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = 'rgba(200,225,238,0.20)';
    ctx.beginPath();
    ctx.moveTo(p.X(x + w * 0.08), p.Y(yB + h)); ctx.lineTo(p.X(x + w * 0.26), p.Y(yB + h));
    ctx.lineTo(p.X(x + w * 0.16), p.Y(yB)); ctx.lineTo(p.X(x - 0.02 + w * 0.02), p.Y(yB));
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(200,225,238,0.10)';
    ctx.beginPath();
    ctx.moveTo(p.X(x + w * 0.72), p.Y(yB + h)); ctx.lineTo(p.X(x + w * 0.80), p.Y(yB + h));
    ctx.lineTo(p.X(x + w * 0.70), p.Y(yB)); ctx.lineTo(p.X(x + w * 0.62), p.Y(yB));
    ctx.closePath(); ctx.fill();
    ctx.restore();
    // Sombra interna do topo
    p.rect(x, yB + h * 0.86, w, h * 0.14, p.gradY(yB + h, yB + h * 0.86, [[0, 'rgba(20,15,10,0.4)'], [1, 'rgba(20,15,10,0)']]));
  });
  // Montantes verticais (2 ou 3 panos)
  const panes = w > 3.4 ? 2 : 2;
  for (let i = 1; i < panes; i++) {
    p.rect(x + (w * i) / panes - 0.028, yB, 0.056, h, PAL.greenDeep);
    p.rect(x + (w * i) / panes + 0.028, yB, 0.028, h, 'rgba(0,0,0,0.35)');
  }
  // Adesivo redondo na porta/vidro
  if (kind === 'mixed' && rnd() > 0.35) {
    const cx = x + w * (0.2 + rnd() * 0.6), cy = yB + h * 0.72, r = 0.2;
    ctx.fillStyle = 'rgba(244,233,207,0.9)';
    ctx.beginPath(); ctx.arc(p.X(cx), p.Y(cy), r * p.ppm, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PAL.green; ctx.lineWidth = 0.012 * p.ppm;
    ctx.beginPath(); ctx.arc(p.X(cx), p.Y(cy), (r - 0.025) * p.ppm, 0, Math.PI * 2); ctx.stroke();
    p.text('AQUI', cx, cy - 0.055, 0.075, PAL.green, { weight: 800, align: 'center', spacing: 0.006 });
  }
  if (kind === 'mixed') {
    // Pequeno lettering "ENTREGA" no vidro
    p.text('ENTREGA', x + w - 0.22, yB + 0.18, 0.11, 'rgba(244,233,207,0.85)', { weight: 800, align: 'right', spacing: 0.012 });
  }
  // Luz quente vazando na calçada: faixa suave sob a vitrine
}

function drawEmblem(p, cx, cy, r) {
  const ctx = p.ctx;
  ctx.fillStyle = PAL.cream;
  ctx.beginPath(); ctx.arc(p.X(cx), p.Y(cy), r * p.ppm, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PAL.greenDeep; ctx.lineWidth = 0.045 * p.ppm;
  ctx.beginPath(); ctx.arc(p.X(cx), p.Y(cy), (r - 0.055) * p.ppm, 0, Math.PI * 2); ctx.stroke();
  // sol + duas ondas (Ondina)
  ctx.fillStyle = '#e0903f';
  ctx.beginPath(); ctx.arc(p.X(cx), p.Y(cy + r * 0.18), r * 0.3 * p.ppm, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PAL.greenDeep; ctx.lineWidth = 0.045 * p.ppm; ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    const yy = cy - r * (0.12 + i * 0.25);
    ctx.beginPath();
    ctx.moveTo(p.X(cx - r * 0.55), p.Y(yy));
    ctx.quadraticCurveTo(p.X(cx - r * 0.22), p.Y(yy + r * 0.16), p.X(cx), p.Y(yy));
    ctx.quadraticCurveTo(p.X(cx + r * 0.22), p.Y(yy - r * 0.16), p.X(cx + r * 0.55), p.Y(yy));
    ctx.stroke();
  }
}

function signBand(p, width, textX, textSize, sideLabel) {
  const { ctx } = p;
  // placa verde
  p.rect(0, 3.28, width, 0.92, PAL.green);
  p.rect(0, 3.28, width, 0.10, 'rgba(0,0,0,0.32)');
  p.rect(0, 3.28, width, 0.045, PAL.cream);
  p.rect(0, 4.155, width, 0.045, PAL.cream);
  p.rect(0, 3.28, width, 0.012, 'rgba(255,255,255,0.22)');
  // gradiente sutil na placa
  p.rect(0, 3.32, width, 0.86, p.gradY(4.15, 3.3, [[0, 'rgba(255,255,255,0.08)'], [0.6, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.18)']]));
  if (sideLabel) {
    drawEmblem(p, 1.05, 3.74, 0.3);
    p.text(sideLabel, 1.58, 3.64, 0.40, PAL.cream, { weight: 800, spacing: 0.05, shadow: 'rgba(0,0,0,0.45)', shadowBlur: 0.025 });
    p.text('HORTIFRÚTI  ·  PADARIA  ·  ADEGA', 1.62, 3.43, 0.13, 'rgba(244,230,200,0.82)', { weight: 600, spacing: 0.03 });
  } else {
    drawEmblem(p, 1.05, 3.74, 0.3);
  }
  // linha divisória e texto lateral
  if (!sideLabel) {
    p.text('HORTIFRÚTI  ·  PADARIA', 27.0, 3.70, 0.22, 'rgba(244,230,200,0.9)', { weight: 700, spacing: 0.03 });
    p.text('ADEGA  ·  ENTREGA', 27.0, 3.42, 0.17, 'rgba(244,230,200,0.72)', { weight: 600, spacing: 0.03 });
    p.rect(25.85, 3.42, 0.025, 0.62, 'rgba(244,230,200,0.45)');
  }
}

function drawPilasters(p, width, bays, bayW, yTop) {
  for (let b = 0; b <= bays; b++) {
    const x = b * bayW;
    const w = 0.24;
    const x0 = Math.max(0.02, Math.min(width - w - 0.02, x - w / 2));
    p.rect(x0, B.GF, w, yTop - B.GF, hexA('#f8edd8', 0.45));
    p.rect(x0, B.GF, 0.04, yTop - B.GF, 'rgba(255,255,255,0.55)');
    p.rect(x0 + w - 0.04, B.GF, 0.04, yTop - B.GF, 'rgba(95,72,45,0.28)');
  }
}

// ---------- FACHADA FRONTAL (Rua Barata Ribeiro) ----------
export function makeHeroFrontTexture() {
  const ppm = PPM;
  const cw = Math.round(B.W * ppm), ch = Math.round(B.Y_ROOF * ppm);
  const c = makeCanvas(cw, ch);
  const ctx = c.getContext('2d');
  const p = new Painter(ctx, B.W, B.Y_ROOF, ppm);
  wallBase(p, 101);

  // Ghost sign bem sutil (publicidade antiga pintada)
  ctx.save(); ctx.globalAlpha = 0.06;
  p.text('CAFÉ ONDINA', 23.0, 20.5, 2.3, '#4a3a2a', { weight: 900, align: 'center', spacing: 0.12 });
  ctx.restore();

  // Pavimentos superiores
  for (let f = 0; f < B.FLOORS; f++) {
    const fb = B.GF + f * B.FH;
    // linha de sombra da laje/pavimento
    p.rect(0, fb - 0.035, B.W, 0.045, 'rgba(80,58,34,0.16)');
    for (let b = 0; b < B.FRONT_BAYS; b++) {
      const bx = b * B.FRONT_BAY_W;
      const rnd = mulberry32(1000 + f * 37 + b * 13);
      if (FRONT_BALCONY_BAYS.includes(b)) {
        drawBalconyDoor(p, bx, B.FRONT_BAY_W, fb, f * 10 + b, rnd);
        // sombra/umidade sob a laje da varanda (a laje 3D reforça)
        const g = p.gradY(fb + 0.10, fb - 0.45, [[0, 'rgba(50,36,22,0.16)'], [1, 'rgba(50,36,22,0)']]);
        p.rect(bx + 0.15, fb - 0.45, B.FRONT_BAY_W - 0.3, 0.55, g);
      } else {
        drawUpperWindow(p, bx, B.FRONT_BAY_W, fb, f * 10 + b, rnd);
      }
    }
  }
  // Sujeira sob cada ar-condicionado (casa com a caixa 3D)
  for (const ac of FRONT_AC) {
    const bx = ac.bay * B.FRONT_BAY_W + B.FRONT_BAY_W / 2;
    const fb = B.GF + ac.floor * B.FH;
    grimeBelow(p, bx - 0.34, fb + 0.25, 0.68, 0.65, 0.20);
    p.rect(bx - 0.5, fb + 0.68, 1.0, 0.08, 'rgba(50,38,26,0.25)');
  }
  // Pilastras verticais
  drawPilasters(p, B.W, B.FRONT_BAYS, B.FRONT_BAY_W, B.Y_ROOF - 0.32);

  // Cornija superior
  p.rect(0, B.Y_ROOF - 0.32, B.W, 0.32, PAL.trim);
  p.rect(0, B.Y_ROOF - 0.36, B.W, 0.06, 'rgba(80,60,38,0.3)');
  p.rect(0, B.Y_ROOF - 0.06, B.W, 0.06, 'rgba(255,255,255,0.55)');

  // ------- TÉRREO COMERCIAL -------
  // parede verde + rodapé
  p.rect(0, 0, B.W, B.GF, p.gradY(B.GF, 0, [[0, '#16594d'], [0.5, PAL.green], [1, PAL.greenDeep]]));
  // rodapé de pedra
  p.rect(0, 0, B.W, 0.26, '#3a3d3b');
  p.rect(0, 0.22, B.W, 0.05, 'rgba(255,255,255,0.12)');
  // faixa de azulejo (wainscot) entre 0.26 e 0.92
  const tY0 = 0.26, tY1 = 0.94;
  p.rect(0, tY0, B.W, tY1 - tY0, '#f3ead8');
  const tileW = 0.18, tileH = 0.17;
  ctx.save();
  ctx.strokeStyle = 'rgba(40,95,105,0.35)'; ctx.lineWidth = 0.012 * ppm;
  for (let tx = 0; tx < B.W; tx += tileW) {
    ctx.beginPath(); ctx.moveTo(p.X(tx), p.Y(tY0)); ctx.lineTo(p.X(tx), p.Y(tY1)); ctx.stroke();
  }
  for (let ty = tY0; ty <= tY1; ty += tileH) {
    ctx.beginPath(); ctx.moveTo(p.X(0), p.Y(ty)); ctx.lineTo(p.X(B.W), p.Y(ty)); ctx.stroke();
  }
  ctx.restore();
  // motivos azuis em alguns azulejos
  const trnd = mulberry32(55);
  for (let tx = 0.09; tx < B.W; tx += tileW) {
    for (let ty = tY0 + 0.085; ty < tY1; ty += tileH) {
      if (trnd() > 0.72) {
        ctx.strokeStyle = 'rgba(40,105,130,0.28)'; ctx.lineWidth = 0.018 * ppm;
        ctx.beginPath(); ctx.arc(p.X(tx), p.Y(ty), 0.038 * ppm, 0, Math.PI * 2); ctx.stroke();
      }
    }
  }
  // fundo verde atrás das vitrines (entre 0.94 e 3.28)
  p.rect(0, 0.94, B.W, 2.34, p.gradY(3.28, 0.94, [[0, '#145246'], [1, '#0d4038']]));
  // detalhe: faixa de azulejo até acima da vitrine? não; rodapé branco fino
  p.rect(0, 0.94, B.W, 0.045, PAL.cream);

  // Vitrines: bays 0..6 e 8..9; entrada no bay 7
  for (let b = 0; b < B.FRONT_BAYS; b++) {
    const bx = b * B.FRONT_BAY_W;
    if (b === 7) {
      drawEntrance(p, bx, B.FRONT_BAY_W);
    } else {
      const wx = bx + 0.30, ww = B.FRONT_BAY_W - 0.60;
      drawShopWindow(p, wx, 1.18, ww, 1.85, 500 + b * 17, b >= 8 ? 'flowers' : 'mixed');
      // luz quente da vitrine derramando na calçada (faixa clara no rodapé)
    }
  }
  // Pilastras do térreo (verde com friso creme)
  for (let b = 0; b <= B.FRONT_BAYS; b++) {
    const x = b * B.FRONT_BAY_W;
    const w = 0.30;
    const x0 = Math.max(0, Math.min(B.W - w, x - w / 2));
    p.rect(x0, 0.26, w, 3.02, PAL.greenDeep);
    p.rect(x0, 0.26, 0.05, 3.02, 'rgba(255,255,255,0.14)');
    p.rect(x0 + w - 0.05, 0.26, 0.05, 3.02, 'rgba(0,0,0,0.32)');
    // capitel creme
    p.rect(x0 - 0.02, 3.16, w + 0.04, 0.12, PAL.cream);
    p.rect(x0 - 0.02, 0.90, w + 0.04, 0.08, PAL.cream);
  }
  // Placa / letreiro
  signBand(p, B.W, 15.0, 0.58, null);
  // Try to fit main title nicely: re-draw emblem + title bigger
  p.text('MERCADO ONDINA', 1.70, 3.56, 0.52, PAL.cream, {
    weight: 900, spacing: 0.075, shadow: 'rgba(0,0,0,0.5)', shadowBlur: 0.03, shadowY: 0.03,
  });
  // letreiro menor "502" perto da quina
  p.text('Nº 502', 42.4, 3.62, 0.2, 'rgba(244,230,200,0.78)', { weight: 700, align: 'center', spacing: 0.04 });
  // cornija sobre a placa
  p.rect(0, 4.16, B.W, 0.14, PAL.trim);
  p.rect(0, 4.13, B.W, 0.05, 'rgba(80,58,34,0.35)');

  // Manchas de sujeira gerais + rachaduras
  const rnd = mulberry32(88);
  for (let i = 0; i < 22; i++) {
    const x = rnd() * B.W;
    softStain(ctx, p.X(x), p.Y(B.GF + rnd() * (B.Y_ROOF - B.GF)), (0.5 + rnd() * 1.4) * ppm, (0.3 + rnd() * 0.9) * ppm, '#7a6040', 0.07);
  }
  cracks(ctx, p, 404, 9);
  // sujeirinha no topo
  const topG = p.gradY(B.Y_ROOF, B.Y_ROOF - 1.4, [[0, 'rgba(80,62,40,0.18)'], [1, 'rgba(80,62,40,0)']]);
  p.rect(0, B.Y_ROOF - 1.4, B.W, 1.4, topG);
  addGrain(ctx, c, 202, 0.13, 'overlay');

  const texture = toTexture(c, { name: 'hero-front' });
  return { canvas: c, texture };
}

function drawEntrance(p, bx, bayW) {
  const ctx = p.ctx;
  const cx = bx + bayW / 2;
  const ow = 2.65, oh = 2.48, oy = 0.16;
  // soleira / degrau claro
  p.rect(cx - ow / 2 - 0.25, 0.0, ow + 0.5, 0.22, '#d9d0bd');
  p.rect(cx - ow / 2 - 0.25, 0.16, ow + 0.5, 0.06, 'rgba(255,255,255,0.5)');
  // moldura verde escura
  p.rect(cx - ow / 2 - 0.12, oy - 0.04, ow + 0.24, oh + 0.72, PAL.greenDeep);
  // transom (bandeira de vidro) acima da porta
  p.rect(cx - ow / 2, oy + oh + 0.08, ow, 0.42, '#1f2a2d');
  drawGlass(p, cx - ow / 2 + 0.03, oy + oh + 0.11, ow - 0.06, 0.36, 'lit', mulberry32(9));
  p.text('ABERTO', cx, oy + oh + 0.22, 0.16, '#ffd27a', { weight: 800, align: 'center', spacing: 0.04, shadow: 'rgba(0,0,0,0.6)', shadowBlur: 0.02 });
  // batente
  p.rect(cx - ow / 2, oy, 0.10, oh, '#0a2f29');
  p.rect(cx + ow / 2 - 0.10, oy, 0.10, oh, '#0a2f29');
  p.rect(cx - 0.05, oy, 0.10, oh, '#0a2f29');
  // duas folhas de vidro com interior
  const lw = (ow - 0.20) / 2;
  for (let i = 0; i < 2; i++) {
    const x = cx - ow / 2 + 0.10 + i * lw;
    drawShopInterior(p, x, oy, lw - 0.06, oh, 700 + i * 7, 'mixed');
  }
  // reflexos
  p.clipRect(cx - ow / 2 + 0.1, oy, ow - 0.2, oh, () => {
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = 'rgba(200,225,238,0.18)';
    ctx.beginPath();
    ctx.moveTo(p.X(cx - 0.7), p.Y(oy + oh)); ctx.lineTo(p.X(cx - 0.2), p.Y(oy + oh));
    ctx.lineTo(p.X(cx - 0.9), p.Y(oy)); ctx.lineTo(p.X(cx - 1.4), p.Y(oy));
    ctx.closePath(); ctx.fill();
    ctx.restore();
  });
  // faixa de segurança / puxadores desenhados (3D virá depois)
  p.rect(cx - ow / 2 + 0.14, oy + 0.95, ow - 0.28, 0.035, 'rgba(244,230,200,0.5)');
  // tapete
  p.rect(cx - 0.8, 0.19, 1.6, 0.028, '#3d4c47');
  // placa de horário ao lado direito
  p.rect(cx + 1.55, 1.35, 0.4, 0.5, '#f4e6c8');
  p.text('07', cx + 1.75, 1.65, 0.13, PAL.green, { weight: 800, align: 'center' });
  p.text('22h', cx + 1.75, 1.45, 0.12, PAL.green, { weight: 800, align: 'center' });
}

// ---------- FACHADA LATERAL (face +x, do canto para o fundo) ----------
export function makeHeroSideTexture() {
  const ppm = PPM;
  const cw = Math.round(B.D * ppm), ch = Math.round(B.Y_ROOF * ppm);
  const c = makeCanvas(cw, ch);
  const ctx = c.getContext('2d');
  const p = new Painter(ctx, B.D, B.Y_ROOF, ppm);
  wallBase(p, 303);

  // Mural fantasma bem apagado
  ctx.save(); ctx.globalAlpha = 0.075;
  p.text('ONDINA', B.D / 2, 15.4, 2.7, '#33544c', { weight: 900, align: 'center', spacing: 0.15 });
  ctx.restore();

  for (let f = 0; f < B.FLOORS; f++) {
    const fb = B.GF + f * B.FH;
    p.rect(0, fb - 0.035, B.D, 0.045, 'rgba(80,58,34,0.16)');
    for (let b = 0; b < B.SIDE_BAYS; b++) {
      const bx = b * B.SIDE_BAY_W;
      const rnd = mulberry32(3000 + f * 29 + b * 11);
      if (SIDE_BALCONY_BAYS.includes(b)) {
        drawBalconyDoor(p, bx, B.SIDE_BAY_W, fb, f * 4 + b, rnd);
        const g = p.gradY(fb + 0.10, fb - 0.45, [[0, 'rgba(50,36,22,0.16)'], [1, 'rgba(50,36,22,0)']]);
        p.rect(bx + 0.15, fb - 0.45, B.SIDE_BAY_W - 0.3, 0.55, g);
      } else {
        drawUpperWindow(p, bx, B.SIDE_BAY_W, fb, f * 4 + b + 50, rnd);
      }
    }
  }
  for (const ac of SIDE_AC) {
    const bx = ac.bay * B.SIDE_BAY_W + B.SIDE_BAY_W / 2;
    const fb = B.GF + ac.floor * B.FH;
    grimeBelow(p, bx - 0.34, fb + 0.25, 0.68, 0.7, 0.2);
  }
  drawPilasters(p, B.D, B.SIDE_BAYS, B.SIDE_BAY_W, B.Y_ROOF - 0.32);
  // cornija
  p.rect(0, B.Y_ROOF - 0.32, B.D, 0.32, PAL.trim);
  p.rect(0, B.Y_ROOF - 0.36, B.D, 0.06, 'rgba(80,60,38,0.3)');
  p.rect(0, B.Y_ROOF - 0.06, B.D, 0.06, 'rgba(255,255,255,0.55)');

  // ---- TÉRREO LATERAL ----
  p.rect(0, 0, B.D, B.GF, p.gradY(B.GF, 0, [[0, '#16594d'], [0.5, PAL.green], [1, PAL.greenDeep]]));
  p.rect(0, 0, B.D, 0.26, '#3a3d3b');
  // bay 0: vitrine da quina (flores/hortifruti)
  const w0x = 0.28, w0w = B.SIDE_BAY_W - 0.62;
  drawShopWindow(p, w0x, 1.18, w0w, 1.85, 811, 'flowers');
  // bay 1: porta de enrolar metálica (depósito/entregas)
  {
    const bx = 1 * B.SIDE_BAY_W, x = bx + 0.42, w = B.SIDE_BAY_W - 0.84;
    // moldura
    p.rect(x - 0.12, 0.10, w + 0.24, 2.95, '#1d2b2a');
    // cortina metálica com ripas
    p.rect(x, 0.14, w, 2.82, p.gradY(2.96, 0.14, [[0, '#a9a694'], [0.5, '#8b8979'], [1, '#6c6b5e']]));
    for (let yy = 0.16; yy < 2.96; yy += 0.115) {
      p.rect(x, yy, w, 0.028, 'rgba(255,255,255,0.2)');
      p.rect(x, yy - 0.03, w, 0.03, 'rgba(20,22,20,0.35)');
    }
    // pichação/stencil "ENTREGAS" e seta
    p.text('ENTREGAS', x + w / 2, 1.75, 0.3, 'rgba(244,230,200,0.72)', { weight: 900, align: 'center', spacing: 0.05 });
    p.text('MERCADO ONDINA', x + w / 2, 1.40, 0.15, 'rgba(244,230,200,0.55)', { weight: 700, align: 'center', spacing: 0.04 });
    // puxador
    p.rect(x + w / 2 - 0.1, 0.16, 0.2, 0.08, '#2a2d2c');
    // manchas de ferrugem
    softStain(ctx, p.X(x + 0.3), p.Y(0.7), 0.6 * ppm, 0.9 * ppm, '#7a4a2a', 0.22);
  }
  // bay 2: porta de serviço + medidores + tubulação
  {
    const bx = 2 * B.SIDE_BAY_W;
    // porta de metal
    p.rect(bx + 1.05, 0.14, 1.05, 2.2, '#c4b89f');
    p.rect(bx + 1.05, 0.14, 1.05, 2.2, p.gradY(2.34, 0.14, [[0, 'rgba(255,255,255,0.25)'], [1, 'rgba(70,55,35,0.2)']]));
    p.rect(bx + 1.0, 2.30, 1.15, 0.1, '#9d927c');
    p.rect(bx + 2.0, 1.15, 0.07, 0.12, '#3b3a36');
    p.text('SERVIÇO', bx + 1.575, 2.0, 0.11, '#4a4234', { weight: 800, align: 'center', spacing: 0.02 });
    // caixas de medidor / correio
    p.rect(bx + 0.25, 1.45, 0.62, 0.75, '#d7d0bf');
    p.rect(bx + 0.25, 1.45, 0.62, 0.75, p.gradY(2.2, 1.45, [[0, '#e8e2d2'], [1, '#b1a891']]));
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
      p.rect(bx + 0.32 + i * 0.135, 1.55 + j * 0.19, 0.10, 0.11, i === 0 && j === 0 ? '#3a6f8a' : '#f2ecdd');
      p.rect(bx + 0.36 + i * 0.135, 1.57 + j * 0.19, 0.02, 0.02, '#655c4c');
    }
    // tubulação descendo do alto
    p.rect(bx + 0.02, 0.05, 0.095, B.GF - 0.1, '#9e9788');
    p.rect(bx + 0.02, 0.05, 0.03, B.GF - 0.1, 'rgba(255,255,255,0.28)');
    // abraçadeiras
    for (let yy = 0.5; yy < B.GF; yy += 0.8) p.rect(bx - 0.01, yy, 0.15, 0.06, '#6d675a');
    // grafite
    ctx.save(); ctx.globalAlpha = 0.38; ctx.strokeStyle = '#d65f8e'; ctx.lineWidth = 0.045 * ppm; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p.X(bx + 1.9), p.Y(0.55));
    ctx.bezierCurveTo(p.X(bx + 2.2), p.Y(1.1), p.X(bx + 2.8), p.Y(0.2), p.X(bx + 3.2), p.Y(0.8));
    ctx.stroke();
    ctx.strokeStyle = '#2d7f8c';
    ctx.beginPath();
    ctx.moveTo(p.X(bx + 2.1), p.Y(0.95)); ctx.quadraticCurveTo(p.X(bx + 2.6), p.Y(1.2), p.X(bx + 3.3), p.Y(1.05));
    ctx.stroke();
    ctx.restore();
  }
  // bay 3: janela pequena com grade + sujeira
  {
    const bx = 3 * B.SIDE_BAY_W, cx = bx + B.SIDE_BAY_W / 2;
    const w = 1.5, h = 1.05, x = cx - w / 2, y = 1.55;
    p.rect(x - 0.12, y - 0.1, w + 0.24, h + 0.24, '#3a3b36');
    p.rect(x, y, w, h, '#2a3033');
    drawGlass(p, x + 0.03, y + 0.03, w - 0.06, h - 0.06, 'lit', mulberry32(77));
    // grade
    ctx.strokeStyle = '#242a26'; ctx.lineWidth = 0.035 * ppm;
    for (let i = 0; i <= 6; i++) {
      ctx.beginPath(); ctx.moveTo(p.X(x + (w * i) / 6), p.Y(y)); ctx.lineTo(p.X(x + (w * i) / 6), p.Y(y + h)); ctx.stroke();
    }
    for (let j = 0; j <= 3; j++) {
      ctx.beginPath(); ctx.moveTo(p.X(x), p.Y(y + (h * j) / 3)); ctx.lineTo(p.X(x + w), p.Y(y + (h * j) / 3)); ctx.stroke();
    }
    // lixo/entulho empilhado na base
    p.rect(bx + 0.4, 0.24, 0.7, 0.55, '#6b8f79');
    p.rect(bx + 0.75, 0.24, 0.62, 0.42, '#5a7b67');
    p.rect(bx + 1.0, 0.6, 0.5, 0.32, '#c7b385');
  }
  // Pilastras/Piers
  for (let b = 0; b <= B.SIDE_BAYS; b++) {
    const x = b * B.SIDE_BAY_W;
    const w = 0.30;
    const x0 = Math.max(0, Math.min(B.D - w, x - w / 2));
    p.rect(x0, 0.26, w, 3.02, PAL.greenDeep);
    p.rect(x0, 0.26, 0.05, 3.02, 'rgba(255,255,255,0.14)');
    p.rect(x0 + w - 0.05, 0.26, 0.05, 3.02, 'rgba(0,0,0,0.32)');
    p.rect(x0 - 0.02, 3.16, w + 0.04, 0.12, PAL.cream);
    p.rect(x0 - 0.02, 0.90, w + 0.04, 0.08, PAL.cream);
  }
  // faixa de azulejo (mais discreta, só entre 0.26 e 0.86 fora das aberturas)
  // placa lateral
  signBand(p, B.D, 10, 0.4, 'MERCADO ONDINA');
  p.rect(0, 4.16, B.D, 0.14, PAL.trim);
  p.rect(0, 4.13, B.D, 0.05, 'rgba(80,58,34,0.35)');
  // sujeiras e rachaduras
  const rnd = mulberry32(99);
  for (let i = 0; i < 14; i++) {
    softStain(ctx, p.X(rnd() * B.D), p.Y(B.GF + rnd() * (B.Y_ROOF - B.GF)), (0.5 + rnd() * 1.2) * ppm, (0.3 + rnd() * 0.8) * ppm, '#7a6040', 0.08);
  }
  cracks(ctx, p, 505, 6, [0, B.GF + 2, B.D, B.Y_ROOF - B.GF - 4]);
  const topG = p.gradY(B.Y_ROOF, B.Y_ROOF - 1.4, [[0, 'rgba(80,62,40,0.18)'], [1, 'rgba(80,62,40,0)']]);
  p.rect(0, B.Y_ROOF - 1.4, B.D, 1.4, topG);
  addGrain(ctx, c, 606, 0.13, 'overlay');

  const texture = toTexture(c, { name: 'hero-side' });
  return { canvas: c, texture };
}
