// Texturas de chão, telhado, toldo, placa e miudezas do kit.
import * as THREE from 'three';
import { PAL, makeCanvas, toTexture, addGrain, softStain, hexA, mulberry32, noisePattern } from './kit-core.js';

export const GROUND = {
  X0: -15, X1: 70,          // largura do diorama
  FRONT_Z0: -4.2, FRONT_Z1: 0,
  ROAD_Z0: -16.2, ROAD_Z1: -4.2,
  OPP_Z0: -19.5, OPP_Z1: -16.2,
  BACK_Z1: 23,
};

// --- Calçadão português (ondas pretas e brancas, estilo Copacabana) ---
export function makeSidewalkTexture(seed = 11) {
  const S = 1024, c = makeCanvas(S, S), ctx = c.getContext('2d');
  // pedras claras
  ctx.fillStyle = '#e8dfca'; ctx.fillRect(0, 0, S, S);
  // ondas escuras (tileável: período 512px em x, 256px em y)
  const band = 74;
  ctx.fillStyle = '#3a4041';
  for (let x = 0; x < S; x++) {
    const wave = Math.sin((x / S) * Math.PI * 2 * 2) * 62;
    for (let y = 0; y < S; y++) {
      const m = (((y - wave) % 256) + 256) % 256;
      if (m < band) {
        // pequenas variações de tom pedra a pedra
        const n = ((x * 13 + y * 7) % 11) / 11;
        ctx.fillStyle = n > 0.5 ? 'rgba(58,64,65,0.94)' : 'rgba(48,54,55,0.96)';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  // juntas das pedrinhas (grid ~ 8px) — dá a textura de mosaico português
  ctx.save();
  ctx.globalAlpha = 0.10; ctx.strokeStyle = '#3d3427'; ctx.lineWidth = 1;
  for (let i = 0; i < S; i += 8) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, S); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(S, i); ctx.stroke();
  }
  ctx.restore();
  // esbranquiçamento / desgaste
  const pat = ctx.createPattern(noisePattern(seed, 256, 0.6), 'repeat');
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.35; ctx.fillStyle = pat; ctx.fillRect(0, 0, S, S); ctx.restore();
  softStain(ctx, 240, 720, 200, 110, '#6b5a3e', 0.16);
  softStain(ctx, 760, 260, 170, 120, '#fff8e8', 0.22);
  // manchas de goma/folhas
  const rnd = mulberry32(seed + 4);
  for (let i = 0; i < 28; i++) {
    softStain(ctx, rnd() * S, rnd() * S, 10 + rnd() * 22, 8 + rnd() * 16, rnd() > 0.5 ? '#5c4e36' : '#4a4a44', 0.10 + rnd() * 0.12);
  }
  return toTexture(c, { repeat: true, name: 'calcada' });
}

// --- Asfalto da Rua Barata Ribeiro com faixas, travessia e remendos ---
export function makeRoadTexture(base = GROUND) {
  const RW = base.X1 - base.X0, RD = base.ROAD_Z1 - base.ROAD_Z0; // 85 x 12
  const W = 4096, H = Math.round(W * RD / RW);                 // 4096 x 578
  const c = makeCanvas(W, H), ctx = c.getContext('2d');
  const ppmX = W / RW, ppmZ = H / RD;
  const zPx = (z) => (z - base.ROAD_Z0) * ppmZ;                 // z=-16.2 -> 0 (topo), z=-4.2 -> H
  const xPx = (x) => (x - base.X0) * ppmX;
  // base
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#3c444b'); g.addColorStop(0.5, '#434b53'); g.addColorStop(1, '#353d44');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  addGrain(ctx, c, 77, 0.5, 'overlay');
  // faixas de rodagem (trilhos de pneu mais claros/escuros)
  for (const z of [-14.8, -11.6, -8.6, -5.6]) {
    ctx.fillStyle = 'rgba(20,24,28,0.16)';
    ctx.fillRect(0, zPx(z) - 12, W, 24);
  }
  // remendos de asfalto
  const rnd = mulberry32(202);
  for (let i = 0; i < 16; i++) {
    const x = rnd() * W, y = rnd() * H, w = 60 + rnd() * 240, h = 20 + rnd() * 70;
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(20,24,28,0.32)' : 'rgba(90,98,106,0.22)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(15,18,20,0.35)'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
  }
  // rachaduras
  ctx.strokeStyle = 'rgba(15,18,20,0.4)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 18; i++) {
    let x = rnd() * W, y = rnd() * H;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let s = 0; s < 8; s++) { x += (rnd() - 0.5) * 60; y += (rnd() - 0.5) * 30; ctx.lineTo(x, y); }
    ctx.stroke();
  }
  // manchas de óleo
  for (let i = 0; i < 12; i++) softStain(ctx, rnd() * W, H * (0.4 + rnd() * 0.5), 30 + rnd() * 60, 18 + rnd() * 24, '#0e1114', 0.35);

  // --- Pintura viária ---
  const paintWear = (x, y, w, h, color = 'rgba(236,232,216,0.86)') => {
    ctx.fillStyle = color; ctx.fillRect(x, y, w, h);
    // desgaste
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = 'rgba(55,62,68,0.35)';
      ctx.fillRect(x + rnd() * w, y + rnd() * h, 2 + rnd() * 8, 1 + rnd() * 3);
    }
  };
  // linha central dupla amarela
  const cy = zPx(-10.2);
  paintWear(0, cy - 5, W, 4, 'rgba(232,196,62,0.85)');
  paintWear(0, cy + 2, W, 4, 'rgba(232,196,62,0.85)');
  // tracejado branco das faixas (z = -7.2 e -13.2)
  for (const z of [-7.2, -13.2]) {
    const y = zPx(z) - 2;
    for (let x = 10; x < W; x += 180) paintWear(x, y, 84, 4, 'rgba(236,232,216,0.8)');
  }
  // faixa de estacionamento junto à guia (tracejado curto)
  const zPark = zPx(-5.0);
  for (let x = 20; x < W; x += 160) paintWear(x, zPark - 2, 48, 3.5, 'rgba(236,232,216,0.55)');
  // travessia de pedestres perto do canto do prédio (x 46.4..51.2)
  const cwX0 = xPx(46.3), cwX1 = xPx(51.1);
  const stripe = 0.48 * ppmX, gap = 0.44 * ppmX;
  for (let x = cwX0; x < cwX1; x += stripe + gap) {
    // barras verticais no canvas = atravessam a rua no sentido z
    ctx.fillStyle = 'rgba(238,234,220,0.82)';
    ctx.fillRect(x, zPx(-15.6), stripe, zPx(-4.7) - zPx(-15.6));
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = 'rgba(50,58,64,0.3)';
      ctx.fillRect(x + rnd() * stripe, zPx(-15.6) + rnd() * (zPx(-4.7) - zPx(-15.6)), 2 + rnd() * 7, 3 + rnd() * 10);
    }
  }
  // linha de retenção antes da faixa (para quem vem do lado esquerdo)
  paintWear(cwX0 - 22, zPx(-10.0), 6, zPx(-4.9) - zPx(-10.0), 'rgba(236,232,216,0.7)');
  // setas de sentido no asfalto (duas faixas)
  const arrow = (x, y, dir = 1) => {
    ctx.fillStyle = 'rgba(236,232,216,0.72)';
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x + 70 * dir, y);
    ctx.lineTo(x + 70 * dir, y - 12); ctx.lineTo(x + 105 * dir, y + 6);
    ctx.lineTo(x + 70 * dir, y + 24); ctx.lineTo(x + 70 * dir, y + 12); ctx.lineTo(x, y + 12);
    ctx.closePath(); ctx.fill();
  };
  arrow(xPx(22), zPx(-8.7), 1);
  arrow(xPx(60), zPx(-11.7), -1);
  // tampas de bueiro / PV
  const manhole = (x, z, r = 0.42) => {
    const cx = xPx(x), cyy = zPx(z), rr = r * ppmX;
    ctx.fillStyle = '#2a2f33'; ctx.beginPath(); ctx.arc(cx, cyy, rr, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5c646a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cyy, rr - 3, 0, Math.PI * 2); ctx.stroke();
    for (let i = -2; i <= 2; i++) {
      ctx.strokeStyle = 'rgba(90,98,104,0.6)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx - rr * 0.7, cyy + i * rr * 0.3); ctx.lineTo(cx + rr * 0.7, cyy + i * rr * 0.3); ctx.stroke();
    }
  };
  manhole(10, -8.0); manhole(57, -12.4); manhole(40, -6.1, 0.3);
  // sarjeta suja junto às guias
  for (const z of [base.ROAD_Z0 + 0.25, base.ROAD_Z1 - 0.25]) {
    const gg = ctx.createLinearGradient(0, zPx(z) - 14, 0, zPx(z) + 14);
    gg.addColorStop(0, 'rgba(20,22,20,0)'); gg.addColorStop(0.5, 'rgba(20,22,20,0.35)'); gg.addColorStop(1, 'rgba(20,22,20,0)');
    ctx.fillStyle = gg; ctx.fillRect(0, zPx(z) - 14, W, 28);
  }
  // folhas/areia acumuladas
  for (let i = 0; i < 90; i++) {
    const x = rnd() * W, z = rnd() > 0.5 ? base.ROAD_Z0 + 0.2 + rnd() * 0.6 : base.ROAD_Z1 - 0.8 + rnd() * 0.6;
    ctx.fillStyle = rnd() > 0.4 ? 'rgba(120,104,70,0.5)' : 'rgba(64,84,48,0.5)';
    ctx.beginPath(); ctx.ellipse(x, zPx(z), 2 + rnd() * 3, 1.5 + rnd() * 2, rnd() * 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,0)';
  return toTexture(c, { name: 'road' });
}

