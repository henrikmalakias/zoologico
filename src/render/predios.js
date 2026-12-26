// 1.8.7d: prédios do zoológico. Tema safári (madeira, pedra, parede clara) + cor por função no telhado, toldo e letreiro.
// Tudo é feito por código: cada prédio vira UMA malha (uma chamada de desenho), com as texturas geradas no jogo guardadas
// numa textura em camadas. Cada tipo tem duas malhas: "perto" (completa) e "longe" (simples, a mesma silhueta).
// O vento (toldo, bandeirinhas, balões) e a luz da noite (janelas, letreiros, lampiões) são feitos no próprio material.
import * as THREE from 'three';

// ---------- texturas em camadas (geradas no jogo) ----------
export const CAM = { liso: 0, reboco: 1, madeira: 2, telha: 3, pedra: 4, palha: 5, piso: 6, vidro: 7, placas: 8, placas2: 9, placas3: 10, adesivos: 11, fotos: 12 };
const NC = 13;
const F = (n, peso = 700) => `${peso} ${n}px Fredoka, Nunito, Arial, sans-serif`;
const sorte = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const cz = v => { v = Math.max(0, Math.min(255, Math.round(v))); return `rgb(${v},${v},${v})`; };
// desenhos em 512 x 512 (escalados para o tamanho da camada)
const DESENHO = {
  liso(g) { g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512); },
  reboco(g) { const r = sorte(11); g.fillStyle = cz(240); g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 900; i++) { g.globalAlpha = 0.05 + r() * 0.07; g.fillStyle = r() < 0.5 ? cz(205) : '#fff'; const x = r() * 512, y = r() * 512, a = 6 + r() * 34, b = 3 + r() * 14; for (const [dx, dy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) { g.beginPath(); g.ellipse(x + dx, y + dy, a, b, r() * 0.6 - 0.3, 0, 6.3); g.fill(); } } g.globalAlpha = 1; },
  madeira(g) { const r = sorte(23); // 4 tábuas por metro, na horizontal
    for (let i = 0; i < 4; i++) { const y = i * 128, v = 212 + r() * 32; g.fillStyle = cz(v); g.fillRect(0, y, 512, 128);
      for (let k = 0; k < 26; k++) { g.globalAlpha = 0.10 + r() * 0.16; g.strokeStyle = cz(v - 60); g.lineWidth = 1 + r() * 2.5; const yy = y + 8 + r() * 112, am = 2 + r() * 5, fs = 6.283 / 512 * (1 + Math.floor(r() * 2)), f0 = r() * 6; g.beginPath(); for (let x = 0; x <= 512; x += 16) g.lineTo(x, yy + Math.sin(x * fs + f0) * am); g.stroke(); }
      if (r() < 0.8) { const x = 60 + r() * 390, yy = y + 40 + r() * 50; g.globalAlpha = 0.35; g.fillStyle = cz(120); g.beginPath(); g.ellipse(x, yy, 15, 8, 0, 0, 6.3); g.fill(); g.globalAlpha = 0.25; g.lineWidth = 3; g.strokeStyle = cz(120); g.beginPath(); g.ellipse(x, yy, 26, 15, 0, 0, 6.3); g.stroke(); }
      g.globalAlpha = 1; g.fillStyle = cz(92); g.fillRect(0, y + 121, 512, 7); g.fillStyle = cz(255); g.fillRect(0, y, 512, 4); } },
  telha(g) { const r = sorte(37), n = 4, h = 128, w = 128; g.fillStyle = cz(120); g.fillRect(0, 0, 512, 512); // 4 x 4 telhas por metro, ponta arredondada
    for (let j = n; j >= -1; j--) for (let i = -1; i <= n; i++) { const x = i * w + (j & 1 ? w / 2 : 0), y = j * h, q = ((i + 8) % 4) + ((j + 8) % 4) * 4, v = 218 + ((q * 7) % 5) * 9 - (q % 3) * 8;
      const face = (dy, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x + 3, y - 20 + dy); g.lineTo(x + w - 3, y - 20 + dy); g.lineTo(x + w - 3, y + h - 34 + dy); g.quadraticCurveTo(x + w - 5, y + h + 8 + dy, x + w / 2, y + h + 12 + dy); g.quadraticCurveTo(x + 5, y + h + 8 + dy, x + 3, y + h - 34 + dy); g.closePath(); g.fill(); };
      g.globalAlpha = 0.45; face(16, cz(40)); g.globalAlpha = 1; const gr = g.createLinearGradient(0, y - 20, 0, y + h + 12); gr.addColorStop(0, cz(v - 62)); gr.addColorStop(0.35, cz(v - 8)); gr.addColorStop(0.9, cz(v + 10)); gr.addColorStop(1, cz(v + 34)); face(0, gr); } },
  pedra(g) { const r = sorte(5); g.fillStyle = cz(140); g.fillRect(0, 0, 512, 512);
    for (let j = 0; j < 4; j++) { let x = 0; const ws = []; let s = 0; for (let i = 0; i < 4; i++) { const a = 90 + r() * 75; ws.push(a); s += a; } const off = (j % 2) * 60;
      for (const a of ws) { const w = a * 512 / s, v = 188 + r() * 60; for (const dx of [0, -512]) { const X = x + off + dx + 6, Y = j * 128 + 6; const gr = g.createLinearGradient(0, Y, 0, Y + 116); gr.addColorStop(0, cz(v + 18)); gr.addColorStop(0.7, cz(v)); gr.addColorStop(1, cz(v - 46)); g.fillStyle = gr; rr(g, X, Y, w - 12, 116, 30); g.fill(); } x += w; } }
    for (let i = 0; i < 500; i++) { g.globalAlpha = 0.12; g.fillStyle = r() < 0.5 ? cz(110) : '#fff'; g.beginPath(); g.arc(r() * 512, r() * 512, 2 + r() * 5, 0, 6.3); g.fill(); } g.globalAlpha = 1; },
  palha(g) { const r = sorte(71); g.fillStyle = cz(150); g.fillRect(0, 0, 512, 512);
    for (let j = 0; j < 5; j++) { const y0 = j * 102.4; for (let i = 0; i < 420; i++) { const x = r() * 512, y = y0 + r() * 40, l = 70 + r() * 50; g.strokeStyle = cz(165 + r() * 90); g.lineWidth = 2 + r() * 3; for (const [dx, dy] of [[0, 0], [0, -512], [0, 512]]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx + (r() - 0.5) * 16, y + dy + l); g.stroke(); } } g.globalAlpha = 0.4; g.fillStyle = cz(70); g.fillRect(0, y0 + 92, 512, 8); g.globalAlpha = 1; } },
  piso(g) { const r = sorte(91); g.fillStyle = cz(150); g.fillRect(0, 0, 512, 512); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const v = 212 + r() * 36; g.fillStyle = cz(v); rr(g, i * 128 + 4, j * 128 + 4, 120, 120, 12); g.fill(); g.globalAlpha = 0.4; g.fillStyle = cz(v + 20); rr(g, i * 128 + 10, j * 128 + 8, 108, 14, 7); g.fill(); g.globalAlpha = 1; } },
  // vidro: de dia reflete o céu; à noite o material troca para luz quente usando o mesmo desenho (cortina e prateleira viram sombra)
  vidro(g) { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#8fc3dc'); gr.addColorStop(0.55, '#5d93b0'); gr.addColorStop(1, '#3f6f8b'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    g.globalAlpha = 0.35; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(90, 0); g.lineTo(210, 0); g.lineTo(0, 330); g.lineTo(0, 140); g.fill(); g.beginPath(); g.moveTo(260, 0); g.lineTo(300, 0); g.lineTo(0, 470); g.lineTo(0, 410); g.fill(); g.globalAlpha = 1;
    g.fillStyle = 'rgba(245,232,205,0.8)'; for (const m of [0, 1]) { g.beginPath(); if (!m) { g.moveTo(0, 0); g.lineTo(150, 0); g.quadraticCurveTo(110, 230, 0, 330); } else { g.moveTo(512, 0); g.lineTo(362, 0); g.quadraticCurveTo(402, 230, 512, 330); } g.fill(); } },
  placas(g, cam) { PLACAS.forEach((p, i) => { if (Math.floor(i / 4) === cam) placa(g, 0, (i % 4) * 128, p); }); },
  adesivos(g) { ADES.forEach((f, i) => { g.save(); g.translate((i % 4) * 128, (i >> 2) * 128); g.beginPath(); g.rect(0, 0, 128, 128); g.clip(); f(g); g.restore(); }); },
  fotos(g) { FOTOS.forEach((f, i) => { g.save(); g.translate((i % 2) * 256, (i >> 1) * 256); g.beginPath(); g.rect(0, 0, 256, 256); g.clip(); f(g); g.restore(); }); },
};
// letreiros: 4 por camada, 512 x 128 cada
const PLACAS = [
  { id: 'LANCHES', cor: '#c94a1f' }, { id: 'PRESENTES', cor: '#8f3580' }, { id: 'CLÍNICA', cor: '#1f6f8f' }, { id: 'BANHEIRO', cor: '#2f74b5' },
  { id: 'FAMÍLIA', cor: '#2f74b5' }, { id: 'EQUIPE', cor: '#2e7a4b' }, { id: 'BILHETERIA', cor: '#2e6b54' }, { id: 'ZOOLÓGICO', cor: '#2e6b54' },
  { id: 'BRINCAR', cor: '#d08a10' }, { id: 'ESTACIONAMENTO', cor: '#2b62a8' }, { id: 'VOCÊ SABIA?', cor: '#2e6b54' }, { id: 'ZOO', cor: '#7a5230' },
];
function placa(g, x, y, p) {
  g.fillStyle = p.cor; g.fillRect(x, y, 512, 128); const gr = g.createLinearGradient(0, y, 0, y + 128); gr.addColorStop(0, 'rgba(255,255,255,0.22)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.18)'); g.fillStyle = gr; g.fillRect(x, y, 512, 128);
  g.strokeStyle = '#fff3d2'; g.lineWidth = 6; rr(g, x + 11, y + 11, 490, 106, 22); g.stroke();
  let n = 84; g.font = F(n); while (g.measureText(p.id).width > 430 && n > 30) { n -= 3; g.font = F(n); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = 'rgba(40,20,10,0.45)'; g.strokeText(p.id, x + 256, y + 72); g.fillStyle = '#fff6e0'; g.fillText(p.id, x + 256, y + 68);
}
// adesivos: 16 quadradinhos de 128
const bola = (g, c) => { g.fillStyle = '#fff6e0'; g.fillRect(0, 0, 128, 128); g.fillStyle = c; g.beginPath(); g.arc(64, 64, 58, 0, 6.3); g.fill(); };
const pata = (g, c, s = 1, x = 64, y = 68) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y + 14 * s, 25 * s, 20 * s, 0, 0, 6.3); g.fill(); for (const [dx, dy, a] of [[-29, -7, -0.4], [-11, -25, -0.1], [11, -25, 0.1], [29, -7, 0.4]]) { g.beginPath(); g.ellipse(x + dx * s, y + dy * s, 8.5 * s, 12 * s, a, 0, 6.3); g.fill(); } };
const gente = (g, x, saia, s = 1, y = 64) => { g.beginPath(); g.arc(x, y - 36 * s, 11 * s, 0, 6.3); g.fill(); if (saia) { g.beginPath(); g.moveTo(x, y - 26 * s); g.lineTo(x + 24 * s, y + 18 * s); g.lineTo(x - 24 * s, y + 18 * s); g.fill(); } else { rr(g, x - 15 * s, y - 22 * s, 30 * s, 44 * s, 8 * s); g.fill(); } g.fillRect(x - 11 * s, y + 14 * s, 9 * s, 32 * s); g.fillRect(x + 2 * s, y + 14 * s, 9 * s, 32 * s); };
const ADES = [
  g => { bola(g, '#2b78b8'); g.fillStyle = '#fff'; gente(g, 64, false); }, // 0 homens
  g => { bola(g, '#d2528a'); g.fillStyle = '#fff'; gente(g, 64, true); }, // 1 mulheres
  g => { bola(g, '#e0a21a'); g.fillStyle = '#fff'; gente(g, 44, false, 0.78, 62); gente(g, 84, true, 0.78, 62); gente(g, 64, false, 0.45, 84); }, // 2 família
  g => { bola(g, '#1f7f9c'); pata(g, '#fff'); }, // 3 pata
  g => { bola(g, '#2e9a4a'); g.fillStyle = '#fff'; g.fillRect(52, 26, 24, 76); g.fillRect(26, 52, 76, 24); }, // 4 cruz verde
  g => { g.fillStyle = '#2b62a8'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#fff'; g.lineWidth = 7; rr(g, 8, 8, 112, 112, 18); g.stroke(); g.fillStyle = '#fff'; g.font = F(92); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('P', 64, 70); }, // 5 estacionamento
  g => { g.fillStyle = '#fff6e0'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#5f3d22'; g.lineWidth = 9; g.beginPath(); g.arc(64, 64, 56, 0, 6.3); g.stroke(); g.lineWidth = 5; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(64 + Math.cos(a) * 42, 64 + Math.sin(a) * 42); g.lineTo(64 + Math.cos(a) * 49, 64 + Math.sin(a) * 49); g.stroke(); } g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 28); g.moveTo(64, 64); g.lineTo(90, 76); g.stroke(); }, // 6 relógio
  g => { bola(g, '#2e7a4b'); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(64, 74, 46, 13, 0, 0, 6.3); g.fill(); g.beginPath(); g.moveTo(38, 72); g.quadraticCurveTo(40, 34, 64, 36); g.quadraticCurveTo(88, 34, 90, 72); g.fill(); g.fillStyle = '#c98f3a'; g.fillRect(39, 62, 50, 8); }, // 7 chapéu safári
  g => { g.fillStyle = '#e63e6d'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(64, 104); g.bezierCurveTo(-6, 54, 34, 10, 64, 42); g.bezierCurveTo(94, 10, 134, 54, 64, 104); g.fill(); }, // 8 coração
  g => { g.fillStyle = '#f2c230'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#7a4a1c'; for (const [x, y, a, b] of [[26, 28, 17, 13], [72, 22, 15, 11], [104, 52, 14, 17], [56, 62, 18, 15], [20, 78, 13, 16], [92, 98, 18, 13], [48, 108, 14, 11]]) { g.beginPath(); g.ellipse(x, y, a, b, 0.5, 0, 6.3); g.fill(); } }, // 9 manchas de girafa
  g => { g.fillStyle = '#f7f3e8'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#262220'; g.lineWidth = 11; for (let i = -1; i < 6; i++) { g.beginPath(); g.moveTo(i * 27, 0); g.bezierCurveTo(i * 27 + 22, 40, i * 27 - 16, 88, i * 27 + 12, 128); g.stroke(); } }, // 10 listras de zebra
  g => { g.fillStyle = '#3f8f4a'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#7fc36a'; g.beginPath(); g.moveTo(0, 90); g.quadraticCurveTo(50, 40, 128, 84); g.lineTo(128, 128); g.lineTo(0, 128); g.fill(); g.strokeStyle = '#f3e2b0'; g.lineWidth = 9; g.beginPath(); g.moveTo(14, 118); g.bezierCurveTo(40, 70, 84, 104, 110, 26); g.stroke(); g.fillStyle = '#d6453d'; g.beginPath(); g.arc(110, 26, 10, 0, 6.3); g.fill(); g.fillStyle = '#4aa5d8'; g.beginPath(); g.ellipse(38, 36, 22, 14, 0, 0, 6.3); g.fill(); }, // 11 mapinha
  g => { g.fillStyle = '#f6ecd0'; g.fillRect(0, 0, 128, 128); pata(g, '#7a5230', 0.9); }, // 12 pata no papel
  g => { g.fillStyle = '#8d99a3'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#5b6770'; for (let y = 14; y < 120; y += 20) g.fillRect(8, y, 112, 10); }, // 13 grelha
  g => { bola(g, '#d6453d'); g.fillStyle = '#fff'; g.font = F(76); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('i', 64, 68); }, // 14 informação
  g => { g.fillStyle = '#fff6e0'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#2b78b8'; g.lineWidth = 8; g.beginPath(); g.arc(56, 78, 30, 0, 6.3); g.stroke(); g.beginPath(); g.arc(56, 36, 12, 0, 6.3); g.fillStyle = '#2b78b8'; g.fill(); g.beginPath(); g.moveTo(56, 48); g.lineTo(60, 76); g.lineTo(88, 78); g.lineTo(98, 104); g.stroke(); }, // 15 acessível
];
// fotos: 4 quadros de 256
const prat = (g, y) => { g.fillStyle = '#6b4526'; g.fillRect(0, y, 256, 12); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, y + 12, 256, 8); };
const FOTOS = [
  g => { // 0 cozinha da lanchonete
    g.fillStyle = '#f3d79c'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#fff3d6'; for (let y = 0; y < 256; y += 32) for (let x = (y / 32) % 2 * 32; x < 256; x += 64) g.fillRect(x + 1, y + 1, 30, 30); prat(g, 92); prat(g, 178);
    const c = ['#d6453d', '#f2c230', '#3d8f4a', '#e88a2a', '#fff6e0', '#8f4a2a']; for (let i = 0; i < 9; i++) { const x = 12 + i * 27; g.fillStyle = c[i % 6]; rr(g, x, 52, 17, 40, 5); g.fill(); g.fillStyle = '#3b2414'; g.fillRect(x + 4, 44, 9, 9); } for (let i = 0; i < 6; i++) { const x = 16 + i * 40; g.fillStyle = c[(i * 2 + 1) % 6]; g.beginPath(); g.ellipse(x + 13, 166, 17, 13, 0, Math.PI, 0); g.fill(); g.fillStyle = '#7a4a1c'; g.fillRect(x - 4, 166, 34, 7); }
    g.fillStyle = '#b9c2c9'; g.fillRect(20, 200, 90, 56); g.fillStyle = '#2a3036'; g.fillRect(30, 212, 70, 30); g.fillStyle = '#ff9a3c'; g.fillRect(36, 230, 58, 7); g.fillStyle = '#d65a28'; g.fillRect(150, 196, 76, 60); g.fillStyle = '#fff6e0'; g.fillRect(160, 206, 56, 22); },
  g => { // 1 vitrine da loja (bichinhos de pelúcia)
    g.fillStyle = '#f0d3e6'; g.fillRect(0, 0, 256, 256); prat(g, 122); prat(g, 236);
    const bicho = (x, y, s, c, o) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y - 16 * s, 17 * s, 18 * s, 0, 0, 6.3); g.fill(); if (o) for (const d of [-1, 1]) { g.beginPath(); g.arc(x + d * 13 * s, y - 50 * s, o * s, 0, 6.3); g.fill(); } g.beginPath(); g.arc(x, y - 40 * s, 15 * s, 0, 6.3); g.fill(); g.fillStyle = '#2a1c14'; for (const d of [-1, 1]) { g.beginPath(); g.arc(x + d * 5 * s, y - 42 * s, 2.2 * s, 0, 6.3); g.fill(); } g.beginPath(); g.ellipse(x, y - 34 * s, 4 * s, 2.6 * s, 0, 0, 6.3); g.fill(); };
    bicho(38, 122, 1.35, '#c98a3a', 7); bicho(104, 122, 1.2, '#8e8a92', 12); bicho(166, 122, 1.35, '#5a4636', 7); bicho(222, 122, 1.15, '#f29bb0', 6); bicho(48, 236, 1.5, '#e8b84a', 6); bicho(206, 236, 1.5, '#6fae5a', 7); g.fillStyle = '#3a8fd6'; g.fillRect(100, 186, 50, 50); g.fillStyle = '#f2c230'; g.fillRect(121, 186, 9, 50); g.fillRect(100, 206, 50, 8); },
  g => { // 2 cardápio na lousa
    g.fillStyle = '#26352d'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#fbf1d8'; g.font = F(36); g.textAlign = 'center'; g.fillText('CARDÁPIO', 128, 42); g.fillStyle = '#f2c230'; g.fillRect(28, 54, 200, 4); const L = ['Sanduíche', 'Batata', 'Suco', 'Sorvete']; g.font = F(27); L.forEach((t, i) => { g.fillStyle = '#fbf1d8'; g.textAlign = 'left'; g.fillText(t, 22, 94 + i * 42); g.fillStyle = ['#ff9a5c', '#f2c230', '#8fd36a', '#f29bb0'][i]; g.beginPath(); g.arc(224, 85 + i * 42, 12, 0, 6.3); g.fill(); }); },
  g => { // 3 painel "você sabia?" com girafa
    g.fillStyle = '#fbf1d8'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#bfe2f0'; rr(g, 12, 12, 104, 232, 12); g.fill(); g.fillStyle = '#e8b84a'; g.fillRect(54, 84, 17, 104); g.beginPath(); g.ellipse(62, 200, 30, 22, 0, 0, 6.3); g.fill(); g.fillRect(40, 206, 9, 38); g.fillRect(76, 206, 9, 38); g.beginPath(); g.ellipse(72, 72, 23, 14, 0.2, 0, 6.3); g.fill(); g.fillRect(56, 44, 4, 18); g.fillRect(67, 44, 4, 18); g.fillStyle = '#9c6a3a'; for (const [x, y] of [[58, 104], [66, 126], [58, 148], [66, 170], [50, 196], [72, 206], [60, 212]]) { g.beginPath(); g.arc(x, y, 5, 0, 6.3); g.fill(); } g.fillStyle = '#2a1c14'; g.beginPath(); g.arc(78, 68, 3, 0, 6.3); g.fill();
    g.fillStyle = '#2e6b54'; g.font = F(29); g.textAlign = 'left'; g.fillText('A girafa', 128, 42); g.fillText('dorme em pé', 128, 72, 122); g.fillStyle = '#a08a62'; for (let i = 0; i < 7; i++) g.fillRect(128, 94 + i * 20, 112 - (i * 23) % 36, 8); },
];
function texturaCamadas(N) {
  const data = new Uint8Array(N * N * 4 * NC), c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true });
  const t = new THREE.DataArrayTexture(data, N, N, NC); t.format = THREE.RGBAFormat; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = N > 256 ? 2 : 1;
  const pinta = so => { for (const [k, i] of Object.entries(CAM)) { if (so && !so(k)) continue; g.setTransform(N / 512, 0, 0, N / 512, 0, 0); g.globalAlpha = 1; g.lineCap = 'butt'; g.clearRect(0, 0, 512, 512); const m = /^placas(\d?)$/.exec(k); if (m) DESENHO.placas(g, m[1] ? +m[1] - 1 : 0); else DESENHO[k](g);
    const px = g.getImageData?.(0, 0, N, N).data; if (!px) continue; const o = i * N * N * 4; // alfa = altura do relevo (claro = alto)
    for (let j = 0; j < N * N * 4; j += 4) { data[o + j] = px[j]; data[o + j + 1] = px[j + 1]; data[o + j + 2] = px[j + 2]; data[o + j + 3] = (px[j] + px[j + 1] * 2 + px[j + 2]) >> 2; } } t.needsUpdate = true; };
  pinta(); // as letras usam a fonte do jogo: quando ela termina de carregar, as placas são pintadas de novo
  try { document.fonts?.load?.('700 40px Fredoka').then(() => { if (!t.userData?.morta) pinta(k => /placas|adesivos|fotos/.test(k)); }).catch(() => {}); } catch (e) {}
  t.userData = {}; return t;
}

// ---------- material único dos prédios ----------
export const U = { tempo: { value: 0 }, noite: { value: 0 }, vento: { value: 1 } }; // compartilhados por todos
export function materialPredio(tex, estagio, relevo) { // relevo = fora do Leve; no Leve o material é o simples (sem brilho), bem mais barato
  const m = relevo ? new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.88, metalness: 0, vertexColors: true }) : new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tPred: { value: tex }, uTempo: U.tempo, uNoite: U.noite, uVento: U.vento });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aux; varying vec4 vAux; varying vec2 vUvP; varying vec3 vPP; uniform float uTempo; uniform float uVento;')
      .replace('#include <begin_vertex>', `vec3 transformed = position; vAux = aux; vUvP = uv; vPP = position;
        #ifdef USE_INSTANCING
          vec3 orgP = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        #else
          vec3 orgP = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        #endif
        float fsP = orgP.x * 0.37 + orgP.z * 0.23; float pvP = max(aux.z, 0.0) * uVento;
        transformed += pvP * vec3(sin(uTempo * 1.3 + fsP + position.y * 0.8) * 0.07, sin(uTempo * 2.6 + fsP + position.x * 3.1) * 0.045, sin(uTempo * 1.9 + fsP + position.x * 1.7) * 0.06);
        if (aux.z < 0.0) { float anP = sin(uTempo * 2.0 + aux.z * 2.7) * 0.42 * uVento, dyP = position.y - 2.3, dzP = position.z - 1.2; transformed.y = 2.3 + dyP * cos(anP) - dzP * sin(anP); transformed.z = 1.2 + dyP * sin(anP) + dzP * cos(anP); } // balanço do playground`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        precision highp sampler2DArray; uniform sampler2DArray tPred; uniform float uNoite; uniform float uTempo; varying vec4 vAux; varying vec2 vUvP; varying vec3 vPP;
        float hP(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float nP(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hP(i), hP(i + vec2(1, 0)), f.x), mix(hP(i + vec2(0, 1)), hP(i + vec2(1, 1)), f.x), f.y); }
        vec4 txP;`)
      .replace('#include <map_fragment>', `txP = texture(tPred, vec3(vUvP, floor(vAux.x + 0.5))); diffuseColor.rgb *= txP.rgb;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= mix(0.66, 1.0, smoothstep(-0.05, 0.6, vPP.y)); // sombra suave junto do chão
        ${estagio ? `{ vec2 qP = vec2(vPP.x + vPP.z * 0.7, vPP.y + vPP.z * 0.3); float mP = nP(qP * 1.7) * 0.6 + nP(qP * 5.3) * 0.4; float esP = nP(vec2(qP.x * 7.0, qP.y * 0.8)); float lumP = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(lumP) * vec3(1.06, 1.0, 0.88), ${estagio > 1 ? '0.52' : '0.34'}); // tinta desbotada
          float suP = smoothstep(${estagio > 1 ? '0.36' : '0.48'}, 0.74, mP) * 0.85 + smoothstep(0.55, 0.95, esP) * 0.35 + (1.0 - smoothstep(0.0, 0.9, vPP.y)) * 0.45; diffuseColor.rgb *= mix(vec3(1.0), vec3(0.52, 0.45, 0.36), clamp(suP, 0.0, 1.0) * ${estagio > 1 ? '0.95' : '0.7'}); }` : ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, 0.22, vAux.w);')
      .replace('#include <emissivemap_fragment>', `if (uNoite > 0.0 && vAux.y != 0.0) { float lzP = abs(vAux.y); if (vAux.y < 0.0) lzP *= step(0.35, hP(vec2(floor(uTempo * 7.0), 3.0))) * 0.55; // negativo = lâmpada falhando
          float jnP = 1.0 - step(0.5, abs(vAux.x - ${CAM.vidro}.0)); vec3 qtP = mix(vColor.rgb * txP.rgb, vec3(1.0, 0.42, 0.09) * (0.3 + 0.85 * txP.a), jnP);
          totalEmissiveRadiance += qtP * lzP * uNoite; }`);
    if (relevo) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `{ vec3 sX = dFdx(-vViewPosition), sY = dFdy(-vViewPosition); vec2 dH = vec2(dFdx(txP.a), dFdy(txP.a)) * 0.03 * step(vAux.x, 6.5) * step(0.5, vAux.x);
          vec3 r1 = cross(sY, normal), r2 = cross(normal, sX); float dt = dot(sX, r1) * faceDirection; vec3 gr = sign(dt) * (dH.x * r1 + dH.y * r2); normal = normalize(abs(dt) * normal - gr); }`);
  };
  m.customProgramCacheKey = () => 'predio' + estagio + (relevo ? 'r' : ''); return m;
}

