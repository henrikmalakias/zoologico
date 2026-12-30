// 1.8.4: animação do gráfico Ultra (o Alto continua com animateSDFAnimal/animateSDFHuman, sem mudança).
// Passo de verdade: cada pata fica parada no chão enquanto o corpo passa por cima (a fase anda pela velocidade real,
// então o casco não escorrega), joelho/jarrete/boleto dobram na volta da perna, o casco fica de pé no apoio e
// o corpo desce, balança e inclina com o peso. Andadura por espécie: passo, trote e galope (ou o que a espécie tem).
// Extras: beber de cabeça baixa, banho de lama (rola e fica manchado) e o elefante esguichando água.
// info = { sd (JSON do modelo), moving, v (m/s medidos), base (velocidade normal da espécie × ritmo), eco, lama }
import { poseDe } from './models.js';

const TAU = Math.PI * 2;
const clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x;
const sstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const fr = x => x - Math.floor(x);
const LEGS = ['FE', 'FD', 'TE', 'TD'];

// sequências de apoio (fase de cada pata no ciclo): FE/FD = frente esquerda/direita, TE/TD = trás
export const SEQ = {
  passo: { FE: 0.25, FD: 0.75, TE: 0, TD: 0.5 }, // andar lateral em 4 tempos
  marcha: { FE: 0.08, FD: 0.58, TE: 0, TD: 0.5 }, // girafa: as duas do mesmo lado quase juntas
  trote: { FE: 0, FD: 0.5, TE: 0.5, TD: 0 }, // diagonais juntas
  transverso: { FE: 0.44, FD: 0.56, TE: 0, TD: 0.12 }, // galope de cavalo/zebra
  rotativo: { FE: 0.56, FD: 0.45, TE: 0, TD: 0.1 }, // galope de felino (coluna dobra)
  salto: { FE: 0.5, FD: 0.55, TE: 0, TD: 0.04 }, // primatas e girafa: as de trás juntas, depois as da frente
};
// andaduras: seq, duty (fração do ciclo com a pata no chão), amp (giro do ombro/quadril, rad), dobra (joelho na volta),
// bob (sobe e desce, fração da perna), roll (balanço de lado), nod [vezes por ciclo, amplitude] (cabeça), flex (coluna)
export const G = {
  passo: { seq: 'passo', duty: 0.64, amp: 0.3, dobra: 0.9, bob: 0.012, roll: 0.014, nod: [2, 0.05], flex: 0 },
  passoPesado: { seq: 'passo', duty: 0.7, amp: 0.24, dobra: 0.55, bob: 0.018, roll: 0.03, nod: [2, 0.035], flex: 0 },
  marcha: { seq: 'marcha', duty: 0.64, amp: 0.26, dobra: 0.8, bob: 0.008, roll: 0.03, nod: [1, 0.09], flex: 0 },
  trote: { seq: 'trote', duty: 0.44, amp: 0.36, dobra: 1.15, bob: 0.03, roll: 0.008, nod: [2, 0.02], flex: 0 },
  trotePesado: { seq: 'trote', duty: 0.5, amp: 0.3, dobra: 0.75, bob: 0.03, roll: 0.02, nod: [2, 0.03], flex: 0 },
  ambl: { seq: 'passo', duty: 0.56, amp: 0.32, dobra: 0.65, bob: 0.02, roll: 0.035, nod: [2, 0.04], flex: 0 }, // elefante "corre" sem tirar as 4 do chão
  galope: { seq: 'transverso', duty: 0.33, amp: 0.5, dobra: 1.45, bob: 0.06, roll: 0.006, nod: [1, 0.12], flex: 0.05, pitch: 0.07 },
  galopeGirafa: { seq: 'salto', duty: 0.38, amp: 0.42, dobra: 1.2, bob: 0.04, roll: 0.01, nod: [1, 0.28], flex: 0.03, pitch: 0.06 },
  galopeFelino: { seq: 'rotativo', duty: 0.33, amp: 0.57, dobra: 1.5, bob: 0.07, roll: 0.004, nod: [1, 0.04], flex: 0.16, pitch: 0.08 },
  galopeTigre: { seq: 'rotativo', duty: 0.35, amp: 0.52, dobra: 1.4, bob: 0.055, roll: 0.004, nod: [1, 0.04], flex: 0.11, pitch: 0.06 }, // 1.8.7g: mais pesado que o do leão
  galopePesado: { seq: 'transverso', duty: 0.38, amp: 0.38, dobra: 0.7, bob: 0.05, roll: 0.015, nod: [1, 0.06], flex: 0.03, pitch: 0.05 },
  salto: { seq: 'salto', duty: 0.32, amp: 0.55, dobra: 1.3, bob: 0.06, roll: 0.005, nod: [1, 0.05], flex: 0.12, pitch: 0.07 },
  nos: { seq: 'passo', duty: 0.66, amp: 0.34, dobra: 0.9, bob: 0.02, roll: 0.03, nod: [2, 0.03], flex: 0 }, // gorila nos nós dos dedos
  nosRapido: { seq: 'transverso', duty: 0.46, amp: 0.4, dobra: 1.0, bob: 0.03, roll: 0.02, nod: [1, 0.04], flex: 0.04, pitch: 0.03 }, // gorila em investida
  tartaruga: { seq: 'trote', duty: 0.82, amp: 0.36, dobra: 0.5, bob: 0.01, roll: 0.03, nod: [2, 0.04], flex: 0 },
};
// por espécie: andaduras [passo, trote, galope], peso (corpo afunda no apoio), casco (boleto mantém o casco de pé), cabeça baixa ao andar
export const SP = {
  zebra: { g: ['passo', 'trote', 'galope'], peso: 0.08, casco: 1 },
  girafa: { g: ['marcha', 'marcha', 'galopeGirafa'], peso: 0.06, casco: 1 },
  leao: { g: ['passo', 'trote', 'galopeFelino'], peso: 0.1, casco: 0.6, baixa: 0.12 },
  elefante: { g: ['passoPesado', 'ambl', 'ambl'], peso: 0.05, casco: 0.4, jarrete: 0.2, boleto: 0.3 },
  hipopotamo: { g: ['passoPesado', 'trotePesado', 'galopePesado'], peso: 0.12, casco: 0.4, jarrete: 0.45, boleto: 0.35 },
  rinoceronte: { g: ['passoPesado', 'trotePesado', 'galopePesado'], peso: 0.1, casco: 0.5, jarrete: 0.5, boleto: 0.35 },
  gorila: { g: ['nos', 'nosRapido', 'nosRapido'], peso: 0.1, casco: 0.3, jarrete: 0.5, boleto: 0.6 },
  macaco: { g: ['passo', 'salto', 'salto'], peso: 0.06, casco: 0.3 },
  tartaruga: { g: ['tartaruga', 'tartaruga', 'tartaruga'], peso: 0.04, casco: 0.2, jarrete: 0.3 },
  // 1.8.7g
  tigre: { g: ['passo', 'trote', 'galopeTigre'], peso: 0.1, casco: 0.6, baixa: 0.14 },
  panda: { g: ['passoPesado', 'trotePesado', 'galopePesado'], peso: 0.1, casco: 0.3, jarrete: 0.5, boleto: 0.45 },
  panda_vermelho: { g: ['passo', 'salto', 'salto'], peso: 0.06, casco: 0.3 },
  capivara: { g: ['passo', 'trote', 'galopePesado'], peso: 0.08, casco: 0.4, jarrete: 0.6, boleto: 0.6 },
  suricato: { g: ['passo', 'salto', 'salto'], peso: 0.06, casco: 0.3 },
};
export const PADRAO = { g: ['passo', 'trote', 'galope'], peso: 0.08, casco: 0.7 }; // espécie de DLC
export const andadurasDe = sp => (SP[sp] || PADRAO).g;
// velocidade relativa (1 = velocidade normal da espécie) -> 0 passo, 1 trote, 2 galope
export const escolheAndadura = (rel, atual = 0) => {
  const up = [0.9, 1.3], dn = [0.8, 1.2]; // histerese: não fica trocando na fronteira
  if (atual === 2) return rel < dn[1] ? (rel < dn[0] ? 0 : 1) : 2;
  if (atual === 1) return rel > up[1] ? 2 : rel < dn[0] ? 0 : 1;
  return rel > up[1] ? 2 : rel > up[0] ? 1 : 0;
};