// --- Laje de cobertura com impermeabilização avermelhada ---
export function makeRoofDeckTexture() {
  const W = 1024, H = 448, c = makeCanvas(W, H), ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#a25f47'); g.addColorStop(0.5, '#955540'); g.addColorStop(1, '#864939');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  addGrain(ctx, c, 21, 0.45, 'overlay');
  const rnd = mulberry32(33);
  // faixas de concreto / junta de dilatação
  ctx.strokeStyle = 'rgba(60,45,38,0.35)'; ctx.lineWidth = 2;
  for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(W * i / 6, 0); ctx.lineTo(W * i / 6, H); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke();
  // grandes manchas de desgaste
  for (let i = 0; i < 14; i++) softStain(ctx, rnd() * W, rnd() * H, 50 + rnd() * 110, 30 + rnd() * 70, rnd() > 0.5 ? '#5e3a30' : '#c27a5c', 0.2);
  // poças/umidade escura
  softStain(ctx, W * 0.72, H * 0.68, 90, 46, '#3a2a28', 0.35);
  softStain(ctx, W * 0.18, H * 0.28, 70, 40, '#3a2a28', 0.28);
  // trincas
  ctx.strokeStyle = 'rgba(45,30,25,0.45)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 8; i++) {
    let x = rnd() * W, y = rnd() * H; ctx.beginPath(); ctx.moveTo(x, y);
    for (let s = 0; s < 6; s++) { x += (rnd() - 0.5) * 45; y += (rnd() - 0.5) * 28; ctx.lineTo(x, y); }
    ctx.stroke();
  }
  return toTexture(c, { name: 'roof-deck' });
}

