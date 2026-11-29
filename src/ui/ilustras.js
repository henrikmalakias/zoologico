// 1.8.5: ilustrações desenhadas no jogo (SVG): abertura, relatório "Enquanto você esteve fora" e estados vazios.
// Funcionam offline, não pesam (texto) e ficam iguais em qualquer aparelho.
const O = '#3b2414';
// paisagem de savana com o portão do zoológico (abertura)
export const abertura = () => `<svg viewBox="0 0 360 150" class="ilu" aria-hidden="true">
<defs><linearGradient id="ceuA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd98a"/><stop offset="1" stop-color="#fff1cf"/></linearGradient></defs>
<rect width="360" height="150" rx="16" fill="url(#ceuA)"/>
<circle cx="284" cy="46" r="26" fill="#ffd23f" stroke="#f2a531" stroke-width="3"/>
<g stroke="#f2a531" stroke-width="3" stroke-linecap="round"><path d="M284 8v8M284 76v8M246 46h8M314 46h8M257 19l6 6M305 67l6 6M257 73l6-6M305 25l6-6"/></g>
<path d="M0 104c40-22 90-28 140-16s90 6 130-8 70-10 90 0v70H0z" fill="#c9b35a"/>
<path d="M0 118c50-14 110-16 170-6s120 4 190-6v44H0z" fill="#a9b84c"/>
<g fill="#5c9a3f" stroke="${O}" stroke-width="2.4"><path d="M38 64c10-10 40-12 58-2-6 6-50 8-58 2z"/></g><path d="M66 64v44" stroke="#6b4320" stroke-width="5" stroke-linecap="round"/><path d="M66 80l-12-14M66 76l14-12" stroke="#6b4320" stroke-width="3" stroke-linecap="round"/>
<g><rect x="138" y="58" width="12" height="60" rx="2" fill="#a8723d" stroke="${O}" stroke-width="2.4"/><rect x="210" y="58" width="12" height="60" rx="2" fill="#a8723d" stroke="${O}" stroke-width="2.4"/>
<path d="M130 60c18-20 82-20 100 0z" fill="#8d5b2c" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/><rect x="128" y="42" width="104" height="25" rx="8" fill="#f7eed6" stroke="${O}" stroke-width="2.4"/>
<text x="180" y="60" text-anchor="middle" font-family="Fredoka,Nunito,sans-serif" font-weight="600" font-size="13" letter-spacing=".5" fill="#6b4320">ZOOLÓGICO</text>
<path d="M150 118v-40h60v40" fill="none" stroke="#6b4320" stroke-width="2"/><path d="M158 80v38M166 80v38M174 80v38M186 80v38M194 80v38M202 80v38" stroke="#6b4320" stroke-width="2"/></g>
<g stroke="#6b4320" stroke-width="2"><path d="M0 112h132M228 112h132"/><path d="M8 104v16M30 104v16M52 104v16M74 104v16M96 104v16M118 104v16M240 104v16M262 104v16M284 104v16M306 104v16M328 104v16M350 104v16"/></g>
<g fill="#fff8e6" opacity=".9"><path d="M36 30c4-6 14-6 18 0 6-2 12 2 10 8H32c-2-4 0-8 4-8z"/><path d="M176 22c3-5 11-5 14 0 5-2 10 2 8 7h-26c-2-3 0-7 4-7z"/></g>
</svg>`;
// relatório: céu do período (dia ou noite) com o zoo dormindo
export const relatorio = noite => `<svg viewBox="0 0 360 110" class="ilu" aria-hidden="true">
<defs><linearGradient id="ceuR${noite ? 'n' : 'd'}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${noite ? '#2c3e6b' : '#8fd0ee'}"/><stop offset="1" stop-color="${noite ? '#6a77a8' : '#d8f0f7'}"/></linearGradient></defs>
<rect width="360" height="110" rx="16" fill="url(#ceuR${noite ? 'n' : 'd'})"/>
${noite ? `<path d="M296 18a20 20 0 1012 32 16 16 0 01-12-32z" fill="#ffe9a8" stroke="#e0b84a" stroke-width="2"/><g fill="#fff">${[[40, 20], [90, 34], [140, 14], [200, 28], [250, 16], [330, 40], [170, 44]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8"/>`).join('')}</g>`
    : `<circle cx="300" cy="34" r="18" fill="#ffd23f" stroke="#f2a531" stroke-width="3"/><g fill="#fff"><path d="M50 30c4-6 14-6 18 0 6-2 12 2 10 8H46c-2-4 0-8 4-8z"/><path d="M180 22c3-5 11-5 14 0 5-2 10 2 8 7h-26c-2-3 0-7 4-7z"/></g>`}
<path d="M0 80c60-16 120-18 180-8s120 6 180-4v42H0z" fill="${noite ? '#4f6b3a' : '#a9b84c'}"/>
<g stroke="${O}" stroke-width="2.2" stroke-linejoin="round"><path d="M40 86l14-18 14 18z" fill="${noite ? '#8a6a4a' : '#e8b878'}"/><rect x="44" y="86" width="20" height="14" fill="${noite ? '#a8885f' : '#f7eed6'}"/>
<path d="M290 90c0-10 8-16 18-16s18 6 18 16z" fill="${noite ? '#6b5a4a' : '#c98a4b'}"/></g>
<rect x="49" y="89" width="9" height="7" rx="1" fill="${noite ? '#ffd23f' : '#9fd6e0'}"/>
<g stroke="#6b4320" stroke-width="2"><path d="M100 92h150"/><path d="M106 84v14M126 84v14M146 84v14M166 84v14M186 84v14M206 84v14M226 84v14M246 84v14"/></g>
${noite ? `<text x="318" y="70" font-family="Fredoka,sans-serif" font-size="13" fill="#fff" font-weight="600">z</text><text x="328" y="60" font-family="Fredoka,sans-serif" font-size="16" fill="#fff" font-weight="600">z</text>` : ''}
</svg>`;
// estados vazios
const moldura = (w, conteudo) => `<svg viewBox="0 0 120 90" width="${w}" class="ilu-vazio" aria-hidden="true">${conteudo}</svg>`;
export const VAZIO = {
  // banco do parque com o boné do uniforme esquecido: ninguém contratado
  equipe: (w = 120) => moldura(w, `<ellipse cx="60" cy="80" rx="48" ry="6" fill="#e6d9b8"/><rect x="18" y="44" width="84" height="9" rx="3" fill="#c98a4b" stroke="${O}" stroke-width="2.2"/><rect x="18" y="57" width="84" height="8" rx="3" fill="#a8723d" stroke="${O}" stroke-width="2.2"/><path d="M26 65v14M94 65v14" stroke="${O}" stroke-width="3" stroke-linecap="round"/>
    <path d="M50 44c0-8 5-12 11-12s11 4 11 12z" fill="#5f7f3a" stroke="${O}" stroke-width="2"/><path d="M58 42c8-1 16 0 20 2-4 2-14 2-20 0z" fill="#4f6b2f" stroke="${O}" stroke-width="2"/><path d="M90 20l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="#ffc928"/>`),
  // caixa de correio vazia: sem currículos
  cv: (w = 120) => moldura(w, `<ellipse cx="60" cy="82" rx="40" ry="5" fill="#e6d9b8"/><path d="M58 52v28" stroke="#6b4320" stroke-width="5" stroke-linecap="round"/><path d="M36 30h40a10 10 0 0110 10v16H36z" fill="#ef5b5b" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/><path d="M36 30a10 10 0 00-10 10v16h20V40a10 10 0 00-10-10z" fill="#c8432b" stroke="${O}" stroke-width="2.4"/><path d="M86 34v-14h12v8H86" fill="#ffc928" stroke="${O}" stroke-width="2"/><path d="M30 46h10" stroke="#3b2414" stroke-width="2" stroke-linecap="round"/>
    <path d="M96 50c3-2 6-2 8 0" stroke="#9fb2c2" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M100 58c3-2 6-2 8 0" stroke="#9fb2c2" stroke-width="2" fill="none" stroke-linecap="round"/>`),
  // pegadas até uma moita: nenhum animal ainda
  animais: (w = 120) => moldura(w, `<ellipse cx="60" cy="80" rx="50" ry="6" fill="#e6d9b8"/><g fill="#a0673a" opacity=".8">${[[18, 70], [34, 62], [50, 70], [66, 60]].map(([x, y]) => `<g transform="translate(${x} ${y}) scale(.45)"><ellipse cx="12" cy="15.6" rx="5" ry="4.3"/><ellipse cx="5.6" cy="10.2" rx="2.1" ry="2.7"/><ellipse cx="9.4" cy="6.4" rx="2.1" ry="2.8"/><ellipse cx="14.6" cy="6.4" rx="2.1" ry="2.8"/><ellipse cx="18.4" cy="10.2" rx="2.1" ry="2.7"/></g>`).join('')}</g>
    <g stroke="${O}" stroke-width="2.2"><circle cx="92" cy="58" r="14" fill="#5c9a3f"/><circle cx="80" cy="66" r="10" fill="#7fb85a"/><circle cx="104" cy="68" r="9" fill="#7fb85a"/></g><circle cx="88" cy="56" r="2" fill="#fff"/><circle cx="96" cy="56" r="2" fill="#fff"/><circle cx="88.5" cy="56.5" r="1" fill="${O}"/><circle cx="96.5" cy="56.5" r="1" fill="${O}"/>`),
  // cerca com placa "em breve": nenhum recinto
  recintos: (w = 120) => moldura(w, `<ellipse cx="60" cy="80" rx="50" ry="6" fill="#e6d9b8"/><g stroke="${O}" stroke-width="2"><path d="M14 46h92M14 60h92" stroke="#a8723d" stroke-width="5"/>${[18, 38, 58, 78, 98].map(x => `<rect x="${x - 3}" y="38" width="6" height="40" rx="1.5" fill="#c98a4b"/>`).join('')}</g>
    <rect x="34" y="16" width="52" height="20" rx="5" fill="#f7eed6" stroke="${O}" stroke-width="2.2"/><text x="60" y="30" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="600" font-size="10" fill="#6b4320">EM BREVE</text><path d="M60 36v4" stroke="${O}" stroke-width="2.2"/>`),
  // lua dormindo: nada aconteceu
  tranquilo: (w = 120) => moldura(w, `<circle cx="60" cy="44" r="30" fill="#fff1cf"/><path d="M68 18a24 24 0 1014 40 20 20 0 01-14-40z" fill="#ffe9a8" stroke="#e0b84a" stroke-width="2.4"/><path d="M52 44q3 3 6 0M64 50q-4 4-8 1" fill="none" stroke="${O}" stroke-width="2" stroke-linecap="round"/>
    <text x="88" y="30" font-family="Fredoka,sans-serif" font-size="12" font-weight="600" fill="#7b5cd6">z</text><text x="96" y="20" font-family="Fredoka,sans-serif" font-size="15" font-weight="600" fill="#7b5cd6">z</text><ellipse cx="60" cy="84" rx="34" ry="4" fill="#e6d9b8"/>`),
  // caderninho em branco: sem histórico
  caderno: (w = 120) => moldura(w, `<ellipse cx="60" cy="82" rx="40" ry="5" fill="#e6d9b8"/><rect x="32" y="14" width="56" height="64" rx="6" fill="#fff8e6" stroke="${O}" stroke-width="2.4"/><path d="M32 26h56" stroke="#ef5b5b" stroke-width="2"/>${[36, 46, 56, 66].map(y => `<path d="M40 ${y}h40" stroke="#e6d9b8" stroke-width="2" stroke-linecap="round"/>`).join('')}<path d="M90 56l10-24 6 3-10 24-7 3z" fill="#ffc928" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>`),
};