// ângulos de uma pata num instante: P = avanço da perna (rad, + = para a frente), f = dobra na volta (0..1), apoio (0..1)
function pata(ph, g) {
  const D = g.duty;
  if (ph < D) { const s = ph / D; return { P: g.amp * (1 - 2 * s), f: 0, apoio: Math.sin(Math.PI * s) }; }
  const u = (ph - D) / (1 - D), e = u * u * (3 - 2 * u);
  return { P: g.amp * (-1 + 2 * e), f: Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.08)), 0.85), apoio: 0, u };
}
function prepara(o, sp) {
  const u = o.userData.sdf; if (u.U) return u.U;
  const B = u.bones, y = n => B[n] ? B[n].getWorldPosition ? B[n].userData.rest : null : null;
  // alturas das juntas (posição de repouso somada pela cadeia de ossos)
  const alt = n => { let h = 0, b = B[n]; while (b && b.userData?.rest) { h += b.userData.rest.y; b = b.parent; } return h; };
  const Lf = Math.max(0.1, alt('pernaFE1')), Lh = Math.max(0.1, alt('pernaTE1'));
  const zf = B.peito ? B.peito.userData.rest.z + (B.coluna?.userData.rest.z || 0) : 0.5;
  u.U = { Lf, Lh, L: (Lf + Lh) / 2, corpo: Math.max(0.3, Math.abs(B.pernaFE1?.userData.rest.z ?? 0.4) + Math.abs(B.pernaTE1?.userData.rest.z ?? 0.4) + Math.abs(zf) * 0.5), S: SP[sp] || PADRAO, y };
  return u.U;
}

