// 1.8.6: emojis emotivos acima da cabeça de visitantes e funcionários.
// Só de perto (câmera próxima) e sempre no AO VIVO; somem ao afastar. Desligáveis em Configurações.
// Leve: no máximo 6 ao mesmo tempo; Equilibrado 10; Máximo 16. Economia: escolhe menos vezes por segundo e sem animação.
// O que aparece: o que a simulação marcou agora (p._emo: cena de animal, elogio, bronca, susto, orgulho...) ou,
// de vez em quando, uma necessidade forte (fome, banheiro, cansaço) ou o trabalho (ocupado, suado, medo).
import { svg } from './icons.js';

const OL = '#3b2414';
const cara = (fundo, olhos, boca, extra = '') => `<svg class="ic" width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="${fundo}" stroke="${OL}" stroke-width="1.5"/>${olhos}${boca}${extra}</svg>`;
const OLHOS = `<circle cx="8.7" cy="10" r="1.3" fill="${OL}"/><circle cx="15.3" cy="10" r="1.3" fill="${OL}"/>`;
export const EMOJI = {
  feliz: svg('feliz', 26),
  bravo: svg('bravo', 26),
  triste: cara('#9ec3ff', OLHOS, `<path d="M8.4 16.6q3.6-3 7.2 0" fill="none" stroke="${OL}" stroke-width="1.6" stroke-linecap="round"/>`, `<path d="M16.6 11.6c.9 1.4 1.2 2.4.4 2.9-.7.4-1.4-.2-1.2-1.1z" fill="#3fa9f5"/>`),
  tedio: cara('#ffe08a', `<path d="M7.2 10.4h3.2M13.6 10.4h3.2" stroke="${OL}" stroke-width="1.6" stroke-linecap="round"/>`, `<path d="M8.6 15.6h6.8" stroke="${OL}" stroke-width="1.6" stroke-linecap="round"/>`),
  encantado: cara('#ffd23f', `<path d="M8.7 11.6s-2.3-1.3-2.3-2.6c0-.8.6-1.3 1.2-1.3.5 0 .9.3 1.1.6.2-.3.6-.6 1.1-.6.6 0 1.2.5 1.2 1.3 0 1.3-2.3 2.6-2.3 2.6zM15.3 11.6s-2.3-1.3-2.3-2.6c0-.8.6-1.3 1.2-1.3.5 0 .9.3 1.1.6.2-.3.6-.6 1.1-.6.6 0 1.2.5 1.2 1.3 0 1.3-2.3 2.6-2.3 2.6z" fill="#e0533a"/>`, `<path d="M8 14q4 4 8 0" fill="#7a2e22" stroke="${OL}" stroke-width="1.4" stroke-linejoin="round"/>`),
  susto: cara('#fff1cf', `<circle cx="8.7" cy="9.6" r="2" fill="#fff" stroke="${OL}" stroke-width="1.2"/><circle cx="15.3" cy="9.6" r="2" fill="#fff" stroke="${OL}" stroke-width="1.2"/><circle cx="8.7" cy="9.6" r=".9" fill="${OL}"/><circle cx="15.3" cy="9.6" r=".9" fill="${OL}"/>`, `<ellipse cx="12" cy="16" rx="2.2" ry="2.8" fill="#7a2e22" stroke="${OL}" stroke-width="1.3"/>`),
  risada: cara('#ffd23f', `<path d="M7 10.2q1.7-1.6 3.4 0M13.6 10.2q1.7-1.6 3.4 0" fill="none" stroke="${OL}" stroke-width="1.6" stroke-linecap="round"/>`, `<path d="M7 13.2h10q-.6 5-5 5t-5-5z" fill="#7a2e22" stroke="${OL}" stroke-width="1.4" stroke-linejoin="round"/><path d="M9 15.8q3 2 6 0" fill="#ff8a7a"/>`),
  medo: cara('#cfe6ff', `<circle cx="8.7" cy="10" r="1.5" fill="#fff" stroke="${OL}" stroke-width="1.1"/><circle cx="15.3" cy="10" r="1.5" fill="#fff" stroke="${OL}" stroke-width="1.1"/><path d="M6.8 7.4l3 .8M17.2 7.4l-3 .8" stroke="${OL}" stroke-width="1.3" stroke-linecap="round"/>`, `<path d="M7.8 16.2l1.4-1 1.4 1 1.4-1 1.4 1 1.4-1 1.4 1" fill="none" stroke="${OL}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>`),
  suado: cara('#ffcf6b', OLHOS, `<path d="M8.6 15.4q3.4 1.6 6.8 0" fill="none" stroke="${OL}" stroke-width="1.6" stroke-linecap="round"/>`, `<path d="M18.6 3.2c1.6 2.3 2.2 3.6 1.2 4.7-.9.9-2.4.3-2.4-1 0-1 .5-2.1 1.2-3.7z" fill="#3fa9f5" stroke="${OL}" stroke-width="1"/>`),
  orgulhoso: cara('#ffd23f', `<path d="M7 10q1.7 1.4 3.4 0M13.6 10q1.7 1.4 3.4 0" fill="none" stroke="${OL}" stroke-width="1.6" stroke-linecap="round"/>`, `<path d="M8.2 14.4q3.8 3.4 7.6 0" fill="none" stroke="${OL}" stroke-width="1.6" stroke-linecap="round"/>`, `<path d="M19.5 1.5l.9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z" fill="#fff3b0" stroke="#e08a00" stroke-width=".9"/>`),
  fome: svg('lanche', 26),
  banheiro: svg('wc', 26),
  cansado: svg('sono', 26),
  ocupado: svg('chave', 26),
  coracao: svg('coracao', 26),
};
const MAX = { baixo: 6, alto: 10, ultra: 16 };
const DUR = 3.2; // segundos de cada emoji passageiro