// --- Telha cerâmica (tileável) ---
export function makeRoofTileTexture(seed = 5) {
  const S = 512, c = makeCanvas(S, S), ctx = c.getContext('2d');
  ctx.fillStyle = '#8f3f2d'; ctx.fillRect(0, 0, S, S);
  const rows = 8, cols = 8, rh = S / rows, cw = S / cols;
  const rnd = mulberry32(seed);
  for (let r = 0; r < rows; r++) {
    for (let j = 0; j < cols; j++) {
      const x = j * cw + (r % 2 ? cw / 2 : 0), y = r * rh;
      const hue = 10 + rnd() * 10;
      const light = 42 + rnd() * 12;
      // corpo da telha (meio-cilindro)
      const g = ctx.createLinearGradient(x, 0, x + cw, 0);
      g.addColorStop(0, `hsl(${hue},52%,${light - 14}%)`);
      g.addColorStop(0.35, `hsl(${hue},60%,${light + 7}%)`);
      g.addColorStop(0.6, `hsl(${hue},58%,${light + 2}%)`);
      g.addColorStop(1, `hsl(${hue},50%,${light - 16}%)`);
      ctx.fillStyle = g;
      roundRectTile(ctx, x + 1, y - 2, cw - 2, rh + 2, cw * 0.42);
      // sombra na junta inferior
      ctx.fillStyle = 'rgba(40,18,12,0.38)';
      ctx.fillRect(x + 2, y + rh - 5, cw - 4, 6);
      // brilho cerâmico
      ctx.fillStyle = 'rgba(255,210,180,0.14)';
      ctx.beginPath(); ctx.ellipse(x + cw * 0.42, y + rh * 0.36, cw * 0.14, rh * 0.22, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  addGrain(ctx, c, seed + 3, 0.28, 'overlay');
  return toTexture(c, { repeat: true, name: 'telha' });
}
function roundRectTile(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath(); ctx.fill();
}

// --- Toldo listrado (creme + terracota), tileável ---
export function makeAwningTexture(colA = '#f2e3c4', colB = '#b5523a') {
  const W = 512, H = 256, c = makeCanvas(W, H), ctx = c.getContext('2d');
  // 2 pares de listras por tile (cada tile = 1,7 m)
  const sw = W / 4;
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? colA : colB;
    ctx.fillRect(i * sw, 0, sw, H);
    // sombreado de tecido
    const g = ctx.createLinearGradient(i * sw, 0, (i + 1) * sw, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.14)'); g.addColorStop(0.2, 'rgba(255,255,255,0.12)');
    g.addColorStop(0.8, 'rgba(255,255,255,0.06)'); g.addColorStop(1, 'rgba(0,0,0,0.14)');
    ctx.fillStyle = g; ctx.fillRect(i * sw, 0, sw, H);
  }
  addGrain(ctx, c, 44, 0.28, 'overlay');
  return toTexture(c, { repeat: true, name: 'toldo' });
}

// --- Sanefa do toldo com beiral recortado (alpha) ---
export function makeValanceTexture(colA = '#f2e3c4', colB = '#b5523a') {
  const W = 512, H = 128, c = makeCanvas(W, H), ctx = c.getContext('2d');
  const sw = W / 4;
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? colA : colB;
    ctx.fillRect(i * sw, 0, sw, H);
    const g = ctx.createLinearGradient(i * sw, 0, (i + 1) * sw, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.16)'); g.addColorStop(0.25, 'rgba(255,255,255,0.12)');
    g.addColorStop(0.85, 'rgba(0,0,0,0.12)');
    ctx.fillStyle = g; ctx.fillRect(i * sw, 0, sw, H);
  }
  // recorte em arcos na base (2 arcos por faixa → 8 no tile)
  ctx.globalCompositeOperation = 'destination-out';
  const arcW = W / 8;
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.ellipse(i * arcW + arcW / 2, H, arcW * 0.56, H * 0.34, 0, Math.PI, 0, true);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  return toTexture(c, { repeat: true, name: 'sanefa' });
}

// --- Placa do diorama (base) ---
export function makePlaqueTexture() {
  const W = 1400, H = 260, c = makeCanvas(W, H), ctx = c.getContext('2d');
  // esmalte verde escuro com filete creme
  ctx.fillStyle = '#0f3d35'; ctx.fillRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(255,255,255,0.12)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#e7d7b8'; ctx.lineWidth = 8; ctx.strokeRect(14, 14, W - 28, H - 28);
  ctx.strokeStyle = 'rgba(231,215,184,0.5)'; ctx.lineWidth = 2; ctx.strokeRect(26, 26, W - 52, H - 52);
  ctx.fillStyle = '#f4e8d0'; ctx.textAlign = 'center';
  ctx.font = "800 64px 'DejaVu Sans', Arial, sans-serif";
  ctx.fillText('R. BARATA RIBEIRO, 502  ·  COPACABANA', W / 2, 118);
  ctx.font = "600 38px 'DejaVu Sans', Arial, sans-serif";
  ctx.fillStyle = 'rgba(244,232,208,0.85)';
  ctx.fillText('Mercado Ondina  —  estudo de quadra  —  36,17 m  ·  OSM + DATA.RIO (2013)', W / 2, 188);
  addGrain(ctx, c, 91, 0.2, 'overlay');
  return toTexture(c, { name: 'plaque' });
}

// --- Corte do diorama (camadas de solo/estrato) ---
export function makeBaseStrataTexture() {
  const W = 1024, H = 256, c = makeCanvas(W, H), ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#b09a7d'); g.addColorStop(0.12, '#8e7559'); g.addColorStop(0.5, '#6f5945'); g.addColorStop(1, '#554334');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const rnd = mulberry32(17);
  // faixas onduladas de estrato
  for (let i = 0; i < 5; i++) {
    ctx.strokeStyle = `rgba(${i % 2 ? '40,30,22' : '200,175,140'},0.25)`;
    ctx.lineWidth = 4 + rnd() * 5;
    ctx.beginPath();
    const baseY = H * (0.18 + i * 0.17);
    for (let x = 0; x <= W; x += 24) {
      const y = baseY + Math.sin((x / W) * Math.PI * 2 * 2 + i) * 12 + (rnd() - 0.5) * 8;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // pedrinhas / raízes
  for (let i = 0; i < 160; i++) {
    const x = rnd() * W, y = H * (0.15 + rnd() * 0.8);
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(210,190,160,0.5)' : 'rgba(40,30,22,0.45)';
    ctx.beginPath(); ctx.ellipse(x, y, 1 + rnd() * 4, 1 + rnd() * 2.5, rnd() * 3, 0, Math.PI * 2); ctx.fill();
  }
  // faixa superior de concreto (topo do corte)
  ctx.fillStyle = '#cfc4b1'; ctx.fillRect(0, 0, W, 14);
  ctx.fillStyle = 'rgba(70,55,40,0.4)'; ctx.fillRect(0, 14, W, 5);
  addGrain(ctx, c, 19, 0.35, 'overlay');
  return toTexture(c, { repeat: true, name: 'base-strata' });
}

// --- Caixote de madeira (para hortifruti) ---
export function makeCrateTexture() {
  const S = 256, c = makeCanvas(S, S), ctx = c.getContext('2d');
  ctx.fillStyle = '#7a5632'; ctx.fillRect(0, 0, S, S);
  const slat = 42;
  for (let y = 0; y < S; y += slat + 6) {
    const g = ctx.createLinearGradient(0, y, 0, y + slat);
    g.addColorStop(0, '#b98d55'); g.addColorStop(0.5, '#a57944'); g.addColorStop(1, '#8d6537');
    ctx.fillStyle = g; ctx.fillRect(0, y, S, slat);
    ctx.fillStyle = 'rgba(255,235,200,0.2)'; ctx.fillRect(0, y, S, 4);
    ctx.fillStyle = 'rgba(30,18,8,0.4)'; ctx.fillRect(0, y + slat, S, 6);
    // madeira: veios
    ctx.strokeStyle = 'rgba(70,45,20,0.22)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const yy = y + 8 + i * 11;
      ctx.beginPath(); ctx.moveTo(0, yy); ctx.bezierCurveTo(S * 0.3, yy + 5, S * 0.7, yy - 5, S, yy + 2); ctx.stroke();
    }
  }
  // pregos
  ctx.fillStyle = '#3a3a38';
  for (const x of [18, S - 18]) for (let y = 21; y < S; y += slat + 6) { ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill(); }
  return toTexture(c, { name: 'caixote' });
}

// --- Grade frontal de ar-condicionado ---
export function makeACGrilleTexture() {
  const W = 256, H = 160, c = makeCanvas(W, H), ctx = c.getContext('2d');
  ctx.fillStyle = '#e5e0d2'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(100,95,85,0.55)'; ctx.lineWidth = 3;
  for (let y = 16; y < H - 12; y += 11) { ctx.beginPath(); ctx.moveTo(12, y); ctx.lineTo(W - 12, y); ctx.stroke(); }
  // detalhe circular do ventilador à direita
  ctx.fillStyle = 'rgba(90,95,100,0.25)'; ctx.beginPath(); ctx.arc(W - 56, H / 2, 38, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(90,95,100,0.5)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(W - 56, H / 2, 38, 0, Math.PI * 2); ctx.stroke();
  // etiqueta pequena
  ctx.fillStyle = 'rgba(60,70,78,0.55)'; ctx.fillRect(18, 16, 42, 11);
  return toTexture(c, { name: 'ac-grille' });
}

// --- Fundo (gradiente suave de estúdio) ---
export function makeBackdropTexture() {
  const W = 64, H = 512, c = makeCanvas(W, H), ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#eef2f3');
  g.addColorStop(0.45, '#dfe8ea');
  g.addColorStop(1, '#c3d2d8');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const t = toTexture(c, { name: 'backdrop' });
  return t;
}