// ---------- montador de malhas ----------
const _c = new THREE.Color(), _v = new THREE.Vector3(), _n = new THREE.Vector3(), _m = new THREE.Matrix4(), _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const COR = new Map(), lin = h => { let c = COR.get(h); if (!c) { _c.set(h); COR.set(h, c = [_c.r, _c.g, _c.b]); } return c; };
export const mix = (a, b, f) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), f).getHexString();
export const MAD = '#a06a3a', ESC = '#6b4526', PED = '#c2b59e', PAR = '#f3e6c8', FER = '#59626b';
export class Malha {
  constructor(det, estagio = 0) { this.det = det; this.est = estagio; this.pos = []; this.nor = []; this.uv = []; this.cor = []; this.aux = []; this.idx = []; this.M = [new THREE.Matrix4()]; this.pocas = []; this.fumaca = []; }
  get n() { return this.pos.length / 3; }
  // grupo com posição, giro e escala; fn desenha dentro dele
  em(p, r, s, fn) { const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(r || [0, 0, 0]))), new THREE.Vector3(...(typeof s === 'number' ? [s, s, s] : s || [1, 1, 1]))); this.M.push(new THREE.Matrix4().multiplyMatrices(this.M[this.M.length - 1], m)); fn(); this.M.pop(); }
  v(x, y, z, nx, ny, nz, u, vv, c, o) {
    const m = this.M[this.M.length - 1]; _v.set(x, y, z).applyMatrix4(m); _n.set(nx, ny, nz).transformDirection(m); this.pos.push(_v.x, _v.y, _v.z); this.nor.push(_n.x, _n.y, _n.z); this.uv.push(u, vv); this.cor.push(c[0], c[1], c[2]);
    let lz = o.luz || 0; this.aux.push(CAM[o.t] ?? o.cam ?? 0, lz, typeof o.vento === 'function' ? o.vento(x, y, z) : o.vento || 0, o.brilho || (o.t === 'vidro' ? 1 : 0)); return this.n - 1;
  }
  tom(o, f = 1) { const c = lin(o.c || '#ffffff'); return f === 1 ? c : [c[0] * f, c[1] * f, c[2] * f]; }
  // face de 4 pontos (a, b, c, d em volta); "fora" = direção para onde ela olha; uvs opcionais
  q(a, b, c, d, fora, o = {}, uvs) {
    const n = new THREE.Vector3().crossVectors(_p.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]), _s.set(d[0] - b[0], d[1] - b[1], d[2] - b[2])); n.normalize();
    const inv = n.x * fora[0] + n.y * fora[1] + n.z * fora[2] < 0; if (inv) n.negate(); const cor = this.tom(o), k = this.n, P = [a, b, c, d];
    const e = o.esc || 1, W = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), H = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]), uu = uvs || [[0, 0], [W * e, 0], [W * e, H * e], [0, H * e]];
    P.forEach((p, i) => this.v(p[0], p[1], p[2], n.x, n.y, n.z, uu[i][0], uu[i][1], o.tons ? this.tom(o, o.tons[i]) : cor, o));
    inv ? this.idx.push(k, k + 2, k + 1, k, k + 3, k + 2) : this.idx.push(k, k + 1, k + 2, k, k + 2, k + 3); if (o.dois) { const o2 = { ...o, dois: false }; this.q(a, b, c, d, fora.map(x => -x), o2, uvs); }
  }
  // caixa com cantos chanfrados (24 vértices, luz macia nas quinas); o.seco = quina viva; o.topo = escurece em cima (sombra do beiral)
  cx(x, y, z, w, h, d, o = {}) {
    if (o.r) return this.em([x, y, z], o.r, 1, () => this.cx(0, 0, 0, w, h, d, { ...o, r: null }));
    const ch = this.det && !o.seco ? Math.min(o.ch ?? 0.045, w / 3, h / 3, d / 3) : 0, X = w / 2, Y = h / 2, Z = d / 2, e = o.esc || 1, cor = this.tom(o), cT = o.topo ? this.tom(o, o.topo) : cor, k = this.n, id = {}, rot = o.vert;
    for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const g = ax === 0 ? [s, a, b] : ax === 1 ? [a, s, b] : [a, b, s], q = [g[0] * (X - (ax === 0 ? 0 : ch)), g[1] * (Y - (ax === 1 ? 0 : ch)), g[2] * (Z - (ax === 2 ? 0 : ch))];
      let u = ax === 0 ? q[2] + z : q[0] + x, vv = ax === 1 ? q[2] + z : -(q[1] + y); if (rot) [u, vv] = [vv, u];
      id[ax + '' + g] = this.v(x + q[0], y + q[1], z + q[2], ax === 0 ? s : 0, ax === 1 ? s : 0, ax === 2 ? s : 0, u * e, vv * e, g[1] > 0 && ax !== 1 ? cT : cor, o);
    }
    const tri = (a, b, c) => { const P = i => [this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]], A = P(a), B = P(b), D = P(c), nn = new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]).cross(new THREE.Vector3(D[0] - A[0], D[1] - A[1], D[2] - A[2])), r = [0, 1, 2].map(i => this.nor[a * 3 + i] + this.nor[b * 3 + i] + this.nor[c * 3 + i]); nn.x * r[0] + nn.y * r[1] + nn.z * r[2] < 0 ? this.idx.push(a, c, b) : this.idx.push(a, b, c); };
    const G = (ax, g) => id[ax + '' + g], quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
    for (const s of [1, -1]) { quad(G(0, [s, -1, -1]), G(0, [s, 1, -1]), G(0, [s, 1, 1]), G(0, [s, -1, 1])); if (!(o.semBase && s < 0)) quad(G(1, [-1, s, -1]), G(1, [1, s, -1]), G(1, [1, s, 1]), G(1, [-1, s, 1])); quad(G(2, [-1, -1, s]), G(2, [1, -1, s]), G(2, [1, 1, s]), G(2, [-1, 1, s])); }
    if (ch) { for (const a of [-1, 1]) for (const b of [-1, 1]) { quad(G(0, [a, b, -1]), G(0, [a, b, 1]), G(1, [a, b, 1]), G(1, [a, b, -1])); quad(G(0, [a, -1, b]), G(0, [a, 1, b]), G(2, [a, 1, b]), G(2, [a, -1, b])); quad(G(1, [-1, a, b]), G(1, [1, a, b]), G(2, [1, a, b]), G(2, [-1, a, b])); }
      for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) tri(G(0, [a, b, c]), G(1, [a, b, c]), G(2, [a, b, c])); }
    return k;
  }
  geo(g, o = {}) { const P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, k = this.n, c = this.tom(o), e = o.esc || 1; for (let i = 0; i < P.count; i++) this.v(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i), T.getX(i) * e, (1 - T.getY(i)) * e, c, o); if (g.index) for (const i of g.index.array) this.idx.push(k + i); else for (let i = 0; i < P.count; i++) this.idx.push(k + i); g.dispose(); }
  cil(x, y, z, r, h, o = {}) { const s = o.lados || (this.det ? 10 : 6); this.em([x, y, z], o.r, 1, () => this.geo(new THREE.CylinderGeometry(o.rt ?? r, r, h, s, 1, !!o.aberto), { ...o, r: null })); }
  esf(x, y, z, r, o = {}) { const s = this.det ? o.seg || 12 : Math.max(5, Math.min(9, Math.round((o.seg || 9) * 0.75))); this.em([x, y, z], o.r, o.s || 1, () => this.geo(new THREE.SphereGeometry(r, s, Math.max(4, Math.round(s * 0.65)), 0, Math.PI * 2, 0, o.corte ?? Math.PI), { ...o, r: null, s: null })); }
  toro(x, y, z, R, r, o = {}) { this.em([x, y, z], o.r, o.s || 1, () => this.geo(new THREE.TorusGeometry(R, r, this.det ? 7 : 4, this.det ? 18 : 9, o.arco ?? Math.PI * 2), { ...o, r: null, s: null })); }
  viga(a, b, e, o = {}) { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.divideScalar(L)), r = new THREE.Euler().setFromQuaternion(q); this.cx((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, L, e, o.larg || e, { ...o, r: [r.x, r.y, r.z] }); }
  // adesivo: retângulo com um pedaço da textura; olha para +z do grupo atual
  ad(x, y, z, w, h, cam, uv, o = {}) { const [u0, v0, u1, v1] = uv; this.q([x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z], [0, 0, 1], { ...o, t: cam }, [[u0, v1], [u1, v1], [u1, v0], [u0, v0]]); }
  adesivo(i, x, y, z, s, o) { const u = (i % 4) / 4, v = (i >> 2) / 4, e = 0.004; this.ad(x, y, z, s, s, 'adesivos', [u + e, v + e, u + 0.25 - e, v + 0.25 - e], o); }
  foto(i, x, y, z, w, h, o) { const u = (i % 2) / 2, v = (i >> 1) / 2, e = 0.003; this.ad(x, y, z, w, h, 'fotos', [u + e, v + e, u + 0.5 - e, v + 0.5 - e], o); }
  // disco com adesivo redondo
  disco(i, x, y, z, r, o = {}) { const n = this.det ? 20 : 10, u0 = (i % 4) / 4 + 0.125, v0 = (i >> 2) / 4 + 0.125, oo = { ...o, t: 'adesivos' }, c = this.tom(oo), k = this.n; this.v(x, y, z, 0, 0, 1, u0, v0, c, oo); for (let j = 0; j <= n; j++) { const a = j / n * 6.2832; this.v(x + Math.cos(a) * r, y + Math.sin(a) * r, z, 0, 0, 1, u0 + Math.cos(a) * 0.111, v0 - Math.sin(a) * 0.111, c, oo); } for (let j = 1; j <= n; j++) this.idx.push(k, k + j, k + j + 1); }
  // letreiro com moldura de madeira (acende à noite). Estágio 2: torto e com a luz falhando
  letreiro(id, x, y, z, w, h, o = {}) { const i = PLACAS.findIndex(p => p.id === id), v = (i % 4) / 4, cam = ['placas', 'placas2', 'placas3'][i >> 2];
    this.em([x, y, z], [o.inc || 0, o.ry || 0, this.est > 1 && !o.firme ? 0.075 : 0], 1, () => { this.cx(0, 0, 0, w + 0.18, h + 0.18, 0.1, { t: 'madeira', c: ESC }); if (this.det) for (const s of [-1, 1]) for (const t of [-1, 1]) this.esf(s * (w / 2 + 0.03), t * (h / 2 + 0.03), 0.055, 0.035, { c: '#e8c36a', brilho: 1, seg: 6 });
      this.ad(0, 0, 0.056, w, h, cam, [0.012, v + 0.012, 0.988, v + 0.238], { luz: this.est > 1 ? -0.9 : 0.9, c: o.c }); if (o.dois) this.em([0, 0, 0], [0, Math.PI, 0], 1, () => this.ad(0, 0, 0.056, w, h, cam, [0.012, v + 0.012, 0.988, v + 0.238], { luz: 0.9 })); }); }
  // ---------- peças ----------
  // perfil do telhado: levemente curvo (o beiral abre), como cabana de safári
  perfil(t, hc) { return hc * ((1 - t) - 0.34 * t * (1 - t)); }
  // telhado de duas águas, cumeeira ao longo de x
  telhado2(x, y, z, w, d, hc, o = {}) {
    const n = this.det ? 5 : 2, th = o.th ?? 0.12, X = w / 2, D = d / 2, c = o.c, t = o.t || 'telha', L = [0]; for (let i = 1; i <= n; i++) L.push(L[i - 1] + Math.hypot(D / n, this.perfil((i - 1) / n, hc) - this.perfil(i / n, hc)));
    this.em([x, y, z], [0, o.ry || 0, 0], 1, () => {
      for (const s of [1, -1]) for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, za = s * D * a, zb = s * D * b, ya = this.perfil(a, hc), yb = this.perfil(b, hc), u = [[0, L[i]], [w, L[i]], [w, L[i + 1]], [0, L[i + 1]]];
        this.q([-X, ya, za], [X, ya, za], [X, yb, zb], [-X, yb, zb], [0, 1, s], { t, c }, u); this.q([-X, ya - th, za], [X, ya - th, za], [X, yb - th, zb], [-X, yb - th, zb], [0, -1, -s * 0.2], { t: 'madeira', c: ESC, tons: [0.6, 0.6, 0.6, 0.6] });
        for (const e of [-1, 1]) this.q([e * (X + 0.02), ya + 0.03, za], [e * (X + 0.02), yb + 0.03, zb], [e * (X + 0.02), yb - th - 0.06, zb], [e * (X + 0.02), ya - th - 0.06, za], [e, 0, 0], { t: 'madeira', c: o.bz || ESC });
        if (i === n - 1) this.q([-X, yb + 0.02, zb], [X, yb + 0.02, zb], [X, yb - th - 0.05, zb], [-X, yb - th - 0.05, zb], [0, 0, s], { t: 'madeira', c: o.bz || ESC }); }
      if (this.det) { this.cil(0, hc + 0.0, 0, 0.1, w + 0.12, { r: [0, 0, Math.PI / 2], c: mix(c, '#2a1608', 0.35), t: 'madeira', lados: 8 }); if (o.caibros !== false) for (const s of [1, -1]) for (let i = 0; i <= Math.round(w / 0.6); i++) { const xx = -X + 0.12 + i * (w - 0.24) / Math.round(w / 0.6); this.cx(xx, this.perfil(1, hc) - th - 0.07, s * (D - 0.16), 0.08, 0.1, 0.36, { c: ESC, t: 'madeira', seco: 1 }); } }
      else this.cx(0, hc, 0, w + 0.1, 0.14, 0.2, { c: mix(c, '#2a1608', 0.35), seco: 1 });
    });
  }
  // parede triangular que fecha o telhado de duas águas
  empena(x, y, z, dw, d, hc, s, o = {}) { const n = this.det ? 5 : 2; this.em([x, y, z], [0, o.ry || 0, 0], 1, () => { for (const k of [1, -1]) for (let i = 0; i < n; i++) { const a = i / n * dw / d, b = (i + 1) / n * dw / d, za = k * d / 2 * a, zb = k * d / 2 * b, ya = Math.max(0, this.perfil(a, hc) - 0.08), yb = Math.max(0, this.perfil(b, hc) - 0.08); this.q([0, ya, za], [0, yb, zb], [0, -0.35, zb], [0, -0.35, za], [s, 0, 0], { t: 'madeira', c: MAD, ...o }, [[za, -ya], [zb, -yb], [zb, 0.35], [za, 0.35]]); } }); }
  // telhado de quatro águas
  telhado4(x, y, z, w, d, hc, o = {}) {
    if (d > w) return this.em([x, y, z], [0, Math.PI / 2, 0], 1, () => this.telhado4(0, 0, 0, d, w, hc, o));
    const n = this.det ? 5 : 2, th = o.th ?? 0.12, c = o.c, t = o.t || 'telha', r = Math.max(0, (w - d) / 2), A = f => [r + (w / 2 - r) * f, d / 2 * f, this.perfil(f, hc)], L = [0]; for (let i = 1; i <= n; i++) { const a = A((i - 1) / n), b = A(i / n); L.push(L[i - 1] + Math.hypot(b[1] - a[1], b[2] - a[2])); }
    this.em([x, y, z], [0, 0, 0], 1, () => {
      for (let i = 0; i < n; i++) { const [ax, az, ay] = A(i / n), [bx, bz, by] = A((i + 1) / n), va = L[i], vb = L[i + 1];
        for (const s of [1, -1]) { this.q([-ax, ay, s * az], [ax, ay, s * az], [bx, by, s * bz], [-bx, by, s * bz], [0, 1, s], { t, c }, [[-ax, va], [ax, va], [bx, vb], [-bx, vb]]); this.q([s * ax, ay, -az], [s * ax, ay, az], [s * bx, by, bz], [s * bx, by, -bz], [s, 1, 0], { t, c }, [[-az, va], [az, va], [bz, vb], [-bz, vb]]);
          if (i === n - 1) { this.q([-bx, by + 0.02, s * bz], [bx, by + 0.02, s * bz], [bx, by - th - 0.05, s * bz], [-bx, by - th - 0.05, s * bz], [0, 0, s], { t: 'madeira', c: ESC }); this.q([s * bx, by + 0.02, -bz], [s * bx, by + 0.02, bz], [s * bx, by - th - 0.05, bz], [s * bx, by - th - 0.05, -bz], [s, 0, 0], { t: 'madeira', c: ESC }); } } }
      const [bx, bz, by] = A(1); this.q([-bx, by - th, -bz], [bx, by - th, -bz], [bx, by - th, bz], [-bx, by - th, bz], [0, -1, 0], { t: 'madeira', c: ESC, tons: [0.6, 0.6, 0.6, 0.6] });
      const cc = mix(c, '#2a1608', 0.35); if (r > 0.05) this.cx(0, hc, 0, r * 2 + 0.15, 0.14, 0.18, { c: cc });
      if (this.det) for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < n; i++) { const a = A(i / n), b = A((i + 1) / n); this.viga([sx * a[0], a[2] + 0.02, sz * a[1]], [sx * b[0], b[2] + 0.02, sz * b[1]], 0.11, { c: cc, seco: 1 }); }
    });
  }
  // toldo listrado, curvo, com barrado de ondinhas; balança com o vento
  toldo(x, y, z, w, prof, queda, c, o = {}) {
    const n = o.n || Math.max(4, Math.round(w / 0.34)), m = this.det ? 4 : 1, bar = 0.2, c2 = o.c2 || '#fff6e2', f = t => [Math.sin(t * Math.PI / 2) * prof * 0.35 + t * prof * 0.65, -queda * (t * t * 0.6 + t * 0.4)];
    this.em([x, y, z], [0, o.ry || 0, 0], 1, () => { for (let i = 0; i < n; i++) { const x0 = -w / 2 + i * w / n, x1 = x0 + w / n, cor = i % 2 ? c2 : c, V = (a, b, d) => Math.max(0, d / prof) * 0.75;
      for (let j = 0; j < m; j++) { const [za, ya] = f(j / m), [zb, yb] = f((j + 1) / m); this.q([x0, ya, za], [x1, ya, za], [x1, yb, zb], [x0, yb, zb], [0, 1, 0.5], { t: 'reboco', c: cor, vento: V, dois: this.det }); }
      const [ze, ye] = f(1), R = w / n / 2; if (!this.det) { this.q([x0, ye, ze], [x1, ye, ze], [x1, ye - bar, ze], [x0, ye - bar, ze], [0, 0, 1], { t: 'reboco', c: cor }); continue; }
      const k = this.n, cc = this.tom({ c: cor }), P = [[x0, ye], [x1, ye], [x1, ye - bar + 0.07]]; for (let a = 1; a < 5; a++) P.push([x0 + R + Math.cos(a / 5 * Math.PI) * R, ye - bar + 0.07 - Math.sin(a / 5 * Math.PI) * 0.09]); P.push([x0, ye - bar + 0.07]);
      for (const s of [1, -1]) { const b = this.n; P.forEach(p => this.v(p[0], p[1], ze + s * 0.004, 0, 0, s, p[0], -p[1], cc, { t: 'reboco', vento: 1.1 })); for (let a = 1; a < P.length - 1; a++) s < 0 ? this.idx.push(b, b + a, b + a + 1) : this.idx.push(b, b + a + 1, b + a); } }
      if (this.det) for (const s of [-1, 1]) this.viga([s * (w / 2 - 0.05), -queda - 0.02, prof - 0.04], [s * (w / 2 - 0.05), -queda - 0.45, 0], 0.045, { c: ESC, seco: 1 }); });
  }
  // janela na frente (+z): moldura, vidro que acende, travessas, peitoril e floreira
  janela(x, y, z, w, h, o = {}) {
    this.em([x, y, z], [0, o.ry || 0, 0], 1, () => { const c = o.mold || ESC, luz = this.est > 1 && o.apagada ? 0 : o.luz ?? 1; this.ad(0, 0, 0.02, w, h, 'vidro', [0, 0, 1, 1], { luz });
      if (!this.det) { this.cx(0, 0, -0.01, w + 0.18, h + 0.18, 0.04, { c, seco: 1 }); return; }
      for (const s of [-1, 1]) { this.cx(s * (w / 2 + 0.03), 0, 0.03, 0.1, h + 0.16, 0.1, { t: 'madeira', c, vert: 1 }); this.cx(0, s * (h / 2 + 0.03), 0.03, w + 0.16, 0.1, 0.1, { t: 'madeira', c }); }
      if (o.trav !== false) { this.cx(0, 0, 0.03, 0.04, h, 0.03, { c, seco: 1 }); this.cx(0, h * 0.08, 0.03, w, 0.04, 0.03, { c, seco: 1 }); }
      if (o.folhas) for (const s of [-1, 1]) this.em([s * (w / 2 + 0.24), 0, 0.03], [0, -s * 0.18, 0], 1, () => { this.cx(0, 0, 0, 0.34, h + 0.1, 0.05, { t: 'madeira', c: o.folhas }); for (const k of [-0.3, 0.3]) this.cx(0, k * h, 0.03, 0.3, 0.05, 0.03, { c: mix(o.folhas, '#000000', 0.25), seco: 1 }); });
      if (o.flores) { this.cx(0, -h / 2 - 0.17, 0.14, w + 0.1, 0.16, 0.2, { t: 'madeira', c: MAD }); const N = Math.round(w / 0.16), F2 = ['#e63e6d', '#f2c230', '#fff6e0', '#ff8a3d']; for (let i = 0; i <= N; i++) { const xx = -w / 2 + i * w / N; this.esf(xx, -h / 2 - 0.07, 0.14, 0.085, { c: i % 2 ? '#4f9a3f' : '#3f8536', seg: 6 }); this.esf(xx + 0.03, -h / 2 + 0.0, 0.17 + (i % 2) * 0.03, 0.042, { c: F2[i % 4], seg: 5 }); } }
      else this.cx(0, -h / 2 - 0.09, 0.09, w + 0.26, 0.06, 0.2, { t: 'madeira', c }); });
  }
  porta(x, y, z, w, h, c, o = {}) {
    this.em([x, y + h / 2, z], [0, o.ry || 0, 0], 1, () => { this.cx(0, 0, 0.0, w, h, 0.08, { t: 'madeira', c, vert: 1, esc: 1.2 }); const m = o.mold || ESC; if (o.disco != null) this.disco(o.disco, 0, h * 0.18, 0.05, Math.min(0.27, w * 0.34), { luz: 0.35 });
      if (!this.det) return; for (const s of [-1, 1]) this.cx(s * (w / 2 + 0.05), 0.03, 0.02, 0.12, h + 0.08, 0.14, { t: 'madeira', c: m, vert: 1 }); this.cx(0, h / 2 + 0.07, 0.02, w + 0.3, 0.14, 0.16, { t: 'madeira', c: m });
      if (o.vidro) { this.ad(0, h * 0.2, 0.05, w * 0.6, h * 0.32, 'vidro', [0, 0, 1, 1], { luz: 1 }); this.cx(0, h * 0.2, 0.05, 0.035, h * 0.32, 0.03, { c: m, seco: 1 }); for (const s of [-1, 1]) this.cx(0, h * 0.2 + s * h * 0.17, 0.05, w * 0.68, 0.05, 0.04, { c: m, seco: 1 }); }
      this.cx(0, -h * 0.34, 0.05, w * 0.72, 0.07, 0.03, { c: mix(c, '#000000', 0.25), seco: 1 }); this.esf(w * 0.36 * (o.mao || 1), -0.05, 0.08, 0.045, { c: '#e8c36a', brilho: 1, seg: 6 }); this.cx(0, -h / 2 + 0.01, 0.16, w + 0.3, 0.06, 0.34, { t: 'pedra', c: PED }); });
  }
  vaso(x, z, s = 1, o = {}) {
    this.em([x, 0.05, z], [0, x * 3, 0], s, () => { this.cil(0, 0.17, 0, 0.15, 0.34, { rt: 0.21, c: o.pote || '#b5653a', t: 'reboco' }); if (this.det) this.toro(0, 0.33, 0, 0.2, 0.03, { r: [Math.PI / 2, 0, 0], c: '#9c5330' });
      if (!this.det) { this.esf(0, 0.55, 0, 0.28, { c: '#4c9440' }); return; } for (let i = 0; i < 6; i++) { const a = i * 1.047; this.esf(Math.cos(a) * 0.13, 0.46 + (i % 2) * 0.06, Math.sin(a) * 0.13, 0.13, { c: i % 2 ? '#57a045' : '#3f8536', seg: 7 }); } this.esf(0, 0.62, 0, 0.14, { c: '#63ad4e', seg: 7 });
      const F2 = o.flores || ['#e63e6d', '#f2c230', '#fff6e0']; for (let i = 0; i < 7; i++) { const a = i * 2.4; this.esf(Math.cos(a) * 0.19, 0.55 + (i % 3) * 0.07, Math.sin(a) * 0.19, 0.045, { c: F2[i % F2.length], seg: 5 }); } });
  }
  lampiao(x, y, z, o = {}) { const lz = this.est > 1 && o.queima ? -1.4 : 1.5; this.chao(x, z + 0.55, 1.7); if (!this.det) { this.cx(x, y, z + 0.14, 0.14, 0.2, 0.14, { c: '#ffd98a', luz: lz, seco: 1 }); return; } this.cx(x, y + 0.2, z + 0.08, 0.05, 0.05, 0.2, { c: '#33383d', seco: 1 }); this.cx(x, y, z + 0.16, 0.13, 0.2, 0.13, { c: '#ffdf9a', luz: lz, brilho: 1 }); this.cil(x, y + 0.14, z + 0.16, 0.13, 0.09, { rt: 0.03, c: '#33383d', lados: 8 }); this.cil(x, y - 0.12, z + 0.16, 0.05, 0.05, { rt: 0.09, c: '#33383d', lados: 8 }); }
  // lampiões na parede dos fundos (zb = parede), para o prédio não ficar apagado visto por trás
  fundos(zb, ...xs) { this.em([0, 0, zb], [0, Math.PI, 0], 1, () => { for (const x of xs) this.lampiao(-x, 2.0, 0); }); }
  // corpo do prédio: base de pedra, parede, pilares de madeira nos cantos e viga em cima
  corpo(x, z, w, d, h, o = {}) {
    const y0 = 0.06; this.cx(x, y0 + h / 2, z, w, h, d, { t: o.t || 'reboco', c: o.c || PAR, topo: 0.72, seco: 1, semBase: 1, esc: o.esc || 1 }); this.cx(x, y0 + 0.24, z, w + 0.14, 0.48, d + 0.14, { t: 'pedra', c: o.base || PED, semBase: 1, esc: 0.9 });
    if (this.det) this.cx(x, y0 + 0.51, z, w + 0.2, 0.07, d + 0.2, { t: 'madeira', c: ESC }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.cx(x + sx * w / 2, y0 + h / 2 + 0.2, z + sz * d / 2, 0.18, h - 0.4, 0.18, { t: 'madeira', c: o.pilar || ESC, vert: 1 });
    if (this.det) this.cx(x, y0 + h - 0.08, z, w + 0.12, 0.16, d + 0.12, { t: 'madeira', c: o.pilar || ESC });
  }
  chao(x, z, r) { _v.set(x, 0, z).applyMatrix4(this.M[this.M.length - 1]); this.pocas.push([_v.x, _v.z, r]); } // luz quente no chão à noite
  chamine(x, y, z) { _v.set(x, y, z).applyMatrix4(this.M[this.M.length - 1]); this.fumaca.push([_v.x, _v.y, _v.z]); }
  laje(w, d, c = '#e4d3ac') { this.cx(0, 0.02, 0, w, 0.12, d, { t: 'piso', c, ch: 0.03, semBase: 1 }); }
  // remendos do estágio 2: tábuas pregadas, telha faltando, lona e mato na base
  remendo(x, y, z, ry = 0) { if (this.est < 2) return; this.em([x, y, z], [0, ry, 0], 1, () => { this.cx(0, 0.05, 0.05, 0.95, 0.15, 0.04, { t: 'madeira', c: '#b08a5a', r: [0, 0, 0.42] }); this.cx(0.03, -0.02, 0.09, 0.9, 0.14, 0.04, { t: 'madeira', c: '#9c7748', r: [0, 0, -0.35] }); }); }
  mato(x, z) { if (this.est < 2 || !this.det) return; for (let i = 0; i < 6; i++) { const a = i * 1.05; this.em([x + Math.cos(a) * 0.09, 0, z + Math.sin(a) * 0.09], [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5], 1, () => this.cil(0, 0.2, 0, 0.035, 0.42, { rt: 0.002, c: i % 2 ? '#7f9a3e' : '#94a94a', lados: 4 })); } }
  buraco(x, y, z, inc, w = 0.6, h = 0.4, ry = 0) { if (this.est < 2) return; this.em([x, y, z], [0, ry, 0], 1, () => this.em([0, 0, 0], [inc, 0, 0], 1, () => { this.cx(0, 0.02, 0, w, 0.05, h, { c: '#3a2a1e', t: 'madeira', seco: 1 }); this.cx(w * 0.2, 0.06, 0.03, w * 0.9, 0.05, 0.16, { t: 'madeira', c: '#b08a5a', r: [0, 0.25, 0] }); })); }
  bandeirinhas(a, b, n, y, bar = 0.18) { if (!this.det) return; const C = ['#e63e6d', '#f2c230', '#3a8fd6', '#5cb34a', '#ff8a3d']; for (let i = 0; i < n; i++) { const P = t => [a[0] + (b[0] - a[0]) * t, y - Math.sin(t * Math.PI) * bar, a[1] + (b[1] - a[1]) * t], p = P(i / n), q = P((i + 1) / n); this.viga(p, q, 0.015, { c: '#fff6e0', seco: 1, vento: 0.5 }); const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, mz = (p[2] + q[2]) / 2, e = 0.7; for (const s of [1, -1]) this.q([p[0] + (mx - p[0]) * (1 - e), p[1], p[2] + (mz - p[2]) * (1 - e)], [q[0] - (q[0] - mx) * (1 - e), q[1], q[2] - (q[2] - mz) * (1 - e)], [mx, my - 0.2, mz], [mx, my - 0.2, mz], [0, 0, s], { c: C[i % 5], vento: (x, y2) => (y2 < my - 0.1 ? 1.6 : 0.5) }); } }
  varal(x0, x1, y, z, n) { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t; this.esf(x, y - Math.sin(t * Math.PI) * 0.05, z, 0.055, { c: '#ffe2a0', luz: this.est > 1 && i % 3 === 1 ? 0 : 1.6, seg: this.det ? 7 : 4, vento: 1 }); } }
  geometria() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.cor, 3)); g.setAttribute('aux', new THREE.Float32BufferAttribute(this.aux, 4)); g.setIndex(this.idx); g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
}