// rotações de uma andadura inteira (para misturar na troca de andadura)
function poseAndadura(U, g, fase, W, out) {
  const seq = SEQ[g.seq]; let quedaF = 0, quedaH = 0, nf = 0, nh = 0;
  for (const k of LEGS) {
    const front = k[0] === 'F', L = front ? U.Lf : U.Lh, p = pata(fr(fase + seq[k]), g);
    const P = p.P * W, f = p.f * W, ap = p.apoio * W;
    const r1 = -P, carga = ap * U.S.peso;
    // volta da perna: joelho/carpo dobra para trás; atrás o jarrete puxa a canela para a frente
    let r2, r3;
    if (front) { const bo = U.S.boleto ?? 1; r2 = f * g.dobra * (0.8 + 0.3 * bo) + carga * 0.3; r3 = f * g.dobra * 0.75 * bo - carga * 0.9; }
    else { const j = U.S.jarrete ?? 0.95; r2 = f * g.dobra * (0.55 + (0.95 - j) * 0.4) + carga * 0.5; r3 = -f * g.dobra * j - carga * 0.6 * j; }
    // casco/pata de pé no chão durante o apoio
    if (ap > 0) r3 += -(r1 + r2) * U.S.casco * Math.min(1, ap * 3);
    out[k] = [r1, r2, r3];
    if (p.apoio > 0) { const q = L * (1 - Math.cos(P)); if (front) { quedaF += q; nf++; } else { quedaH += q; nh++; } }
  }
  out.queda = ((nf ? quedaF / nf : 0) + (nh ? quedaH / nh : 0)) / 2;
  out.pitch = Math.atan2((nf ? quedaF / nf : 0) - (nh ? quedaH / nh : 0), U.corpo);
  return out;
}
const mix = (a, b, t) => a + (b - a) * t;