export class Emojis {
  constructor(ui) { this.ui = ui; this.pool = []; this.ativos = new Map(); this.t = 0; this.esc = 0; this.layer = document.createElement('div'); this.layer.className = 'emo-layer'; ui.root.append(this.layer); }
  // a simulação marca p._emo = { k, t } (t em segundos reais); aqui o tempo passa
  passa(lista, dt) { for (const p of lista) if (p._emo) { p._emo.t -= dt; if (p._emo.t <= 0) p._emo = null; } }
  escolhe() {
    const g = this.ui.g, s = g.state, W = g.world, cam = W.camera.position, live = g.live, lim = live ? 26 : 46;
    if (!live && g.controls.cam.dist > 48) return [];
    const fase = performance.now() / 1000, cand = [];
    const perto = (x, z) => { const d = Math.hypot(cam.x - x, cam.z - z, cam.y); return d < lim ? d : -1; };
    for (const v of s.visitors) {
      if (v.rua) continue; const d = perto(v.x, v.z); if (d < 0) continue;
      let k = v._emo?.k, pri = 2;
      if (!k) { pri = 1; const ciclo = ((fase + (v.id % 7) * 0.9) % 7) < 2.4; // necessidades aparecem de vez em quando, não o tempo todo
        if (v.panic) { k = 'susto'; pri = 3; } else if (ciclo) k = v.fila && v.espera > 6 ? 'bravo' : v.fila ? 'tedio' : v.hunger > 0.78 ? 'fome' : v.bath > 0.82 ? 'banheiro' : v.energy < 0.2 ? 'cansado' : v.sat < 0.25 ? 'triste' : null; }
      if (k) cand.push({ id: 'v' + v.id, p: v, k, d: d - pri * 8, y: v.kid ? 2.15 : 2.05 });
    }
    for (const st of s.staff) {
      if (st.fora || st.veh) continue; const d = perto(st.x, st.z); if (d < 0) continue;
      let k = st._emo?.k, pri = 2;
      if (!k) { pri = 0; const t = st.task, ciclo = ((fase + (st.id % 5) * 1.3) % 6) < 2.2;
        const ameacado = s.animals.some(a => a.wAlvo === st.id && (a.st === 'ameaca' || a.st === 'investida'));
        if (ameacado) { k = 'medo'; pri = 3; } else if (ciclo) k = t?.type === 'ferido' ? 'triste' : st.energy < 0.18 ? 'cansado' : t && t.phase === 'work' && t.work0 ? (st.energy < 0.4 ? 'suado' : 'ocupado') : st.sat < 0.28 ? 'bravo' : null; }
      if (k) cand.push({ id: 's' + st.id, p: st, k, d: d - pri * 8, y: 2.55, staff: true });
    }
    cand.sort((a, b) => a.d - b.d);
    return cand.slice(0, MAX[s.settings.quality] || 10);
  }
  update(dt) {
    const g = this.ui.g, s = g.state;
    this.passa(s.visitors, dt); this.passa(s.staff, dt);
    const on = s.settings.emojis !== false && g.controls && !this.ui.modal;
    if (!on) { if (this.ativos.size) { for (const e of this.ativos.values()) this.solta(e); this.ativos.clear(); } return; }
    const eco = s.settings.economia !== false;
    const agora = performance.now() / 1000; // tempo real (o dt do quadro é limitado a 0,1 s: em aparelho lento a escolha atrasaria)
    if (agora >= this.esc) { this.esc = agora + (eco ? 0.4 : 0.22); // quem aparece: escolhido poucas vezes por segundo
      const lista = this.escolhe(), vivos = new Set(lista.map(c => c.id));
      for (const [id, e] of this.ativos) if (!vivos.has(id)) { this.solta(e); this.ativos.delete(id); }
      for (const c of lista) { let e = this.ativos.get(c.id); if (!e) { e = this.pega(); this.ativos.set(c.id, e); e.k = null; } e.c = c; if (e.k !== c.k) { e.k = c.k; e.el.innerHTML = EMOJI[c.k] || EMOJI.feliz; e.el.className = 'emo' + (eco ? '' : ' pop') + (c.staff ? ' eq' : ''); } } }
    // posição: todo quadro (as pessoas andam); com a barra de trabalho do funcionário, o emoji sobe um pouco
    const W = g.world;
    for (const e of this.ativos.values()) { const p = e.c.p, y = e.c.y + (e.c.staff && this.ui.workEls?.has(p.id) && !g.live ? 0.55 : 0), q = W.project(p.x, y, p.z);
      if (!q.vis) { e.el.style.display = 'none'; continue; } e.el.style.display = ''; e.el.style.transform = `translate(${Math.round(q.x)}px,${Math.round(q.y)}px)`; }
  }
  pega() { const e = this.pool.pop() || { el: document.createElement('div') }; e.el.style.display = ''; this.layer.append(e.el); return e; }
  solta(e) { e.el.remove(); e.k = null; if (this.pool.length < 24) this.pool.push(e); }
}
// a simulação chama isto para mostrar uma emoção passageira
export const emote = (p, k, t = DUR) => { if (p) p._emo = { k, t }; };