// ---------- os prédios (frente = +z; w e d em metros; c = cor da função) ----------
const PREDIOS = {
  lanchonete(m, w, d, c) {
    const W = w - 0.7, D = d - 1.35, zc = -0.32, zf = zc + D / 2, H = 2.5, lw = Math.min(W - 0.7, 2.4); m.laje(w - 0.06, d - 0.06);
    // cozinha aberta: o fundo com as prateleiras fica recuado e o balcão avança
    const rec = 0.75; m.corpo(0, zc, W, D, H, { t: 'madeira', c: '#f2dcae' });
    m.em([0, 0, zf], null, 1, () => { m.foto(0, 0, 1.68, 0.03, lw, 1.06, { luz: 0.95 }); // cozinha
      for (const s of [-1, 1]) { m.cx(s * (lw / 2 + 0.07), 1.68, 0.1, 0.14, 1.3, 0.24, { t: 'madeira', c: ESC, vert: 1 }); } m.cx(0, 2.27, 0.1, lw + 0.3, 0.14, 0.26, { t: 'madeira', c: ESC });
      m.cx(0, 1.1, 0.26, lw + 0.4, 0.1, 0.62, { t: 'madeira', c: MAD }); m.cx(0, 0.62, 0.12, lw + 0.2, 0.86, 0.24, { t: 'madeira', c, vert: 1 });
      if (m.det) { for (const s of [-1, 0, 1]) m.cx(s * lw * 0.36, 0.88, 0.3, 0.07, 0.34, 0.3, { c: ESC, t: 'madeira' });
        // em cima do balcão: molhos, bandeja com lanche, suco e porta-guardanapo
        for (const [x, k] of [[-0.95, '#d6352c'], [-0.8, '#f2c230']]) { m.cil(x, 1.27, 0.34, 0.05, 0.22, { c: k, brilho: 0.6 }); m.cil(x, 1.42, 0.34, 0.045, 0.09, { rt: 0.01, c: k }); }
        m.cx(0.05, 1.17, 0.36, 0.5, 0.03, 0.32, { c: '#8f4a2a' }); hamburguer(m, -0.05, 1.27, 0.36, 0.13); m.cil(0.2, 1.28, 0.36, 0.055, 0.2, { rt: 0.075, c: '#ff9a3c', brilho: 0.5 }); m.cil(0.22, 1.43, 0.36, 0.01, 0.16, { c: '#fff6e0', r: [0, 0, -0.25] }); m.cx(0.85, 1.21, 0.34, 0.16, 0.12, 0.12, { c: '#b9c2c9', brilho: 0.8 }); m.cx(0.85, 1.27, 0.34, 0.12, 0.05, 0.07, { c: '#fff' }); } });
    m.toldo(0, 2.42, zf + 0.12, W + 0.1, 1.05, 0.42, c); m.varal(-W / 2, W / 2, 1.86, zf + 1.13, m.det ? 9 : 5);
    const hc = 1.25, tw = w - 0.12, td = D + 0.75; m.telhado2(0, H + 0.06, zc, tw, td, hc, { c }); for (const s of [-1, 1]) { m.empena(s * W / 2, H + 0.06, zc, D, td, hc, s, { c: '#e3c08a' }); if (m.det) m.em([s * (W / 2 + 0.02), H + 0.5, zc], [0, s * Math.PI / 2, 0], 1, () => { m.toro(0, 0, 0.02, 0.2, 0.04, { c: ESC }); m.disco(13, 0, 0, 0.01, 0.2); }); }
    // letreiro no beiral da frente e o hambúrguer gigante em cima do telhado
    m.letreiro('LANCHES', 0, H + 0.62, zf + 0.42, Math.min(2.5, W), 0.6, { inc: -0.12, dois: 1 }); if (m.det) for (const s of [-1, 1]) m.cx(s * 0.9, H + 0.28, zf + 0.34, 0.08, 0.3, 0.08, { c: ESC });
    m.cil(-0.35, H + hc + 0.12, zc, 0.34, 0.28, { rt: 0.28, c: ESC, t: 'madeira' }); m.em([-0.35, H + hc + 0.62, zc], [0.16, 0, m.est > 1 ? 0.16 : 0.05], 1, () => hamburguer(m, 0, 0, 0, 0.68));
    // chaminé com fumaça
    const cx = W / 2 - 0.45, cz2 = zc - 0.45; m.cx(cx, H + 1.0, cz2, 0.42, 1.2, 0.42, { t: 'pedra', c: PED }); m.cx(cx, H + 1.62, cz2, 0.54, 0.1, 0.54, { c: ESC }); m.chamine(cx, H + 1.75, cz2);
    m.janela(W / 2 + 0.01, 1.55, zc - 0.05, 0.8, 0.8, { ry: Math.PI / 2, folhas: c, flores: 1 }); m.janela(-W / 2 - 0.01, 1.55, zc - 0.05, 0.8, 0.8, { ry: -Math.PI / 2, folhas: c, flores: 1, apagada: 1 }); m.porta(-0.5, 0.06, zc - D / 2 - 0.01, 0.85, 1.9, c, { ry: Math.PI }); m.janela(0.85, 1.65, zc - D / 2 - 0.01, 0.75, 0.75, { ry: Math.PI, folhas: c }); m.fundos(zc - D / 2, -1.2);
    if (m.det) { for (const [x, y, z, s] of [[0.7, 0.3, -0.3, 0.46], [1.15, 0.3, -0.28, 0.42], [0.9, 0.72, -0.3, 0.38]]) caixote(m, x, y, zc - D / 2 + z, s); }
    lousa(m, w / 2 - 0.62, d / 2 - 0.42, 2); m.vaso(-w / 2 + 0.32, d / 2 - 0.34, 1); m.lampiao(-lw / 2 - 0.28, 1.75, zf, { queima: 1 }); m.lampiao(lw / 2 + 0.28, 1.75, zf); m.chao(0, d / 2 - 0.2, 2.6);
    m.remendo(-W / 2 - 0.02, 1.2, zc + 0.75, -Math.PI / 2); m.remendo(-lw / 2 + 0.1, 0.65, zf + 0.25); m.buraco(0.8, H + 0.72, zc + 0.62, 0.72); m.mato(W / 2 + 0.12, zf); m.mato(-W / 2 - 0.1, zc); m.mato(-0.8, zf + 0.42);
  },
  loja(m, w, d, c) {
    const W = w - 0.7, D = d - 1.05, zc = -0.22, zf = zc + D / 2, H = 2.55; m.laje(w - 0.06, d - 0.06); m.corpo(0, zc, W, D, H, { c: '#f8ecd6' });
    // vitrine que avança, com bichinhos de pelúcia, e porta redonda
    const vx = -W * 0.2, vw = Math.min(1.75, W * 0.54), pz = 0.34; m.em([vx, 0, zf], null, 1, () => { m.cx(0, 0.5, pz / 2, vw + 0.16, 0.9, pz, { t: 'madeira', c, vert: 1 }); m.cx(0, 0.98, pz / 2 + 0.03, vw + 0.26, 0.08, pz + 0.12, { t: 'madeira', c: ESC }); m.foto(1, 0, 1.6, 0.03, vw, 1.14, { luz: 0.95 });
      for (const s of [-1, 1]) m.cx(s * (vw / 2 + 0.04), 1.6, pz / 2, 0.1, 1.2, pz, { t: 'madeira', c: '#fff6e2', vert: 1 }); m.cx(0, 2.2, pz / 2 + 0.03, vw + 0.24, 0.1, pz + 0.1, { t: 'madeira', c: ESC });
      if (m.det) { pelucia(m, -vw * 0.3, 1.02, 0.22, 0.24, '#e8b84a', 'girafa'); pelucia(m, 0.02, 1.02, 0.24, 0.22, '#8e8a92', 'elefante'); pelucia(m, vw * 0.32, 1.02, 0.22, 0.22, '#c98a3a', 'leao'); m.cx(0, 1.6, pz - 0.02, 0.035, 1.14, 0.03, { c: '#fff6e2', seco: 1 }); } });
    const px = W * 0.31; m.porta(px, 0.06, zf + 0.02, 0.86, 1.95, c, { vidro: 1, mao: -1 }); m.toldo(0, 2.42, zf + 0.12, W + 0.1, 0.95, 0.36, c); m.varal(-W / 2, W / 2, 1.94, zf + 1.03, m.det ? 9 : 5);
    const hc = 1.35; m.telhado4(0, H + 0.06, zc, w - 0.12, D + 0.72, hc, { c }); m.letreiro('PRESENTES', 0, H + 0.6, zf + 0.42, Math.min(2.6, W), 0.58, { inc: -0.12, dois: 1 }); if (m.det) for (const s of [-1, 1]) m.cx(s * 0.9, H + 0.28, zf + 0.34, 0.08, 0.3, 0.08, { c: ESC });
    // caixa de presente gigante no alto
    m.em([0, H + hc + 0.02, zc], [0, 0.5, m.est > 1 ? 0.12 : 0], 1, () => presente(m, 0, 0.02, 0, 0.92, '#f2c230', '#e63e6d'));
    m.janela(W / 2 + 0.01, 1.5, zc, 0.85, 0.85, { ry: Math.PI / 2, folhas: c, flores: 1 }); m.janela(-W / 2 - 0.01, 1.5, zc, 0.85, 0.85, { ry: -Math.PI / 2, folhas: c, flores: 1, apagada: 1 }); m.porta(0.4, 0.06, zc - D / 2 - 0.01, 0.8, 1.85, MAD, { ry: Math.PI }); m.janela(-0.8, 1.65, zc - D / 2 - 0.01, 0.75, 0.75, { ry: Math.PI, folhas: c }); m.fundos(zc - D / 2, 1.1);
    if (m.det) { caixote(m, -0.6, 0.3, zc - D / 2 - 0.28, 0.44); m.em([-1.08, 0.26, zc - D / 2 - 0.28], [0, 0.3, 0], 1, () => presente(m, 0, -0.2, 0, 0.36, '#3a8fd6', '#fff6e0')); }
    // balões presos num pesinho
    const bx = -w / 2 + 0.3, bz = d / 2 - 0.34; m.cx(bx, 0.14, bz, 0.2, 0.16, 0.2, { c: '#7a5230' }); const B = ['#e63e6d', '#f2c230', '#3a8fd6', '#5cb34a', '#ff8a3d']; (m.det ? B : B.slice(0, 3)).forEach((k, i) => { const a = i * 1.257, x = bx + Math.cos(a) * 0.23 * (i ? 1 : 0.2), z = bz + Math.sin(a) * 0.2 * (i ? 1 : 0.2), y = 2.25 + (i ? (i % 2) * 0.26 : 0.55); if (m.est > 1 && i > 2) return;
      m.viga([bx, 0.2, bz], [x, y - 0.2, z], 0.012, { c: '#efe6d2', seco: 1, vento: (X, Y2) => Math.max(0, Y2) * 0 + 0 }); m.esf(x, y, z, 0.2, { c: k, brilho: 0.8, s: [1, 1.18, 1], seg: m.det ? 12 : 7, vento: 2.2 }); });
    m.vaso(w / 2 - 0.32, d / 2 - 0.34, 1, { flores: ['#f29bb0', '#fff6e0', '#b06ac0'] }); m.lampiao(px - 0.62, 1.8, zf, { queima: 1 }); m.lampiao(W / 2 - 0.02, 1.8, zf); m.chao(0, d / 2 - 0.2, 2.6);
    if (m.det) m.bandeirinhas([W / 2 + 0.2, zf + 0.35], [W / 2 + 0.2, zc - D / 2], 7, H - 0.12);
    m.remendo(W / 2 + 0.02, 1.0, zc + 0.95, Math.PI / 2); m.remendo(-W / 2 - 0.02, 1.0, zc - 0.85, -Math.PI / 2); m.buraco(0.75, H + 0.62, zc + 0.72, 0.72); m.mato(W / 2 + 0.12, zf); m.mato(-W / 2 - 0.1, zc); m.mato(0.2, zf + 0.1);
  },
  clinica(m, w, d, c) {
    const W = w - 1.0, D = d - 2.3, zc = -0.75, zf = zc + D / 2, H = 2.85; m.laje(w - 0.08, d - 0.08, '#dfe3dc'); m.corpo(0, zc, W, D, H, { c: '#fbf5e6' }); const hc = 1.7, tw = w - 0.2, td = D + 0.9; m.telhado4(0, H + 0.06, zc, tw, td, hc, { c });
    // pórtico da entrada: colunas, telhadinho e porta larga para o veículo
    const pw = 2.7, pp = 1.55, py = 2.55; for (const s of [-1, 1]) { m.cx(s * (pw / 2 - 0.12), 0.4, zf + pp - 0.2, 0.44, 0.72, 0.44, { t: 'pedra', c: PED }); m.cx(s * (pw / 2 - 0.12), 1.6, zf + pp - 0.2, 0.22, 1.9, 0.22, { t: 'madeira', c: ESC, vert: 1 }); if (m.det) m.viga([s * (pw / 2 - 0.12), 2.1, zf + pp - 0.2], [s * (pw / 2 - 0.62), 2.5, zf + pp - 0.2], 0.1, { c: ESC, t: 'madeira' }); }
    m.cx(0, py, zf + pp - 0.2, pw + 0.1, 0.2, 0.24, { t: 'madeira', c: ESC }); m.telhado2(0, py + 0.12, zf + pp / 2 - 0.42, pp + 1.15, pw + 0.5, 1.05, { c, ry: Math.PI / 2 }); m.empena(0, py + 0.1, zf + pp - 0.12, pw + 0.2, pw + 0.5, 1.05, 1, { ry: -Math.PI / 2, c: '#fbf5e6', t: 'reboco' });
    m.em([0, py + 0.5, zf + pp - 0.08], null, 1, () => { m.cil(0, 0, 0, 0.34, 0.08, { r: [Math.PI / 2, 0, 0], c: '#fff6e0', lados: m.det ? 20 : 10 }); m.disco(3, 0, 0, 0.05, 0.31, { luz: 0.9 }); }); m.letreiro('CLÍNICA', 0, 2.42, zf + pp + 0.0, 2.05, 0.46);
    for (const s of [-1, 1]) m.porta(s * 0.46, 0.06, zf + 0.02, 0.88, 2.05, c, { vidro: 1, mao: -s }); if (m.det) { m.cx(0, 2.3, zf + 0.04, 2.1, 0.14, 0.12, { c: ESC, t: 'madeira' }); m.cx(0, 0.09, zf + 0.85, 1.7, 0.03, 1.0, { c: mix(c, '#ffffff', 0.25), t: 'reboco' }); }
    for (const s of [-1, 1]) m.janela(s * (W / 2 - 0.64), 1.6, zf + 0.01, 0.7, 0.95, { folhas: c, flores: 1, apagada: s < 0 }); for (const s of [-1, 1]) for (const k of [-0.85, 0.85]) m.janela(s * (W / 2 + 0.01), 1.6, zc + k, 0.85, 0.95, { ry: s * Math.PI / 2, folhas: c }); for (const k of [-1.4, 1.4]) m.janela(k, 1.6, zc - D / 2 - 0.01, 0.95, 0.95, { ry: Math.PI, folhas: c }); m.porta(0, 0.06, zc - D / 2 - 0.01, 0.9, 1.95, MAD, { ry: Math.PI }); m.fundos(zc - D / 2, -0.66, 0.66); m.letreiro('CLÍNICA', 0, H + 0.3, zc - D / 2 - 0.56, 2.0, 0.46, { ry: Math.PI });
    // cruz verde grande no alto (nada de cruz vermelha, que é marca registrada) e farolete
    m.em([0, H + hc + 0.42, zc + 0.05], [-0.5, 0, m.est > 1 ? 0.14 : 0], 1, () => { const L = m.est > 1 ? -0.7 : 0.7; for (const [a, b, e, k, l] of [[1.36, 0.56, 0.16, '#fff6e0', 0], [0.56, 1.36, 0.16, '#fff6e0', 0], [1.2, 0.4, 0.24, '#37a856', L], [0.4, 1.2, 0.24, '#37a856', L]]) m.cx(0, 0, 0, a, b, e, { c: k, luz: l }); }); m.cil(0, H + hc - 0.1, zc, 0.14, 0.4, { c: ESC });
    // cercadinho com feno e bebedouro à direita; canteiro e mastro à esquerda
    const x0 = pw / 2 + 0.35, x1 = w / 2 - 0.2, z0 = zf + 0.2, z1 = d / 2 - 0.25; for (const [a, b] of [[[x0, z1], [x1, z1]], [[x1, z0], [x1, z1]], [[x0, z0 + 0.5], [x0, z1]]]) { const n = m.det ? 3 : 2; for (let i = 0; i <= n; i++) m.cx(a[0] + (b[0] - a[0]) * i / n, 0.42, a[1] + (b[1] - a[1]) * i / n, 0.1, 0.78, 0.1, { c: ESC, t: 'madeira', vert: 1 }); for (const y of [0.35, 0.65]) m.viga([a[0], y, a[1]], [b[0], y, b[1]], 0.07, { c: MAD, t: 'madeira' }); }
    m.cx((x0 + x1) / 2 + 0.12, 0.27, z0 + 0.42, 0.72, 0.4, 0.46, { t: 'palha', c: '#e8c562', r: [0, 0.2, 0] }); if (m.det) { m.cx((x0 + x1) / 2 + 0.12, 0.27, z0 + 0.42, 0.06, 0.42, 0.48, { c: '#a8552f', r: [0, 0.2, 0] }); m.cil(x0 + 0.38, 0.18, z1 - 0.42, 0.2, 0.22, { rt: 0.24, c: '#8a949c', brilho: 0.5 }); m.cil(x0 + 0.38, 0.27, z1 - 0.42, 0.2, 0.02, { c: '#5fb0e8', brilho: 1 }); }
    const gx = -(x0 + x1) / 2; m.cx(gx, 0.16, zf + 0.42, 1.0, 0.24, 0.5, { t: 'pedra', c: PED }); if (m.det) for (let i = 0; i < 7; i++) { m.esf(gx - 0.4 + i * 0.133, 0.36, zf + 0.42 + (i % 2 ? 0.08 : -0.08), 0.13, { c: i % 2 ? '#57a045' : '#3f8536', seg: 7 }); m.esf(gx - 0.4 + i * 0.133, 0.49, zf + 0.46, 0.05, { c: ['#fff6e0', '#4aa5d8', '#f2c230'][i % 3], seg: 5 }); } else m.esf(gx, 0.34, zf + 0.42, 0.3, { c: '#4c9440', s: [1.5, 0.7, 0.8] });
    const fx = -w / 2 + 0.45, fz = d / 2 - 0.45; m.cil(fx, 1.75, fz, 0.045, 3.4, { c: '#efe6d2' }); m.esf(fx, 3.5, fz, 0.08, { c: '#e8c36a', brilho: 1, seg: 7 }); { const n = m.det ? 5 : 1; for (let i = 0; i < n; i++) { const a = i / n * 0.95, b = (i + 1) / n * 0.95; m.q([fx + 0.04 + a, 3.38, fz], [fx + 0.04 + b, 3.38, fz], [fx + 0.04 + b, 2.78, fz], [fx + 0.04 + a, 2.78, fz], [0, 0, 1], { t: 'reboco', c, dois: 1, vento: x => (x - fx) * 2.6 }); } if (m.det) for (const s of [1, -1]) m.em([fx + 0.5, 3.08, fz + s * 0.03], [0, s < 0 ? Math.PI : 0, 0], 1, () => m.disco(12, 0, 0, 0, 0.21, { vento: x => (0.46 + s * x) * 2.6 })); }
    m.lampiao(-1.08, 1.95, zf); m.lampiao(1.08, 1.95, zf, { queima: 1 }); m.chao(0, zf + 1.2, 3.2); if (m.det) { m.cx(W / 2 - 0.4, 0.5, zc - D / 2 - 0.3, 0.7, 0.7, 0.4, { c: '#d5dbe0' }); m.em([W / 2 - 0.4, 0.5, zc - D / 2 - 0.51], [0, Math.PI, 0], 1, () => m.adesivo(13, 0, 0, 0, 0.5)); }
    m.remendo(-W / 2 + 1.35, 1.0, zf + 0.02); m.remendo(W / 2 + 0.02, 1.1, zc, Math.PI / 2); m.buraco(-1.7, H + 0.72, zc + 1.45, 0.72, 0.8, 0.5); m.buraco(1.6, H + 0.9, zc + 1.2, 0.72, 0.5, 0.4); m.mato(-W / 2 - 0.1, zf); m.mato(W / 2 + 0.12, zc); m.mato(-1.2, zf + 0.12);
  },
  banheiro(m, w, d, c) {
    const W = w - 0.7, D = d - 0.95, zc = -0.24, zf = zc + D / 2, H = 2.55, hc = 1.15; m.laje(w - 0.06, d - 0.06, '#dbe6ea'); m.corpo(0, zc, W, D, H, { c: '#eef4f2' }); azulejo(m, 0, zf + 0.075, W - 0.1, 1.35, c);
    m.telhado2(0, H + 0.06, zc, w - 0.12, D + 0.85, hc, { c }); for (const s of [-1, 1]) { m.empena(s * W / 2, H + 0.06, zc, D, D + 0.85, hc, s, { c: '#d9c39a' }); if (m.det) m.em([s * (W / 2 + 0.02), H + 0.42, zc], [0, s * Math.PI / 2, 0], 1, () => { m.toro(0, 0, 0.02, 0.19, 0.04, { c: ESC }); m.disco(13, 0, 0, 0.01, 0.19); }); }
    m.porta(-0.7, 0.06, zf + 0.06, 0.82, 1.88, '#2b78b8', { disco: 0 }); m.porta(0.7, 0.06, zf + 0.06, 0.82, 1.88, '#d2528a', { disco: 1, mao: -1 });
    // mureta de azulejo entre as portas; bebedouro ao lado
    m.cx(0, 0.62, zf + 0.32, 0.16, 1.12, 0.56, { t: 'piso', c: mix(c, '#ffffff', 0.35), esc: 1.2 }); m.cx(0, 1.21, zf + 0.32, 0.24, 0.08, 0.66, { t: 'madeira', c: ESC }); m.letreiro('BANHEIRO', 0, H - 0.02, zf + 0.46, Math.min(2.3, W), 0.48, { inc: -0.08 });
    // placas redondas grandes no telhado, viradas para quem olha de cima
    for (const [x, i] of [[-0.72, 0], [0.72, 1]]) m.em([x, H + hc - 0.02, zc + 0.62], [-0.72, 0, m.est > 1 && i ? 0.2 : 0], 1, () => { m.cil(0, 0, -0.03, 0.62, 0.12, { r: [Math.PI / 2, 0, 0], c: '#fff6e0', lados: m.det ? 24 : 12 }); m.disco(i, 0, 0, 0.04, 0.57, { luz: 0.75 }); });
    caixaDagua(m, -W / 2 + 0.72, H + 0.62, zc - 0.78); m.janela(W / 2 + 0.01, 1.85, zc, 1.1, 0.5, { ry: Math.PI / 2 }); m.janela(-W / 2 - 0.01, 1.85, zc, 1.1, 0.5, { ry: -Math.PI / 2, apagada: 1 }); m.janela(0, 1.85, zc - D / 2 - 0.01, 1.3, 0.5, { ry: Math.PI }); m.fundos(zc - D / 2, -1.2, 1.2); m.letreiro('BANHEIRO', 0, H + 0.26, zc - D / 2 - 0.42, 1.9, 0.42, { ry: Math.PI });
    if (m.det) { m.em([W / 2 - 0.32, 0, zf + 0.28], null, 1, () => { m.cil(0, 0.45, 0, 0.09, 0.8, { c: '#c2b59e', t: 'pedra' }); m.cil(0, 0.88, 0, 0.15, 0.12, { rt: 0.21, c: '#e8eef0', brilho: 0.7 }); m.cil(0, 0.945, 0, 0.16, 0.01, { c: '#7cc4ea', brilho: 1 }); m.cil(0.1, 1.0, -0.05, 0.02, 0.12, { c: '#9aa6ae', brilho: 1 }); }); pisoMolhado(m, -W / 2 + 0.2, d / 2 - 0.5); }
    m.vaso(-w / 2 + 0.3, d / 2 - 0.28, 0.85, { flores: ['#4aa5d8', '#fff6e0'] }); m.vaso(w / 2 - 0.3, d / 2 - 0.28, 0.85, { flores: ['#f29bb0', '#fff6e0'] }); m.lampiao(-1.32, 1.95, zf, { queima: 1 }); m.lampiao(1.32, 1.95, zf); m.chao(0, d / 2 - 0.3, 2.3);
    m.remendo(-1.32, 1.1, zf + 0.08); m.remendo(W / 2 + 0.02, 1.0, zc - 0.7, Math.PI / 2); m.buraco(1.3, H + 0.52, zc + 1.02, 0.6); m.mato(W / 2 + 0.1, zc); m.mato(-W / 2 - 0.1, zf); m.mato(-1.3, zf + 0.12);
  },
  banheiro_familiar(m, w, d, c) {
    const W = w - 0.8, D = d - 0.95, zc = -0.24, zf = zc + D / 2, H = 2.6, hc = 1.3; m.laje(w - 0.06, d - 0.06, '#dbe6ea'); m.corpo(0, zc, W, D, H, { c: '#f6f3e4' }); azulejo(m, 0, zf + 0.075, W - 0.1, 1.35, c); m.telhado4(0, H + 0.06, zc, w - 0.12, D + 0.85, hc, { c });
    m.porta(-1.9, 0.06, zf + 0.06, 0.82, 1.88, '#2b78b8', { disco: 0 }); m.porta(-0.9, 0.06, zf + 0.06, 0.82, 1.88, '#d2528a', { disco: 1, mao: -1 });
    // porta larga da família (carrinho de bebê), com toldinho amarelo
    for (const s of [-1, 1]) m.porta(0.9 + s * 0.38, 0.06, zf + 0.06, 0.74, 1.98, '#f0b72a', { disco: s < 0 ? 2 : 15, mao: -s }); m.toldo(0.9, 2.42, zf + 0.1, 1.9, 0.62, 0.24, '#f0b72a', { n: 6 }); m.letreiro('FAMÍLIA', -1.15, H + 0.4, zf + 0.44, 2.1, 0.52, { inc: -0.12, dois: 1 });
    // patinho de borracha gigante no alto
    m.cx(0, H + hc + 0.03, zc, 1.0, 0.1, 0.7, { t: 'madeira', c: ESC }); m.em([0, H + hc + 0.08, zc], [0, -0.45, m.est > 1 ? 0.13 : 0], 1.0, () => patinho(m));
    m.janela(2.25, 1.65, zf + 0.07, 0.5, 0.8, { flores: 1 }); m.janela(W / 2 + 0.01, 1.8, zc, 1.1, 0.6, { ry: Math.PI / 2 }); m.janela(-W / 2 - 0.01, 1.8, zc, 1.1, 0.6, { ry: -Math.PI / 2, apagada: 1 }); for (const k of [-1.4, 1.4]) m.janela(k, 1.85, zc - D / 2 - 0.01, 1.1, 0.5, { ry: Math.PI }); m.fundos(zc - D / 2, 0); caixaDagua(m, -W / 2 + 0.95, H + 0.5, zc - 0.72);
    if (m.det) { carrinho(m, 2.25, d / 2 - 0.42); pisoMolhado(m, -W / 2 + 0.15, d / 2 - 0.5); } m.vaso(-w / 2 + 0.32, d / 2 - 0.26, 0.85, { flores: ['#4aa5d8', '#f2c230'] }); m.vaso(w / 2 - 0.26, d / 2 - 0.26, 0.85, { flores: ['#f29bb0', '#f2c230'] });
    m.lampiao(-0.22, 1.95, zf); m.lampiao(1.86, 1.95, zf, { queima: 1 }); m.chao(-1.4, d / 2 - 0.4, 1.9); m.chao(1.1, d / 2 - 0.3, 2.1); m.remendo(-0.2, 1.0, zf + 0.08); m.remendo(W / 2 + 0.02, 1.0, zc - 0.7, Math.PI / 2); m.buraco(1.5, H + 0.5, zc + 1.12, 0.65); m.mato(W / 2 + 0.1, zc); m.mato(-W / 2 - 0.1, zf);
  },
  centro(m, w, d, c) {
    // casa da equipe: bloco grande + varanda coberta com o refeitório ao ar livre
    const W = w - 0.9, D = d - 2.5, zc = -0.85, zf = zc + D / 2, H = 2.9, hc = 1.65, vz = 1.75; m.laje(w - 0.08, d - 0.08, '#e2d6b8'); m.corpo(0, zc, W, D, H, { t: 'madeira', c: '#ecd9b0' }); m.telhado2(0, H + 0.06, zc, w - 0.25, D + 0.8, hc, { c });
    for (const s of [-1, 1]) { m.empena(s * W / 2, H + 0.06, zc, D, D + 0.8, hc, s, { c: '#d9bb86' }); m.em([s * (W / 2 + 0.03), H + 0.62, zc], [0, s * Math.PI / 2, 0], 1, () => { m.toro(0, 0, 0.03, 0.34, 0.06, { c: ESC }); m.disco(6, 0, 0, 0.02, 0.33, { luz: 0.7 }); }); }
    // varanda: telhado mais baixo, colunas, mesa do refeitório e cozinha
    const y0 = 2.62, y1 = 2.12, z1 = zf + vz; m.q([-W / 2 - 0.2, y0, zf], [W / 2 + 0.2, y0, zf], [W / 2 + 0.2, y1, z1], [-W / 2 - 0.2, y1, z1], [0, 1, 0.3], { t: 'telha', c: mix(c, '#fff6e0', 0.14) }, [[0, 0], [W + 0.4, 0], [W + 0.4, 1.85], [0, 1.85]]); m.q([-W / 2 - 0.2, y0 - 0.1, zf], [W / 2 + 0.2, y0 - 0.1, zf], [W / 2 + 0.2, y1 - 0.1, z1], [-W / 2 - 0.2, y1 - 0.1, z1], [0, -1, 0], { t: 'madeira', c: ESC, tons: [0.6, 0.6, 0.6, 0.6] });
    m.cx(0, y1 - 0.05, z1, W + 0.46, 0.2, 0.09, { t: 'madeira', c: ESC }); for (const s of [-1, 1]) m.viga([s * (W / 2 + 0.2), y0 - 0.05, zf], [s * (W / 2 + 0.2), y1 - 0.05, z1], 0.16, { c: ESC, larg: 0.08, t: 'madeira' });
    for (const x of [-W / 2, -0.35, 0.75, W / 2]) { m.cx(x, 1.02, z1 - 0.18, 0.16, 2.0, 0.16, { t: 'madeira', c: ESC, vert: 1 }); m.cx(x, 0.24, z1 - 0.18, 0.32, 0.4, 0.32, { t: 'pedra', c: PED }); }
    m.porta(1.6, 0.06, zf + 0.02, 0.98, 2.0, c, { disco: 7, mao: -1 }); m.janela(-1.55, 1.55, zf + 0.01, 1.5, 0.95, { folhas: c }); m.janela(0.35, 1.55, zf + 0.01, 0.75, 0.95, {}); m.letreiro('EQUIPE', -0.95, H + 0.28, zf + 0.62, 2.4, 0.6, { inc: -0.12, dois: 1 }); if (m.det) for (const s of [-0.85, 0.85]) m.cx(-0.95 + s, H - 0.02, zf + 0.52, 0.08, 0.32, 0.08, { c: ESC });
    m.cx(-1.55, 0.78, zf + 0.95, 1.7, 0.08, 0.7, { t: 'madeira', c: MAD }); for (const s of [-1, 1]) { m.cx(-1.55, 0.46, zf + 0.95 + s * 0.6, 1.7, 0.07, 0.26, { t: 'madeira', c: MAD }); if (m.det) for (const k of [-0.65, 0.65]) { m.cx(-1.55 + k, 0.25, zf + 0.95 + s * 0.6, 0.08, 0.38, 0.2, { c: ESC, seco: 1 }); m.cx(-1.55 + k, 0.4, zf + 0.95 + s * 0.2, 0.08, 0.7, 0.08, { c: ESC, seco: 1 }); } }
    if (m.det) { for (const [x, k] of [[-2.0, '#d6453d'], [-1.5, '#3a8fd6'], [-1.05, '#f2c230']]) { m.cil(x, 0.88, zf + 0.85, 0.05, 0.12, { c: k }); m.toro(x + 0.06, 0.88, zf + 0.85, 0.03, 0.01, { c: k }); } m.cil(-1.7, 0.84, zf + 1.05, 0.16, 0.03, { c: '#fff6e0' }); hamburguer(m, -1.7, 0.92, zf + 1.05, 0.1); m.cil(-1.2, 0.95, zf + 1.1, 0.07, 0.24, { rt: 0.05, c: '#8fd0ea', brilho: 0.9 });
      // mural com o mapa, botas e ferramentas perto da porta
      m.cx(2.42, 1.55, zf + 0.05, 0.62, 0.72, 0.06, { t: 'madeira', c: ESC }); m.adesivo(11, 2.42, 1.55, zf + 0.09, 0.54); for (const x of [2.28, 2.5]) { m.cx(x, 0.24, zf + 0.22, 0.12, 0.32, 0.12, { c: '#3f6b3a' }); m.cx(x, 0.13, zf + 0.29, 0.12, 0.1, 0.24, { c: '#3f6b3a' }); } for (const [x, k] of [[0.86, '#c9a24a'], [1.0, '#9aa3ab']]) { m.viga([x, 0.1, zf + 0.22], [x - 0.02, 1.45, zf + 0.06], 0.035, { c: MAD, seco: 1 }); m.cx(x, 0.18, zf + 0.21, 0.2, 0.2, 0.05, { c: k }); } }
    // chapéu de safári gigante na cumeeira
    m.cil(0.7, H + hc + 0.05, zc, 0.34, 0.26, { t: 'madeira', c: ESC }); m.em([0.7, H + hc + 0.16, zc], [0.22, 0, m.est > 1 ? -0.2 : -0.06], 1, () => { const s = m.det ? 26 : 12; m.esf(0, 0.0, 0, 0.98, { c: '#e6cf98', s: [1, 0.16, 1.16], seg: s }); m.esf(0, 0.05, 0, 0.62, { c: '#eedaa8', s: [1, 1.0, 1.12], corte: Math.PI / 2, seg: s }); m.em([0, 0.16, 0], null, [1, 1, 1.12], () => m.cil(0, 0, 0, 0.635, 0.14, { c: '#7a4a24', rt: 0.615, lados: s, aberto: 1 })); m.esf(0, 0.69, 0, 0.07, { c: '#7a4a24', seg: 6 }); });
    antena(m, -W / 2 + 0.55, H + hc - 0.35, zc - 0.25); for (const s of [-1, 1]) m.janela(s * (W / 2 + 0.01), 1.6, zc, 1.2, 0.95, { ry: s * Math.PI / 2, folhas: c }); for (const k of [-1.6, 0, 1.6]) m.janela(k, 1.6, zc - D / 2 - 0.01, 0.85, 0.95, { ry: Math.PI }); m.fundos(zc - D / 2, -0.8, 0.8);
    m.vaso(-w / 2 + 0.3, d / 2 - 0.32, 1); m.vaso(w / 2 - 0.3, d / 2 - 0.32, 1); m.lampiao(1.0, 2.0, zf, { queima: 1 }); m.lampiao(-0.35, 2.0, zf); m.chao(1.5, zf + 1.2, 2.4); m.chao(-1.4, zf + 1.1, 2.4); m.remendo(0.35, 0.8, zf + 0.04); m.remendo(-W / 2 - 0.02, 1.0, zc + 0.9, -Math.PI / 2); m.buraco(1.9, H + 0.75, zc + 1.25, 0.75, 0.8, 0.5); m.mato(-W / 2 - 0.1, zc); m.mato(W / 2 + 0.12, zf); m.mato(0.75, zf + 0.12);
  },
  entrada(m, w, d, c) {
    // catracas no mesmo lugar de sempre (x = -1,75, 0 e 1,75) e bilheteria ao lado (x = 3,15)
    m.cx(0, 0.02, 0.55, 4.3, 0.07, 1.3, { t: 'piso', c: '#e4d3ac', semBase: 1 });
    for (const x of [-1.75, 0, 1.75]) { m.cx(x, 0.5, 0.55, 0.32, 0.95, 0.74, { t: 'madeira', c: x ? c : '#e0a21a', vert: 1 }); m.cx(x, 1.02, 0.55, 0.4, 0.09, 0.84, { t: 'madeira', c: ESC }); m.cx(x, 0.12, 0.55, 0.4, 0.18, 0.84, { t: 'pedra', c: PED }); if (m.det) { m.em([x, 0.66, 0.93], null, 1, () => m.disco(12, 0, 0, 0, 0.12)); m.cx(x, 1.09, 0.78, 0.18, 0.05, 0.22, { c: '#2c3a40', brilho: 1 }); m.cx(x, 1.12, 0.78, 0.12, 0.01, 0.15, { c: '#8ff0a0', luz: 1 }); } }
    for (const x of [-0.9, 0.9]) for (const k of [0, 1, 2]) m.em([x + (x < 0 ? 0.28 : -0.28), 0.85, 0.55], [k * 2.09, 0, 0], 1, () => m.cil(0, 0.19, 0, 0.032, 0.4, { r: [0, 0, 0.5 * (x < 0 ? 1 : -1)], c: '#c9d0d6', brilho: 0.9, lados: 6 }));
    m.em([3.15, 0, 0.3], null, 1, () => { const W = 1.6, D = 1.4, H = 2.35; m.corpo(0, 0, W, D, H, { c: '#f8ecd0' }); m.telhado4(0, H + 0.06, 0, 2.25, 2.05, 1.0, { c }); m.foto(1, 0, 1.55, D / 2 + 0.012, 1.0, 0.66, { luz: 0.6 }); m.ad(0, 1.55, D / 2 + 0.02, 1.0, 0.66, 'vidro', [0, 0, 1, 1], { luz: 1 });
      if (m.det) { for (const s of [-1, 1]) m.cx(s * 0.54, 1.55, D / 2 + 0.03, 0.1, 0.84, 0.1, { t: 'madeira', c: ESC, vert: 1 }); m.cx(0, 1.93, D / 2 + 0.03, 1.16, 0.09, 0.1, { t: 'madeira', c: ESC }); m.cx(0.26, 1.3, D / 2 + 0.28, 0.2, 0.02, 0.12, { c: '#fff6e0', r: [0, 0.3, 0] }); m.esf(-0.3, 1.27, D / 2 + 0.26, 0.05, { c: '#e8c36a', brilho: 1 }); }
      m.cx(0, 1.18, D / 2 + 0.18, 1.25, 0.08, 0.38, { t: 'madeira', c: MAD }); m.toldo(0, 2.3, D / 2 + 0.08, 1.7, 0.5, 0.2, c, { n: 6 }); m.letreiro('BILHETERIA', 0, H + 0.3, D / 2 + 0.38, 1.6, 0.36, { inc: -0.1 });
      m.em([0, H + 1.32, 0], [-0.45, 0, m.est > 1 ? 0.2 : 0.12], 1, () => { m.cx(0, 0, 0, 1.0, 0.5, 0.1, { c: '#f2c230' }); m.cx(0, 0, 0.02, 0.86, 0.38, 0.1, { c: '#fff0b8' }); m.disco(3, -0.2, 0, 0.08, 0.15, { luz: 0.4 }); for (const s of [-1, 1]) m.cil(s * 0.5, 0, 0, 0.11, 0.13, { r: [Math.PI / 2, 0, 0], c: c }); if (m.det) for (let i = 0; i < 4; i++) m.cx(0.18, -0.14 + i * 0.09, 0.075, 0.025, 0.045, 0.01, { c: '#c98f1a', seco: 1 }); });
      m.janela(W / 2 + 0.01, 1.5, 0, 0.7, 0.75, { ry: Math.PI / 2, folhas: c, flores: 1 }); m.porta(0, 0.06, -D / 2 - 0.01, 0.75, 1.85, c, { ry: Math.PI }); m.lampiao(-0.68, 1.75, D / 2, {}); m.chao(0, 1.2, 1.7); });
    m.lampiao(-1.75, 0.9, 0.9, {}); m.chao(0, 0.9, 2.6);
  },
  playground(m, w, d, c) {
    // tanque de areia com borda de troncos e brinquedos nos mesmos cantos de sempre
    m.cx(0, 0.02, 0, w - 0.25, 0.1, d - 0.25, { t: 'reboco', c: '#ecd59a', semBase: 1, esc: 0.6 }); const B = w / 2 - 0.16, bd = d / 2 - 0.16, V = ['#e04a3f', '#f2c230', '#3a8fd6', '#4fae4a']; const tr = (x0, z0, x1, z1) => m.em([(x0 + x1) / 2, 0.12, (z0 + z1) / 2], [0, Math.atan2(-(z1 - z0), x1 - x0), 0], 1, () => m.cil(0, 0, 0, 0.12, Math.hypot(x1 - x0, z1 - z0), { r: [0, 0, Math.PI / 2], t: 'madeira', c: MAD }));
    tr(-B, -bd, B, -bd); tr(-B, -bd, -B, bd); tr(B, -bd, B, bd); tr(-B, bd, -0.9, bd); tr(0.9, bd, B, bd);
    // torre com telhadinho, escorregador e escada
    m.em([-1.2, 0, -1.2], null, 1, () => { for (const s of [-1, 1]) for (const t of [-1, 1]) m.cx(s * 0.62, 1.4, t * 0.62, 0.14, 2.7, 0.14, { t: 'madeira', c: ESC, vert: 1 }); m.cx(0, 1.3, 0, 1.36, 0.1, 1.36, { t: 'madeira', c: MAD }); m.telhado4(0, 2.72, 0, 1.85, 1.85, 1.0, { c: V[0] });
      for (const [a, k] of [[0, V[2]], [Math.PI / 2, V[1]], [-Math.PI / 2, V[3]]]) m.em([0, 0, 0], [0, a + Math.PI, 0], 1, () => { m.cx(0, 1.68, 0.62, 1.12, 0.62, 0.06, { t: 'madeira', c: k, vert: 1 }); if (m.det) m.disco(a ? 3 : 8, 0, 1.68, 0.66, 0.2); });
      m.cil(0, 3.95, 0, 0.03, 0.6, { c: ESC }); m.q([0.03, 4.22, 0], [0.55, 4.08, 0], [0.55, 4.02, 0], [0.03, 3.88, 0], [0, 0, 1], { c: V[1], dois: 1, vento: x => x * 3 });
      const n = m.det ? 8 : 3, P = t => [0.62 + t * 2.1, 1.36 - 1.18 * Math.min(1, t * 1.16) * (1 - 0.12 * Math.sin(t * Math.PI))]; for (let i = 0; i < n; i++) { const [a, ya] = P(i / n), [b, yb] = P((i + 1) / n); m.q([-0.3, ya, a], [0.3, ya, a], [0.3, yb, b], [-0.3, yb, b], [0, 1, 0.3], { c: V[2], brilho: 0.8, dois: 1 }); for (const s of [-1, 1]) m.q([s * 0.3, ya, a], [s * 0.3, yb, b], [s * 0.34, yb + 0.2, b], [s * 0.34, ya + 0.2, a], [-s, 0.2, 0], { c: mix(V[2], '#ffffff', 0.25), brilho: 0.8, dois: 1 }); }
      if (m.det) { for (const s of [-1, 1]) m.viga([-0.68, 1.3, s * 0.24], [-1.05, 0.06, s * 0.24], 0.07, { c: ESC }); for (let i = 1; i < 5; i++) m.cx(-0.68 - i * 0.075, 1.3 - i * 0.25, 0, 0.06, 0.06, 0.5, { c: V[i % 4] }); } });
    // balanço (os dois assentos mexem de perto; na Economia ficam parados)
    m.em([1.25, 0, 1.2], null, 1, () => { for (const s of [-1, 1]) for (const t of [-1, 1]) m.viga([s * 0.95, 2.3, 0], [s * 1.05, 0.05, t * 0.62], 0.1, { t: 'madeira', c: V[3] }); m.cil(0, 2.3, 0, 0.065, 2.15, { r: [0, 0, Math.PI / 2], c: V[1] });
      [-0.42, 0.42].forEach((x, i) => { const bal = m.det ? -(1 + i * 0.7) : 0; for (const s of [-1, 1]) m.viga([x + s * 0.2, 2.28, 0], [x + s * 0.2, 0.62, 0], 0.022, { c: '#7a8288', seco: 1, vento: bal }); m.cx(x, 0.6, 0, 0.5, 0.06, 0.24, { c: V[i * 2], vento: bal }); }); });
    // gangorra, bichinho de mola e girafa de medir altura
    m.em([1.35, 0, -1.55], [0, 0.5, 0], 1, () => { m.cil(0, 0.25, 0, 0.16, 0.4, { rt: 0.1, c: V[0] }); m.em([0, 0.5, 0], [0, 0, 0.16], 1, () => { m.cx(0, 0, 0, 2.2, 0.08, 0.26, { t: 'madeira', c: V[1] }); for (const s of [-1, 1]) { m.cx(s * 0.95, 0.07, 0, 0.3, 0.06, 0.3, { c: V[2] }); m.toro(s * 0.7, 0.14, 0, 0.11, 0.025, { c: '#5b6770', arco: Math.PI, r: [0, Math.PI / 2, 0] }); } }); });
    m.em([-2.35, 0, 0.75], [0, 0.6, 0], 1, () => { for (let i = 0; i < (m.det ? 4 : 1); i++) m.toro(0, 0.12 + i * 0.07, 0, 0.11, 0.022, { r: [Math.PI / 2, 0, 0], c: '#7a8288' }); m.esf(0, 0.58, 0, 0.24, { c: '#8e9aa6', s: [0.85, 0.85, 1.3] }); m.esf(0, 0.78, 0.32, 0.19, { c: '#8e9aa6' }); for (const s of [-1, 1]) { m.esf(s * 0.22, 0.8, 0.27, 0.15, { c: '#a9b4be', s: [0.9, 1.05, 0.3] }); if (m.det) m.esf(s * 0.07, 0.84, 0.48, 0.025, { c: '#1c1410', brilho: 1 }); } m.cil(0, 0.64, 0.5, 0.045, 0.3, { rt: 0.07, c: '#8e9aa6', r: [-0.35, 0, 0] }); m.cx(0, 0.8, 0.02, 0.5, 0.05, 0.05, { c: V[0] }); });
    m.em([2.5, 0, 0.0], [0, -0.5, 0], 1, () => { m.cx(0, 1.1, 0, 0.34, 1.9, 0.1, { c: '#e8b84a' }); for (const y of [0.55, 1.05, 1.55]) m.adesivo(9, 0, y, 0.055, 0.3); m.cx(0.07, 2.14, 0, 0.56, 0.3, 0.12, { c: '#e8b84a', ch: 0.1 }); for (const s of [-1, 1]) m.cx(s * 0.08 - 0.03, 2.4, 0, 0.05, 0.22, 0.05, { c: '#7a4a1c' }); if (m.det) m.esf(0.16, 2.2, 0.07, 0.035, { c: '#1c1410', brilho: 1 }); });
    m.letreiro('BRINCAR', -2.0, 1.32, d / 2 - 0.32, 1.25, 0.34, { firme: 1 }); for (const s of [-1, 1]) m.cx(-2.0 + s * 0.5, 0.62, d / 2 - 0.36, 0.09, 1.2, 0.09, { c: ESC, t: 'madeira', vert: 1 });
    for (const [x, z] of [[B - 0.05, -bd + 0.05], [-B + 0.05, bd - 0.9]]) { m.cil(x, 1.3, z, 0.05, 2.5, { c: ESC }); m.cx(x, 2.6, z, 0.22, 0.24, 0.22, { c: '#ffdf9a', luz: 1.5 }); m.cil(x, 2.78, z, 0.2, 0.12, { rt: 0.04, c: '#33383d', lados: 8 }); m.chao(x * 0.8, z * 0.8, 2.6); } m.bandeirinhas([-0.55, -0.55], [B - 0.05, -bd + 0.05], 8, 2.55, 0.35);
    m.remendo(-1.2, 1.68, -0.5); m.mato(2.2, 2.2); m.mato(-2.5, 0.2); m.mato(0.3, -2.4);
  },
  mesas(m, w, d) {
    m.laje(w - 0.2, d - 0.2, '#ecdcb4'); const T = [[-1.3, -1.25, '#e04a3f'], [1.3, -1.25, '#3f9a55'], [0, 1.2, '#eda81f']];
    T.forEach(([x, z, c], i) => m.em([x, 0.06, z], null, 1, () => { m.cx(0, 0.74, 0, 1.7, 0.08, 0.85, { t: 'madeira', c: '#b98148' }); for (const s of [-1, 1]) { m.cx(0, 0.44, s * 0.68, 1.7, 0.07, 0.3, { t: 'madeira', c: '#b98148' }); if (m.det) for (const k of [-0.62, 0.62]) { m.viga([k, 0.7, s * 0.2], [k, 0.02, s * 0.62], 0.08, { c: ESC, t: 'madeira' }); } } if (m.det) for (const k of [-0.62, 0.62]) m.cx(k, 0.38, 0, 0.09, 0.09, 1.5, { c: ESC, t: 'madeira' });
      // guarda-sol listrado com barrado e ponta de palha
      m.cil(0, 1.2, 0, 0.04, 2.35, { c: '#efe6d2' }); m.em([0, 2.1, 0], [m.est > 1 && i === 1 ? 0.12 : 0, i, 0], 1, () => { const n = 10, R = 1.22; for (let k = 0; k < n; k++) { const a = k / n * 6.2832, b = (k + 1) / n * 6.2832, cc = k % 2 ? '#fff6e2' : c, p = (r, y, an) => [Math.cos(an) * r, y, Math.sin(an) * r], md = (a + b) / 2, V = (X, Y, Z) => Math.hypot(X, Z) / R * 0.7, o = { t: 'reboco', c: cc, vento: V, dois: m.det }; m.q(p(0, 0.62, a), p(R * 0.55, 0.36, a), p(R * 0.55, 0.36, b), p(0, 0.62, b), [Math.cos(md) * 0.4, 1, Math.sin(md) * 0.4], o); m.q(p(R * 0.55, 0.36, a), p(R, 0, a), p(R, 0, b), p(R * 0.55, 0.36, b), [Math.cos(md) * 0.6, 1, Math.sin(md) * 0.6], o); m.q(p(R, 0, a), p(R * 1.01, -0.16, a), p(R * 1.01, -0.16, b), p(R, 0, b), [Math.cos(md), 0, Math.sin(md)], o); } m.esf(0, 0.66, 0, 0.09, { c: '#e8c36a', brilho: 1 }); });
      if (m.det) { const K = [['#d6352c', 0], ['#ff9a3c', 1], ['#8fd36a', 2]][i]; m.cx(-0.45, 0.8, 0.12, 0.42, 0.03, 0.3, { c: '#8f4a2a' }); hamburguer(m, -0.52, 0.9, 0.12, 0.1); m.cil(-0.33, 0.9, 0.12, 0.045, 0.17, { rt: 0.06, c: K[0], brilho: 0.5 }); m.cx(0.45, 0.8, -0.1, 0.42, 0.03, 0.3, { c: '#3a6fb0' }); m.cx(0.4, 0.88, -0.1, 0.12, 0.13, 0.08, { c: '#d6352c' }); for (let k = 0; k < 5; k++) m.cx(0.36 + k * 0.02, 0.97, -0.1, 0.015, 0.1, 0.03, { c: '#f8d25a', seco: 1, r: [0, 0, (k - 2) * 0.12] }); m.cil(0.56, 0.9, -0.1, 0.045, 0.17, { rt: 0.06, c: '#fff6e0', brilho: 0.5 }); } }));
    // cordão de luzes entre os postes dos cantos
    const e = w / 2 - 0.28, f = d / 2 - 0.28, Pp = [[-e, -f], [e, -f], [e, f], [-e, f]]; Pp.forEach(([x, z]) => { m.cil(x, 1.4, z, 0.05, 2.7, { c: ESC, t: 'madeira' }); m.vaso(x, z, 0.95); }); for (const [a, b] of [[0, 1], [1, 2], [3, 0]]) { const A = Pp[a], Bb = Pp[b], n = m.det ? 9 : 4; let ant = null; for (let i = 0; i <= n; i++) { const t = i / n, p = [A[0] + (Bb[0] - A[0]) * t, 2.7 - Math.sin(t * Math.PI) * 0.35, A[1] + (Bb[1] - A[1]) * t]; if (ant && m.det) m.viga(ant, p, 0.014, { c: '#3b2f25', seco: 1 }); if (i && i < n) m.esf(p[0], p[1] - 0.06, p[2], 0.06, { c: '#ffe2a0', luz: m.est > 1 && i % 3 === 1 ? 0 : 1.6, seg: m.det ? 7 : 4 }); ant = p; } }
    m.chao(0, 0, 3.4); m.chao(0, 1.6, 2.2); m.remendo(-1.3, 0.5, -0.4); m.mato(2.4, 0.4); m.mato(-2.4, 1.2);
  },
  banco(m, w, d) { m.cx(0, 0.02, 0, 1.86, 0.08, 1.25, { t: 'piso', c: '#e4d3ac', semBase: 1 }); m.em([0, 0.05, 0], null, 1, () => bancoPraca(m)); if (m.det) for (const s of [-1, 1]) m.vaso(s * 0.82, -0.42, 0.55); },
  banco_caminho(m) { bancoPraca(m); },
  placa(m, w, d, c) {
    m.cx(0, 0.08, 0, 1.3, 0.18, 0.55, { t: 'pedra', c: PED, semBase: 1 }); for (const s of [-1, 1]) m.cx(s * 0.56, 0.95, 0, 0.11, 1.75, 0.11, { t: 'madeira', c: ESC, vert: 1 }); m.em([0, 1.28, 0], [-0.1, 0, m.est > 1 ? 0.06 : 0], 1, () => { m.cx(0, 0, 0, 1.12, 0.92, 0.07, { t: 'madeira', c: MAD }); m.foto(3, 0, -0.08, 0.04, 0.94, 0.68, { luz: 0.35 }); m.ad(0, 0.35, 0.04, 0.94, 0.17, 'placas3', [0.012, 0.512, 0.988, 0.738], { luz: 0.5 }); });
    m.telhado2(0, 1.84, 0, 1.6, 0.72, 0.32, { c, th: 0.06, caibros: false }); if (m.det) { for (let i = 0; i < 7; i++) { const x = -0.5 + i * 0.167; m.esf(x, 0.24, 0.1 + (i % 2) * 0.08, 0.09, { c: i % 2 ? '#57a045' : '#3f8536', seg: 6 }); m.esf(x, 0.33, 0.14 + (i % 2) * 0.08, 0.04, { c: ['#e63e6d', '#f2c230', '#fff6e0'][i % 3], seg: 5 }); } m.em([0.56, 1.32, 0.09], null, 1, () => { m.toro(0, 0.14, 0, 0.1, 0.022, { c: '#e8c36a', brilho: 1 }); m.cil(0, 0, 0, 0.02, 0.14, { c: ESC }); }); } m.cx(0, 1.8, 0.24, 0.3, 0.05, 0.08, { c: '#ffdf9a', luz: 1.5 }); m.chao(0, 0.5, 1.2); m.mato(0.7, 0.2);
  },
  estacionamento(m, w, d, c) {
    // mesmo desenho das vagas (2 fileiras de 6, corredor no meio)
    m.cx(0, 0.0, 0, w - 0.1, 0.12, d - 0.1, { t: 'reboco', c: '#5d6168', semBase: 1, esc: 0.5, seco: 1 }); const Lx = '#f6f2e4', y = 0.07; for (const sz of [-1, 1]) { for (let i = 0; i <= 6; i++) m.cx(-w / 2 + 0.05 + i * ((w - 0.1) / 6), y, sz * (d / 2 - 2.25), 0.1, 0.02, 4.2, { c: Lx, seco: 1, semBase: 1 }); m.cx(0, y, sz * (d / 2 - 0.15), w - 0.2, 0.02, 0.1, { c: Lx, seco: 1, semBase: 1 }); if (m.det) for (let i = 0; i < 6; i++) m.cx(-w / 2 + 0.05 + (i + 0.5) * ((w - 0.1) / 6), 0.12, sz * (d / 2 - 0.42), 1.15, 0.12, 0.16, { c: i % 2 ? '#f2c230' : '#e8e2d0' }); }
    for (const sx of [-1, 1]) m.cx(sx * (w / 2 - 0.12), 0.1, 0, 0.25, 0.2, d - 0.2, { t: 'pedra', c: PED }); for (const x of [-3, 3]) m.em([x, 0.075, 0], [-Math.PI / 2, 0, 0], 1, () => { m.q([-0.7, -0.09, 0], [0.35, -0.09, 0], [0.35, 0.09, 0], [-0.7, 0.09, 0], [0, 0, 1], { c: Lx }); m.q([0.35, -0.28, 0], [0.8, 0, 0], [0.8, 0, 0], [0.35, 0.28, 0], [0, 0, 1], { c: Lx }); }); m.em([0, 0.075, 0], [-Math.PI / 2, 0, 0], 1, () => m.adesivo(5, 0, 0, 0, 1.15)); m.em([-w / 2 + 0.05 + (w - 0.1) / 12, 0.075, d / 2 - 2.4], [-Math.PI / 2, 0, 0], 1, () => m.adesivo(15, 0, 0, 0, 1.2));
    // coberturas de lona sobre a fileira do fundo: sombra para os carros, azul e branca vistas de cima
    const vg = (w - 0.1) / 6; for (const k of [0, 1]) m.em([-w / 2 + 0.05 + vg * (k ? 4.5 : 1.5), 0, -d / 2 + 2.3], null, 1, () => { const X = vg * 1.42, n = m.det ? 6 : 2, sg = 6; for (const s of [-1, 1]) { m.cx(s * X, 1.35, -1.85, 0.14, 2.6, 0.14, { t: 'madeira', c: ESC, vert: 1 }); m.cx(s * X, 1.35, 1.55, 0.14, 2.6, 0.14, { t: 'madeira', c: ESC, vert: 1 }); m.viga([s * X, 2.62, -2.0], [s * X, 2.62, 1.75], 0.1, { t: 'madeira', c: ESC }); }
      for (let i = 0; i < sg; i++) for (let j = 0; j < n; j++) { const x0 = -X + i * 2 * X / sg, x1 = x0 + 2 * X / sg, a = j / n, b = (j + 1) / n, f = t => 2.68 + Math.sin(t * Math.PI) * 0.42, z = t => -2.05 + t * 3.9; m.q([x0, f(a), z(a)], [x1, f(a), z(a)], [x1, f(b), z(b)], [x0, f(b), z(b)], [0, 1, 0], { t: 'reboco', c: i % 2 ? '#fff6e2' : c, dois: 1, vento: (xx, yy) => (yy - 2.6) * 1.3 }); } if (m.est > 1 && k) m.cx(0.2, 3.16, 0, 0.7, 0.03, 0.5, { t: 'reboco', c: '#c9b48a', r: [0, 0.4, 0] }); });
    // totem P no lugar de sempre, lampiões e canteiros nos cantos
    m.em([w / 2 + 0.4, 0, d / 2 - 0.3], null, 1, () => { m.cx(0, 0.2, 0, 0.6, 0.36, 0.6, { t: 'pedra', c: PED }); m.cx(0, 1.4, 0, 0.16, 2.4, 0.16, { t: 'madeira', c: ESC, vert: 1 }); m.em([0, 2.95, 0], [0, 0, m.est > 1 ? 0.1 : 0], 1, () => { m.cx(0, 0, 0, 1.15, 1.15, 0.16, { t: 'madeira', c: ESC }); for (const r of [0, Math.PI]) m.em([0, 0, 0], [0, r, 0], 1, () => m.adesivo(5, 0, 0, 0.09, 1.0, { luz: 0.95 })); }); m.letreiro('ESTACIONAMENTO', 0, 2.1, 0, 1.5, 0.34, { dois: 1 }); });
    for (const [x, z] of [[-w / 2 + 0.12, 0], [w / 2 - 0.12, 0]]) { m.cil(x, 1.7, z, 0.055, 3.3, { c: ESC }); m.cx(x, 3.4, z, 0.26, 0.28, 0.26, { c: '#ffdf9a', luz: 1.5 }); m.cil(x, 3.62, z, 0.24, 0.16, { rt: 0.05, c: '#33383d', lados: 8 }); m.chao(x * 0.75, z, 4); } m.mato(-w / 2 + 0.4, 0.5); m.mato(1.0, d / 2 - 0.3); m.mato(-2.8, -d / 2 + 0.4);
  },
  // portão da rua (vão de 4 m entre os pilares, altura livre de 2,95 m)
  portao(m, w, d, c) {
    const X = 2; for (const s of [-1, 1]) { m.cx(s * X, 1.75, 0, 1.0, 3.5, 1.0, { t: 'pedra', c: '#d2bd98', esc: 0.8 }); m.cx(s * X, 0.3, 0, 1.2, 0.6, 1.2, { t: 'pedra', c: '#a8937a', esc: 0.8 }); m.cx(s * X, 3.56, 0, 1.28, 0.18, 1.28, { t: 'madeira', c: ESC }); m.em([s * X, 0, 0], null, 1, () => { for (const r of [0, Math.PI]) m.em([0, 0, 0], [0, r, 0], 1, () => { m.lampiao(0, 2.35, 0.5); if (m.det) m.disco(3, 0, 1.45, 0.53, 0.28); }); });
      // bichinhos sentados nos pilares, um de cada lado
      for (const r of [0]) m.em([s * X, 3.65, 0], [0, r - s * 0.25, 0], 1, () => pelucia(m, 0, 0, 0, s < 0 ? 0.95 : 1.0, s < 0 ? '#e8b84a' : '#98a2ae', s < 0 ? 'leao' : 'elefante')); for (const dz of [-0.95, 0.95]) m.vaso(s * (X + 0.95), dz, 1.35); m.chao(s * X, 0, 2.4); }
    m.cx(0, 3.12, 0, 4.2, 0.3, 0.42, { t: 'madeira', c: ESC }); m.cx(0, 4.42, 0, 3.0, 0.22, 0.4, { t: 'madeira', c: ESC }); for (const s of [-1, 1]) m.cx(s * 1.34, 3.8, 0, 0.2, 1.1, 0.34, { t: 'madeira', c: ESC, vert: 1 });
    for (const r of [0, Math.PI]) m.em([0, 0, 0], [0, r, 0], 1, () => m.letreiro('ZOOLÓGICO', 0, 3.78, 0.32, 3.1, 0.88, { firme: 1, inc: -0.2 })); m.telhado2(0, 4.5, 0, 3.0, 1.15, 0.62, { c }); for (const r of [0, Math.PI]) m.em([0, 0, 0], [0, r, 0], 1, () => m.varal(-1.5, 1.5, 2.92, 0.16, m.det ? 9 : 5));
    // grade aberta dos dois lados e bandeiras
    if (m.det) for (const s of [-1, 1]) { m.viga([s * 1.5, 3.0, 0.3], [s * 0.95, 3.3, 0.3], 0.1, { c: MAD, t: 'madeira' }); m.viga([s * 1.5, 3.0, -0.3], [s * 0.95, 3.3, -0.3], 0.1, { c: MAD, t: 'madeira' }); }
    for (const s of [-1, 1]) { const x = s * 1.36; m.cil(x, 5.0, 0, 0.03, 1.4, { c: ESC }); m.q([x, 5.65, 0], [x + s * 0.65, 5.45, 0], [x + s * 0.65, 5.4, 0], [x, 5.2, 0], [0, 0, 1], { c: s < 0 ? '#f2c230' : '#e04a3f', dois: 1, vento: xx => Math.abs(xx - x) * 2.6 }); }
  },
  // instalação de DLC sem "parecido": quiosque simples na cor dela
  generico(m, w, d, c) {
    const W = w - 0.7, D = d - 0.8, H = 2.3; m.laje(w - 0.06, d - 0.06); m.corpo(0, -0.1, W, D, H); m.telhado4(0, H + 0.06, -0.1, w - 0.12, d - 0.2, Math.min(1.6, Math.min(w, d) * 0.3), { c }); const zf = -0.1 + D / 2; m.porta(0, 0.06, zf + 0.01, 0.85, 1.9, c, { vidro: 1 }); if (W > 2.4) for (const s of [-1, 1]) m.janela(s * W * 0.33, 1.5, zf + 0.01, Math.min(0.8, W * 0.2), 0.8, { flores: 1 }); m.lampiao(0.62, 1.8, zf); m.chao(0, d / 2, 1.8);
  },
};
// ---------- peças especiais ----------
function hamburguer(m, x, y, z, r) {
  m.em([x, y, z], null, r, () => { const g = m.det && r > 0.3; m.esf(0, 0.16, 0, 1, { c: '#e39a3e', corte: Math.PI / 2, s: [1, 0.72, 1], brilho: 0.25, seg: g ? 20 : 9 }); if (g) for (let i = 0; i < 16; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.5) / 16) * 0.8, yy = 0.16 + 0.72 * Math.sqrt(1 - q * q); m.esf(Math.cos(a) * q, yy, Math.sin(a) * q, 0.05, { c: '#fff0c4', s: [1, 0.6, 1.5], seg: 5 }); }
    m.cil(0, 0.13, 0, 0.98, 0.08, { c: '#c97f2c', lados: g ? 20 : 9 }); if (g) for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; m.esf(Math.cos(a) * 0.93, 0.05, Math.sin(a) * 0.93, 0.2, { c: i % 2 ? '#6cc04a' : '#58ab3c', s: [1, 0.4, 1], seg: 6 }); } else m.cil(0, 0.05, 0, 1.08, 0.1, { c: '#62b644', lados: 9 });
    m.cil(0, -0.03, 0, 0.97, 0.12, { c: '#d6352c', lados: g ? 20 : 9 }); if (g) m.cx(0, -0.1, 0, 1.45, 0.05, 1.45, { c: '#f8c62c', r: [0, 0.6, 0] }); m.cil(0, -0.22, 0, 1.02, 0.2, { c: '#6b3a1e', lados: g ? 20 : 9 }); m.cil(0, -0.44, 0, 0.86, 0.26, { rt: 0.98, c: '#e39a3e', lados: g ? 20 : 9 }); });
}
function presente(m, x, y, z, s, c, f) {
  m.em([x, y, z], null, s, () => { m.cx(0, 0.4, 0, 0.92, 0.76, 0.92, { c, ch: 0.05 }); m.cx(0, 0.82, 0, 1.04, 0.2, 1.04, { c: mix(c, '#ffffff', 0.18), ch: 0.05 }); m.cx(0, 0.46, 0, 0.2, 0.96, 1.07, { c: f, seco: 1 }); m.cx(0, 0.46, 0, 1.07, 0.96, 0.2, { c: f, seco: 1 });
    for (const k of [-1, 1]) m.toro(k * 0.24, 1.08, 0, 0.19, 0.065, { c: f, r: [0, 0, k * 0.35], s: [1.25, 0.85, 1.4] }); m.esf(0, 1.0, 0, 0.12, { c: mix(f, '#000000', 0.12) }); if (m.det) for (const k of [-1, 1]) m.cx(k * 0.3, 0.98, 0.18, 0.42, 0.05, 0.16, { c: f, r: [0.25, k * 0.6, k * -0.25] }); });
}
function pelucia(m, x, y, z, s, c, tipo) {
  m.em([x, y, z], [0, x * 0.4, 0], s, () => { m.esf(0, 0.42, 0, 0.42, { c, seg: 9 }); for (const k of [-1, 1]) { m.esf(k * 0.28, 0.12, 0.3, 0.17, { c, s: [1, 0.8, 1.4], seg: 7 }); m.esf(k * 0.4, 0.5, 0.18, 0.13, { c, s: [0.8, 1.5, 0.8], r: [0.6, 0, k * 0.5], seg: 6 }); }
    const hy = tipo === 'girafa' ? 1.55 : 1.02; if (tipo === 'girafa') m.cil(0, 1.0, 0.03, 0.17, 0.9, { rt: 0.13, c }); if (tipo === 'leao') for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; m.esf(Math.cos(a) * 0.32, hy + Math.sin(a) * 0.32, 0.0, 0.17, { c: '#8a4f22', seg: 6 }); } m.esf(0, hy, 0.05, 0.33, { c, seg: 10 }); m.esf(0, hy - 0.1, 0.32, 0.15, { c: mix(c, '#fff6e0', 0.5), seg: 7 });
    for (const k of [-1, 1]) { m.esf(k * 0.13, hy + 0.07, 0.34, 0.045, { c: '#1c1410', brilho: 1, seg: 6 }); if (tipo === 'elefante') m.esf(k * 0.4, hy + 0.02, 0, 0.27, { c, s: [1, 1.1, 0.3], seg: 8 }); else m.esf(k * 0.24, hy + 0.27, 0, 0.1, { c, seg: 6 }); if (tipo === 'girafa') m.cil(k * 0.1, hy + 0.4, 0, 0.03, 0.22, { c: '#7a4a1c' }); } if (tipo === 'elefante') m.cil(0, hy - 0.22, 0.42, 0.06, 0.4, { rt: 0.1, c, r: [-0.4, 0, 0] }); });
}
function caixote(m, x, y, z, s) { m.cx(x, y, z, s, s, s, { t: 'madeira', c: '#c1935c', esc: 1.4, r: [0, x * 0.5, 0] }); }
function lousa(m, x, z, foto) { m.em([x, 0.06, z], [0, -0.28, 0], 1, () => m.em([0, 0, 0], [-0.17, 0, 0], 1, () => { m.cx(0, 0.62, 0, 0.72, 1.0, 0.05, { t: 'madeira', c: MAD }); m.foto(foto, 0, 0.64, 0.03, 0.6, 0.84); if (m.det) for (const s of [-1, 1]) m.viga([s * 0.3, 1.0, -0.03], [s * 0.3, 0.05, -0.36], 0.05, { c: ESC, seco: 1 }); })); }