export function animateUltraAnimal(o, a, dt, info) {
  const sd = info.sd || {}; if (sd.tipo === 'ave') return animateUltraBird(o, a, dt, info);
  const u = o.userData.sdf, B = u.bones, an = sd.anim || { passo: 0.4, freq: 3, pescoco: 0.5 }, U = prepara(o, a.sp), S = U.S;
  const eco = info.eco, k = Math.min(1, dt * 2.5);
  // estados contínuos
  let pose = poseDe(a);
  if (a.st === 'drink') pose = 'beber';
  const lama = info.lama || 0; // 0 = nada; 1 = rolando na lama; 2 = esguichando (elefante)
  if (lama === 1) pose = 'rolar';
  const lying = pose === 'deitado' || pose === 'rolar';
  u.lie = (u.lie ?? 0) + ((lying ? 1 : 0) - (u.lie ?? 0)) * k;
  u.eat = (u.eat ?? 0) + (((pose === 'comer' || pose === 'pastar') ? 1 : 0) - (u.eat ?? 0)) * k;
  u.drink = (u.drink ?? 0) + ((pose === 'beber' ? 1 : 0) - (u.drink ?? 0)) * Math.min(1, dt * 1.6);
  u.roll = (u.roll ?? 0) + ((pose === 'rolar' ? 1 : 0) - (u.roll ?? 0)) * k;
  u.spray = (u.spray ?? 0) + ((lama === 2 || (a.st === 'bath' && a.sp === 'elefante' && lama !== 1) ? 1 : 0) - (u.spray ?? 0)) * Math.min(1, dt * 2);
  u.alert = (u.alert ?? 0) + ((pose === 'encarar' ? 1 : pose === 'carga' ? -1.2 : pose === 'quieto' ? -0.3 : 0) - (u.alert ?? 0)) * Math.min(1, dt * 5);
  // velocidade e andadura
  const v = info.moving ? info.v : 0, rel = v / Math.max(0.05, info.base);
  u.v = v; u.gi = escolheAndadura(rel, u.gi ?? 0);
  const gname = (a._nada ? S.g[0] : S.g[u.gi]), g = G[gname] || G.passo;
  if (u.gn !== gname) { u.gPrev = u.gn ? (G[u.gn] || g) : g; u.gn = gname; u.gT = 0; }
  u.gT = Math.min(1, (u.gT ?? 1) + dt * 3.5);
  u.walk = (u.walk ?? 0) + ((info.moving ? 1 : 0) - (u.walk ?? 0)) * Math.min(1, dt * 5);
  // fase: o ciclo anda o que o corpo andou (passada = 2·amp·perna/duty), nadando pedala devagar
  const passada = Math.max(0.15, 2 * g.amp * U.L / g.duty * 0.92);
  if (info.moving) u.fase = (u.fase ?? Math.random()) + (a._nada ? dt * 0.5 : Math.min(dt * 4, v * dt / passada));
  else u.fase = (u.fase ?? 0) + dt * 0.05;
  const fase = u.fase, L = u.lie, W = u.walk * (1 - L) * (1 - u.drink * 0.9) * (a._nada ? 0.6 : 1);
  // poses das andaduras (misturadas na troca)
  const pa = poseAndadura(U, g, fase, W, u._pa || (u._pa = {}));
  if (u.gT < 1) { const pb = poseAndadura(U, u.gPrev, fase, W, u._pb || (u._pb = {})), t = sstep(0, 1, u.gT);
    for (const kk of LEGS) for (let i = 0; i < 3; i++) pa[kk][i] = mix(pb[kk][i], pa[kk][i], t); pa.queda = mix(pb.queda, pa.queda, t); pa.pitch = mix(pb.pitch, pa.pitch, t); }
  const gb = u.gT < 1 ? u.gPrev : g, gm = (key, i) => { const x = gb[key], y = g[key]; return Array.isArray(y) ? mix(x[i], y[i], sstep(0, 1, u.gT)) : mix(x ?? 0, y ?? 0, sstep(0, 1, u.gT)); };
  // ---- deitado / pulando (como no Alto) ----
  const legF = U.Lf;
  if (a.st === 'pulando' || a.st === 'salto') { for (const kk of LEGS) { const f = kk[0] === 'F'; B['perna' + kk + '1'].rotation.x = f ? -0.9 : 0.9; B['perna' + kk + '2'].rotation.x = f ? 1.2 : 0.8; B['perna' + kk + '3'].rotation.x = f ? 0.4 : -1.0; } B.pescoco.rotation.x = -0.2; B.raiz.position.y = 0; return; }
  // ---- corpo ----
  const bob = gm('bob') * U.L, ciclo = TAU * fase;
  let bobY = 0;
  if (g.seq === 'trote' || gb.seq === 'trote') bobY = bob * Math.max(0, -Math.cos(2 * ciclo)) * 0.9; // suspensão do trote
  else if (gm('pitch') > 0) bobY = bob * sstep(0.6, 1, Math.cos(ciclo - 0.6)); // galope: voa um instante
  else bobY = bob * 0.5 * (1 - Math.cos(2 * ciclo)) - bob * 0.5;
  const drinkDrop = u.drink * (a.sp === 'girafa' ? U.Lf * (1 - Math.cos(0.46)) + 0.1 : a.sp === 'leao' ? 0.18 * legF : 0);
  B.raiz.position.y = -L * legF * 0.72 + (-pa.queda * 0.85 + bobY * W) * (1 - L) - drinkDrop;
  B.raiz.position.z = a.st === 'empurrar' ? Math.sin(fase * 40) * 0.15 : 0;
  const rollW = gm('roll') * W * Math.sin(ciclo + 0.6);
  B.raiz.rotation.z = a.st === 'sedado' ? L * 0.3 : u.roll * L * Math.sin((u.rt = (u.rt ?? 0) + dt * 1.9)) * 0.75 + rollW;
  const pitchG = gm('pitch') * W * Math.sin(ciclo + 0.3);
  B.raiz.rotation.x = (pa.pitch * 0.6 + pitchG) * (1 - L) + (a.sp === 'leao' ? u.drink * 0.12 : 0);
  // coluna: dobra no galope (felino), balança de lado no passo
  if (B.coluna) { B.coluna.rotation.x = gm('flex') * W * Math.sin(ciclo + 1.2); B.coluna.rotation.y = 0.04 * W * Math.sin(ciclo) * (g.flex ? 0.3 : 1); }
  // ---- pernas ----
  const spread = a.sp === 'girafa' ? u.drink * 0.46 : 0;
  for (const kk of LEGS) {
    const front = kk[0] === 'F', r = pa[kk], b1 = B['perna' + kk + '1'], b2 = B['perna' + kk + '2'], b3 = B['perna' + kk + '3'];
    if (front) { b1.rotation.x = r[0] - L * 1.25 + (a.sp === 'leao' ? u.drink * 0.55 : 0); b2.rotation.x = r[1] + L * 0.15 + (a.sp === 'leao' ? u.drink * 0.6 : 0); b3.rotation.x = r[2] + (a.sp === 'leao' ? -u.drink * 1.0 : 0); }
    else { b1.rotation.x = r[0] - L * 0.9 + (a.sp === 'girafa' ? u.drink * 0.12 : 0); b2.rotation.x = r[1] + L * 2.0 + u.drink * 0.15; b3.rotation.x = r[2] - L * 1.0 - u.drink * 0.1; }
    b1.rotation.z = front && spread ? (kk === 'FE' ? -spread : spread) : 0;
  }
  // ---- pescoço, cabeça, cauda, orelhas ----
  const [nodN, nodA] = [gm('nod', 0), gm('nod', 1)];
  const nod = Math.sin(ciclo * Math.round(nodN || 2) + 0.4) * nodA * W;
  const baixa = (S.baixa || 0) * W;
  // beber: cabeça até a água e golinhos (o leão lambe rápido)
  const gole = a.sp === 'leao' ? Math.sin((u.t = (u.t ?? 0) + dt) * 11) * 0.03 : Math.sin((u.t = (u.t ?? 0) + dt) * 2.2) * 0.04;
  const beber = u.drink * (a.sp === 'girafa' ? 1.45 : a.sp === 'elefante' ? 0.15 : a.sp === 'tartaruga' ? 0.55 : (an.pescoco ?? 0.6) * 1.15);
  B.pescoco.rotation.x = u.eat * an.pescoco + Math.sin(fase * 0.35 * TAU / 3) * 0.04 * (1 - W) + L * 0.25 + nod + baixa + beber + u.drink * gole - u.alert * 0.22 - u.spray * 0.12;
  if (B.pescoco2) B.pescoco2.rotation.x = u.eat * an.pescoco * 0.35 + u.drink * (a.sp === 'girafa' ? 0.12 : 0.25) - nod * 0.4;
  B.cabeca.rotation.y = Math.sin((u.t ?? 0) * 0.27) * 0.35 * (1 - u.walk) * (1 - u.eat) * (1 - L) * (1 - u.drink) * (1 - Math.min(1, Math.abs(u.alert)));
  B.cabeca.rotation.x = -nod * 0.5 + u.drink * (a.sp === 'girafa' ? 0.05 : 0.2);
  if (B.cauda1) { const tf = info.moving ? ciclo : (u.t ?? 0) * 1.3, gal = sstep(0.3, 0.6, (gm('pitch') || 0) * 10) * W;
    B.cauda1.rotation.z = Math.sin(tf) * (0.25 - gal * 0.15); B.cauda2.rotation.z = Math.sin(tf - 0.7) * (0.35 - gal * 0.2); B.cauda3.rotation.z = Math.sin(tf - 1.4) * 0.4;
    B.cauda1.rotation.x = W * 0.15 + gal * 0.55 + (eco ? 0 : Math.sin(tf * 2) * 0.05 * W); B.cauda2.rotation.x = gal * 0.25; }
  B.peito.scale.setScalar(1 + Math.sin((u.t ?? 0) * 1.6) * 0.008 * (1 - W));
  if (B.orelhaE) { const fl = eco ? 0 : W * 0.15; B.orelhaE.rotation.y = Math.sin((u.t ?? 0) * 1.1) * 0.22 + Math.sin(ciclo) * fl; B.orelhaD.rotation.y = -Math.sin((u.t ?? 0) * 1.1 + 0.4) * 0.22 - Math.sin(ciclo) * fl; }
  // tromba: balança com o passo; bebe (mergulha e leva à boca); esguicha água nas costas
  if (B.tromba1) {
    const tc = fr((u.t ?? 0) / 4.2), mergulha = 1 - sstep(0.4, 0.55, tc) + sstep(0.88, 1, tc), boca = 1 - mergulha;
    const sw = info.moving ? Math.sin(ciclo + 1) : Math.sin((u.t ?? 0) * 0.8);
    const sp = u.spray, jato = 0.5 + 0.5 * Math.sin((u.t ?? 0) * 1.7);
    const D = u.drink;
    const alvo = [
      sw * 0.08 - u.eat * 0.35 - D * (0.25 * mergulha - 0.05 * boca) - sp * (1.35 + 0.25 * jato),
      sw * 0.12 - u.eat * 0.35 - D * (0.1 * mergulha - 0.55 * boca) - sp * (0.95 + 0.2 * jato),
      sw * 0.16 - u.eat * 0.35 + D * 0.9 * boca - sp * (0.8 + 0.2 * jato),
      sw * 0.2 + u.eat * 0.5 + D * 0.9 * boca - sp * 0.5,
    ];
    for (let i = 1; i <= 4; i++) B['tromba' + i].rotation.x = alvo[i - 1] + W * 0.05;
    u.jato = sp > 0.6 && jato > 0.55; // world.js solta os respingos pela ponta da tromba
  }
}