function azulejo(m, x, z, w, h, c) { if (!m.det) return m.q([x - w / 2, 0.55, z], [x + w / 2, 0.55, z], [x + w / 2, h, z], [x - w / 2, h, z], [0, 0, 1], { t: 'piso', c: mix(c, '#ffffff', 0.35) }); m.q([x - w / 2, 0.56, z], [x + w / 2, 0.56, z], [x + w / 2, h, z], [x - w / 2, h, z], [0, 0, 1], { t: 'piso', c: mix(c, '#ffffff', 0.35), brilho: 0.7, esc: 1.2 }); m.cx(x, h, z, w, 0.07, 0.03, { c: mix(c, '#000000', 0.12) }); }
function caixaDagua(m, x, y, z) { m.cil(x, y - 0.12, z, 0.42, 0.34, { t: 'madeira', c: ESC }); m.cil(x, y + 0.32, z, 0.42, 0.6, { rt: 0.5, c: '#3f8fc8', brilho: 0.5, lados: m.det ? 16 : 8 }); m.cil(x, y + 0.67, z, 0.53, 0.1, { rt: 0.44, c: '#2f74ab', brilho: 0.5, lados: m.det ? 16 : 8 }); if (m.det) m.toro(x, y + 0.36, z, 0.475, 0.02, { r: [Math.PI / 2, 0, 0], c: '#2f74ab' }); }
function pisoMolhado(m, x, z) { m.em([x, 0.08, z], [0, 0.4, 0], 1, () => { for (const s of [-1, 1]) m.cx(0, 0.24, s * 0.09, 0.26, 0.5, 0.02, { c: '#f2c230', r: [-s * 0.28, 0, 0] }); }); }
function patinho(m) { const A = '#f7c92f'; m.esf(0, 0.4, 0, 0.55, { c: A, s: [0.95, 0.72, 1.18], brilho: 0.7, seg: m.det ? 20 : 9 }); m.esf(0, 0.62, -0.56, 0.2, { c: A, s: [0.9, 1, 1], brilho: 0.7, r: [0.5, 0, 0] }); m.esf(0, 0.98, 0.32, 0.4, { c: A, brilho: 0.7, seg: m.det ? 18 : 9 }); m.esf(0, 0.92, 0.74, 0.17, { c: '#ff8a2a', s: [1.15, 0.45, 1.1], brilho: 0.5 }); for (const s of [-1, 1]) { m.esf(s * 0.5, 0.48, -0.08, 0.28, { c: '#efb91d', s: [0.35, 0.75, 1.2], brilho: 0.7 }); m.esf(s * 0.17, 1.08, 0.64, 0.065, { c: '#1c1410', brilho: 1, seg: 8 }); if (m.det) m.esf(s * 0.15, 1.11, 0.695, 0.02, { c: '#ffffff', seg: 5 }); } }
function carrinho(m, x, z) { m.em([x, 0.08, z], [0, -0.6, 0], 1, () => { for (const a of [-1, 1]) for (const b of [-1, 1]) m.cil(a * 0.17, 0.09, b * 0.22, 0.09, 0.04, { r: [0, 0, Math.PI / 2], c: '#33383d' }); m.cx(0, 0.42, 0, 0.36, 0.26, 0.6, { c: '#e63e6d', ch: 0.08 }); m.esf(0, 0.5, -0.12, 0.25, { c: '#f27a9c', s: [0.8, 1, 0.85] }); for (const s of [-1, 1]) { m.viga([s * 0.16, 0.12, 0.2], [s * 0.16, 0.38, -0.2], 0.03, { c: '#8a949c', seco: 1 }); m.viga([s * 0.16, 0.4, 0.26], [s * 0.16, 0.85, 0.5], 0.03, { c: '#8a949c', seco: 1 }); } m.cx(0, 0.86, 0.5, 0.38, 0.04, 0.04, { c: '#33383d' }); }); }
function antena(m, x, y, z) { m.cil(x, y + 0.6, z, 0.035, 1.5, { c: '#8a949c' }); if (m.det) { for (let i = 0; i < 4; i++) m.cx(x, y + 0.7 + i * 0.17, z, 0.62 - i * 0.12, 0.025, 0.025, { c: '#8a949c', seco: 1 }); } m.esf(x, y + 1.38, z, 0.06, { c: '#ff5a4a', luz: 1.4, seg: 6 }); }
// banco de praça (frente = +z), o mesmo desenho no prédio e nos caminhos
function bancoPraca(m) {
  if (!m.det) { for (let i = 0; i < 3; i++) m.cx(0, 0.46, -0.17 + i * 0.17, 1.6, 0.06, 0.14, { t: 'madeira', c: '#b98148', seco: 1 }); for (let i = 0; i < 2; i++) m.cx(0, 0.68 + i * 0.17, -0.27 - i * 0.03, 1.6, 0.13, 0.05, { t: 'madeira', c: '#b98148', seco: 1 }); for (const s of [-1, 1]) { m.cx(s * 0.68, 0.22, 0, 0.08, 0.44, 0.48, { c: '#2f4a3d', seco: 1 }); m.cx(s * 0.68, 0.68, -0.27, 0.08, 0.5, 0.07, { c: '#2f4a3d', seco: 1 }); m.cx(s * 0.76, 0.66, -0.02, 0.09, 0.05, 0.5, { t: 'madeira', c: ESC, seco: 1 }); } return; }
  for (let i = 0; i < 4; i++) m.cx(0, 0.46, -0.19 + i * 0.135, 1.6, 0.055, 0.115, { t: 'madeira', c: '#b98148' }); for (let i = 0; i < 3; i++) m.cx(0, 0.64 + i * 0.14, -0.26 - i * 0.025, 1.6, 0.115, 0.045, { t: 'madeira', c: '#b98148' }); const f = '#2f4a3d';
  for (const s of [-1, 1]) { m.cx(s * 0.68, 0.42, 0, 0.07, 0.06, 0.5, { c: f }); for (const z of [-0.2, 0.2]) m.viga([s * 0.68, 0.42, z], [s * 0.68, 0.02, z * 1.35], 0.06, { c: f }); m.viga([s * 0.68, 0.42, -0.24], [s * 0.68, 0.98, -0.33], 0.06, { c: f }); m.cx(s * 0.74, 0.68, -0.03, 0.1, 0.05, 0.52, { t: 'madeira', c: ESC }); m.cx(s * 0.74, 0.55, 0.2, 0.05, 0.24, 0.05, { c: f }); m.toro(s * 0.74, 0.55, 0.02, 0.09, 0.018, { r: [0, Math.PI / 2, 0], c: f }); } m.em([0, 0.79, -0.24], [-0.14, 0, 0], 1, () => m.disco(3, 0, 0, 0.02, 0.13));
}

// ---------- acesso ----------
const CORES = { lanchonete: '#e0602a', loja: '#a8428f', clinica: '#2a86a6', banheiro: '#3f86c0', banheiro_familiar: '#3a9bd6', centro: '#3f8f57', entrada: '#2e7a5a', portao: '#2e7a5a', playground: '#f2c230', mesas: '#c0803a', placa: '#2e7a5a', estacionamento: '#2f74b5' };
// tamanho do desenho em metros; ELAST = o desenho sabe crescer sozinho (os outros são esticados)
const BASE = { lanchonete: [4, 4], loja: [4, 4], clinica: [6, 6], banheiro: [4, 4], banheiro_familiar: [6, 4], centro: [6, 6], entrada: [4, 2], playground: [6, 6], mesas: [6, 6], banco: [2, 2], placa: [2, 2], estacionamento: [12, 10] }, ELAST = new Set(['lanchonete', 'loja', 'banheiro', 'clinica', 'centro', 'generico']);
export const temPredio = t => t !== 'generico' && !!PREDIOS[t];
// cor da função: a do tipo do base; DLC com "parecido" usa a própria "cor", se tiver
export const corDe = (tipo, D, proprio) => (!proprio && D?.cor ? D.cor : CORES[tipo] || D?.cor || '#8a9a6a');
export function malhaPredio(tipo, w, d, cor, estagio, det) {
  const t = PREDIOS[tipo] ? tipo : 'generico', m = new Malha(det, estagio), b = BASE[t]; if (!b || (w === b[0] && d === b[1]) || (ELAST.has(t) && w >= b[0] && d >= b[1])) PREDIOS[t](m, w, d, cor);
  else { const sx = w / b[0], sz = d / b[1]; m.em([0, 0, 0], null, [sx, Math.max(0.7, Math.min(1.35, Math.min(sx, sz))), sz], () => PREDIOS[t](m, b[0], b[1], cor)); } return m;
}
// peças compartilhadas pelo mundo inteiro: textura, 3 materiais (novo, gasto, muito gasto) e geometrias por tipo
export function preparaPredios(kit, leve) {
  if (kit.predios) return kit.predios; const tex = texturaCamadas(leve ? 256 : 512), P = kit.predios = { tex, leve, mats: [0, 1, 2].map(e => materialPredio(tex, e, !leve)), geos: new Map() };
  P.dispose = () => { tex.userData.morta = true; tex.dispose(); for (const m of P.mats) m.dispose(); for (const g of P.geos.values()) g.dispose(); kit.predios = null; }; return P;
}
const SO_SOMBRA = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); // de perto a sombra é feita com a malha simples (metade dos triângulos)
export function grupoPredio(kit, tipo, D, estagio = 0, proprio = true) {
  const P = kit.predios, w = D.w * 2, d = D.h * 2, cor = corDe(tipo, D, proprio), g = new THREE.Group();
  const geo = det => { const k = [tipo, w, d, cor, estagio, det ? 'p' : 'l'].join('|'); if (!P.geos.has(k)) { const m = malhaPredio(tipo, w, d, cor, estagio, det), ge = m.geometria(); ge.userData = { pocas: m.pocas, fumaca: m.fumaca }; P.geos.set(k, ge); } return P.geos.get(k); };
  const mk = det => { const o = new THREE.Mesh(geo(det), P.mats[estagio]); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  g.userData.perto = mk(true); g.userData.longe = mk(false); g.userData.perto.visible = false; g.userData.perto.raycast = () => {}; if (P.leve) return g; g.userData.perto.castShadow = false; const so = new THREE.Mesh(g.userData.longe.geometry, SO_SOMBRA); so.castShadow = true; so.raycast = () => {}; g.userData.perto.add(so); return g;
}

// ---------- de quadro em quadro: perto/longe, vento, noite, fumaça e luz no chão ----------
const discoTex = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); };
const PUFF = 7, MAXF = 8, MAXP = 160;
export class PrediosView {
  constructor(scene, world) {
    this.extras = []; this.world = world; this.scene = scene; this.t = 0; this.tex = discoTex(); this.sig = '';
    const fm = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, color: '#ffffff' });
    this.fum = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), fm, PUFF * MAXF); this.fum.count = 0; this.fum.frustumCulled = false; this.fum.renderOrder = 4; scene.add(this.fum);
    const pm = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#000000', polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    this.poca = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), pm, MAXP); this.poca.count = 0; this.poca.frustumCulled = false; this.poca.visible = false; this.poca.renderOrder = 1; scene.add(this.poca);
  }
  update(dt, hora) {
    const W = this.world, cam = W.camera.position, eco = !!W.eco, R = W.leve ? 24 : W.max ? 44 : 32, noite = Math.min(1, Math.max(0, hora >= 12 ? (hora - 17.4) / 0.8 : (6.7 - hora) / 0.6)); this.t += dt; if (!eco) U.tempo.value = this.t % 3600; U.noite.value = noite;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(); let nf = 0, perto = 0; const chs = [];
    const todos = [...W.maps.facs.values()].map(e => e.o).concat(this.extras).filter(o => o.userData.perto);
    for (const o of todos) { const u = o.userData, dd = Math.hypot(cam.x - o.position.x, cam.y - o.position.y, cam.z - o.position.z), v = dd < (u.perto.visible ? R + 3 : R); if (v !== u.perto.visible) { u.perto.visible = v; u.longe.visible = !v; W.dirty = true; } if (v) perto++; if (dd < (eco ? 0 : R + 12)) for (const f of u.perto.geometry.userData.fumaca) if (chs.length < MAXF) chs.push(p.set(...f).applyMatrix4(o.matrixWorld).clone()); }
    this.nPerto = perto;
    for (const c of chs) for (let i = 0; i < PUFF; i++) { const f = ((this.t * 0.2 + i / PUFF) % 1), k = (0.22 + f * 0.75) * Math.min(1, f * 6) * (1 - Math.max(0, f - 0.72) / 0.28); p.set(c.x + Math.sin(this.t * 0.6 + i * 2.1) * 0.1 * f + f * 0.45, c.y + f * 1.9, c.z); m.compose(p, W.camera.quaternion, s.set(k, k, k)); this.fum.setMatrixAt(nf++, m); }
    this.fum.count = nf; this.fum.visible = nf > 0; if (nf) { this.fum.instanceMatrix.needsUpdate = true; const b = 1 - noite * 0.5; this.fum.material.color.setRGB(b, b * 0.98, b * 0.95); this.fum.material.opacity = 0.5; W.dirty = true; } else if (!eco && perto) W.dirty = true;
    // luz quente no chão (só à noite)
    this.poca.visible = noite > 0.02; if (this.poca.visible) { this.poca.material.color.setRGB(0.2 * noite, 0.115 * noite, 0.045 * noite); let n = 0; for (const o of todos) { const u = o.userData; for (const [x, z, r] of u.perto.geometry.userData.pocas) { if (n >= MAXP) break; p.set(x, 0.088, z).applyMatrix4(o.matrixWorld); m.compose(p, q.identity(), s.set(r * 2, 1, r * 2)); this.poca.setMatrixAt(n++, m); } } this.poca.count = n; this.poca.instanceMatrix.needsUpdate = true; }
  }
  vento() { return U.tempo.value; }
  noite() { return U.noite.value; }
  dispose() { for (const o of [this.fum, this.poca]) { o.geometry.dispose(); o.material.dispose(); o.dispose?.(); } this.tex.dispose(); }
}
// banco dos caminhos: uma malha leve, desenhada em cópias (InstancedMesh)
export function partesBancoCaminho(kit) { const P = kit.predios; if (!P.geos.has('bancoC')) P.geos.set('bancoC', malhaPredio('banco_caminho', 2, 2, MAD, 0, false).geometria()); return [{ geo: P.geos.get('bancoC'), mat: P.mats[0] }]; }