// flamingo: passo com o joelho para trás e o pescoço acompanhando; o resto como no Alto
function animateUltraBird(o, a, dt, info) {
  const u = o.userData.sdf, B = u.bones, an = info.sd?.anim || { passo: 0.45, pescoco: 1.4 };
  const k = Math.min(1, dt * 2.5), pose = poseDe(a);
  u.lie = (u.lie ?? 0) + ((a.st === 'sedado' ? 1 : 0) - (u.lie ?? 0)) * k;
  u.rest = (u.rest ?? 0) + ((pose === 'deitado' && a.st !== 'sedado' ? 1 : 0) - (u.rest ?? 0)) * k;
  u.one = (u.one ?? 0) + ((pose === 'umaperna' ? 1 : 0) - (u.one ?? 0)) * k;
  u.walk = (u.walk ?? 0) + ((info.moving ? 1 : 0) - (u.walk ?? 0)) * Math.min(1, dt * 6);
  u.eat = (u.eat ?? 0) + (((pose === 'comer' || pose === 'pastar' || a.st === 'drink') ? 1 : 0) - (u.eat ?? 0)) * k;
  const passada = 0.5;
  u.fase = (u.fase ?? Math.random()) + (info.moving ? Math.min(dt * 3, info.v * dt / passada) : dt * 0.05);
  const p = u.fase * TAU, L = u.lie, W = u.walk * (1 - L), Rr = u.rest * (1 - L);
  B.raiz.position.y = -L * 0.75 - W * 0.012 * (1 - Math.cos(2 * p)); B.raiz.rotation.z = L * 0.5 + W * 0.03 * Math.sin(p);
  for (const [s, off] of [['E', 0], ['D', Math.PI]]) {
    const ph = fr((p + off) / TAU), st = ph < 0.6, sw = st ? 1 - 2 * ph / 0.6 : -1 + 2 * sstep(0.6, 1, ph), lift = st ? 0 : Math.sin(Math.PI * (ph - 0.6) / 0.4);
    B['perna' + s + '1'].rotation.x = -sw * an.passo * W - L * 0.6;
    B['perna' + s + '2'].rotation.x = -lift * 1.3 * W + L * 2.2 + (s === 'D' ? -Math.max(Rr, u.one * (1 - L)) * 2.4 : 0);
    B['perna' + s + '3'].rotation.x = lift * 0.9 * W + (st ? sw * an.passo * W * 0.6 : 0);
  }
  const nod = Math.sin(2 * p) * 0.05 * W;
  B.pescoco.rotation.x = u.eat * an.pescoco - Rr * 1.1 + Math.sin(p * 0.4) * 0.04 * (1 - W) + nod;
  B.pescoco2.rotation.x = u.eat * 0.9 + Rr * 1.8 - nod * 0.6;
  B.pescoco3.rotation.x = u.eat * 0.6 + Rr * 1.0;
  B.cabeca.rotation.x = u.eat * 1.2 - nod * 0.3;
  B.cabeca.rotation.y = Math.sin((u.t = (u.t ?? 0) + dt) * 0.3) * 0.4 * (1 - W) * (1 - u.eat) * (1 - Rr);
}

// ---------- funcionários no Ultra ----------
// passo com calcanhar e ponta do pé, joelho dobrando no apoio, quadril girando, tronco e ombros no contra-giro,
// braços com cotovelo; corrida quando a pessoa vai rápido (alerta); parado respira e troca o peso de perna
export function animateUltraHuman(o, dt, info, action, t) {
  const u = o.userData.sdf, B = u.bones, moving = info.moving, eco = info.eco;
  u.walk = (u.walk ?? 0) + ((moving ? 1 : 0) - (u.walk ?? 0)) * Math.min(1, dt * 8);
  const rel = moving ? info.v / Math.max(0.3, info.base) : 0;
  u.run = (u.run ?? 0) + ((moving && rel > 1.25 ? 1 : 0) - (u.run ?? 0)) * Math.min(1, dt * 4);
  const R = u.run, W = u.walk, passada = mix(1.3, 2.1, R);
  u.fase = (u.fase ?? Math.random()) + (moving ? Math.min(dt * 3.5, info.v * dt / passada) : 0);
  const p = u.fase * TAU;
  for (const b of Object.values(B)) b.rotation.set(0, 0, 0);
  // pernas: s = fase de cada perna (0 = calcanhar tocando)
  const perna = (s) => {
    const ph = fr(s), duty = mix(0.6, 0.38, R);
    if (ph < duty) { const x = ph / duty; return { coxa: mix(0.42, 0.55, R) * (1 - 2 * x), joelho: (0.18 + R * 0.35) * Math.sin(Math.PI * x), pe: x < 0.15 ? -0.25 * (1 - x / 0.15) : x > 0.75 ? 0.45 * (x - 0.75) / 0.25 : 0 }; }
    const x = (ph - duty) / (1 - duty), e = x * x * (3 - 2 * x);
    return { coxa: mix(0.42, 0.55, R) * (-1 + 2 * e) + R * 0.25 * Math.sin(Math.PI * x), joelho: mix(1.05, 1.9, R) * Math.pow(Math.sin(Math.PI * Math.min(1, x * 1.15)), 0.9), pe: 0.3 * (1 - x) - 0.15 * Math.sin(Math.PI * x) };
  };
  const E = perna(u.fase), D = perna(u.fase + 0.5);
  B.pernaE1.rotation.x = -E.coxa * W; B.pernaE2.rotation.x = E.joelho * W; B.peE.rotation.x = E.pe * W;
  B.pernaD1.rotation.x = -D.coxa * W; B.pernaD2.rotation.x = D.joelho * W; B.peD.rotation.x = D.pe * W;
  // quadril: sobe e desce 2x por ciclo, gira e inclina; tronco no contra-giro; corrida inclina para a frente
  B.quadril.position.y = B.quadril.userData.rest.y + W * (mix(0.025, 0.045, R) * Math.cos(2 * p) - mix(0.01, 0.05, R));
  B.quadril.rotation.y = W * 0.09 * Math.sin(p); B.quadril.rotation.z = W * 0.04 * Math.sin(p + Math.PI / 2);
  if (B.coluna) { B.coluna.rotation.y = -W * 0.07 * Math.sin(p); B.coluna.rotation.x = W * R * 0.18 + W * 0.02; }
  B.peito.rotation.y = -W * 0.06 * Math.sin(p); B.peito.rotation.z = -W * 0.02 * Math.sin(p + Math.PI / 2);
  if (B.pescoco) B.pescoco.rotation.y = W * 0.08 * Math.sin(p); // cabeça olhando para a frente
  B.cabeca.rotation.x = -W * R * 0.12 + W * 0.02 * Math.cos(2 * p);
  // braços: balançam ao contrário das pernas, cotovelo dobrado (muito na corrida)
  const sw = Math.sin(p) * mix(0.42, 0.75, R) * W;
  B.bracoE1.rotation.x = sw; B.bracoD1.rotation.x = -sw;
  B.bracoE2.rotation.x = -(mix(0.25, 1.35, R) + Math.max(0, -Math.sin(p)) * 0.25) * W - 0.12 * (1 - W);
  B.bracoD2.rotation.x = -(mix(0.25, 1.35, R) + Math.max(0, Math.sin(p)) * 0.25) * W - 0.12 * (1 - W);
  B.bracoE1.rotation.z = -0.07 - R * 0.1; B.bracoD1.rotation.z = 0.07 + R * 0.1;
  if (B.maoE) { B.maoE.rotation.x = -0.15; B.maoD.rotation.x = -0.15; }
  if (moving) return;
  // parado: respira, troca o peso de perna, olha em volta
  const resp = Math.sin(t * 1.7 + (u.fase || 0) * 9), peso = eco ? 0 : Math.sin(t * 0.23 + (u.fase || 0) * 5);
  B.peito.rotation.x = -0.015 * resp; B.quadril.rotation.z = 0.035 * peso; B.pernaE1.rotation.z = -0.03 * peso; B.pernaD1.rotation.z = -0.03 * peso;
  if (peso > 0) B.pernaE2.rotation.x = 0.12 * peso; else B.pernaD2.rotation.x = -0.12 * peso;
  B.quadril.position.y = B.quadril.userData.rest.y - 0.008 * Math.abs(peso);
  if (B.coluna) B.coluna.rotation.z = -0.02 * peso;
  const crouch = y => { B.quadril.position.y = B.quadril.userData.rest.y - y; B.pernaE1.rotation.x = B.pernaD1.rotation.x = -y * 3; B.pernaE2.rotation.x = B.pernaD2.rotation.x = y * 5.5; B.peE.rotation.x = B.peD.rotation.x = -y * 2.5; B.peito.rotation.x = y * 1.2; B.pernaE1.rotation.z = B.pernaD1.rotation.z = 0; B.quadril.rotation.z = 0; };
  switch (action) {
    case 'martelar': crouch(0.12); B.bracoD1.rotation.x = -1.4 + Math.sin(t * 11) * 0.45; B.bracoD2.rotation.x = -0.4 - Math.max(0, Math.sin(t * 11)) * 0.3; B.bracoE1.rotation.x = -0.9; B.bracoE2.rotation.x = -0.6; B.cabeca.rotation.x = 0.25; break;
    case 'soldar': crouch(0.1); B.bracoD1.rotation.x = -1.15 + Math.sin(t * 2) * 0.05; B.bracoD2.rotation.x = -0.5; B.bracoE1.rotation.x = -1.0; B.bracoE2.rotation.x = -0.6; B.cabeca.rotation.x = 0.3; break;
    case 'varrer': if (B.coluna) B.coluna.rotation.x = 0.18; B.peito.rotation.x = 0.17; B.peito.rotation.y = Math.sin(t * 4) * 0.35; B.quadril.rotation.y = -Math.sin(t * 4) * 0.08; B.bracoD1.rotation.x = -0.8; B.bracoE1.rotation.x = -0.6; B.bracoD2.rotation.x = -0.4; B.bracoE2.rotation.x = -0.5; break;
    case 'alimentar': crouch(0.25); B.bracoD1.rotation.x = -0.9 + Math.sin(t * 3) * 0.15; B.bracoE1.rotation.x = -0.9; B.bracoD2.rotation.x = -0.3; B.bracoE2.rotation.x = -0.3; break;
    case 'mirar': B.bracoD1.rotation.x = -1.5; B.bracoE1.rotation.x = -1.35; B.bracoE1.rotation.z = 0.4; B.bracoE2.rotation.x = -0.2; B.cabeca.rotation.x = 0.05; B.cabeca.rotation.y = 0.1; break;
    case 'carregar': crouch(0.18 + Math.sin(t * 3) * 0.05); B.bracoD1.rotation.x = B.bracoE1.rotation.x = -1.1; B.bracoD2.rotation.x = B.bracoE2.rotation.x = -0.5; break;
    case 'tratar': crouch(0.3); B.bracoD1.rotation.x = -1.0 + Math.sin(t * 2.5) * 0.2; B.bracoE1.rotation.x = -0.8; B.bracoD2.rotation.x = -0.6; B.bracoE2.rotation.x = -0.4; B.cabeca.rotation.x = 0.4; break;
    case 'descansar': B.peito.rotation.x = -0.05; B.bracoE1.rotation.z = -0.25; B.bracoD1.rotation.z = 0.25; B.bracoE2.rotation.x = B.bracoD2.rotation.x = -0.3; break;
    default: (B.pescoco || B.cabeca).rotation.y = Math.sin(t * 0.5 + (u.fase || 0) * 3) * 0.4; B.bracoE2.rotation.x = B.bracoD2.rotation.x = -0.15;
  }
}
