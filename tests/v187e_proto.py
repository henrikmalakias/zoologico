# 1.8.7e: cena do protótipo (1 recinto de savana e 1 de floresta), antes e depois. Uso: python3 tests/v187e_proto.py URL PREFIXO perfil vistas [LARGxALT]
import asyncio, sys
from playwright.async_api import async_playwright
URL, PRE, Q, VISTAS = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4].split(',')
LW, LH = map(int, (sys.argv[5] if len(sys.argv) > 5 else '760x560').split('x'))
OUT = '/home/claude/shots/'
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
SETUP = """([Q, FILA]) => { const g = window.__game, s = g.state, A = window.__api, M = 72, r = []; s.settings.tutorial.feito = true; try { g.ui.tut.hide(); } catch (e) {}
  s.settings.autoQualidade = false; s.settings.economia = false; g.applyEco(); s.money = 5e7; s.areaLevel = 2; s.obraGratis = true; if (s.impr) s.impr.prox = 1e9; g.save = async () => {}; s.rng = s.seed = 4242; if (s.nextId) s.nextId = 5000;
  for (const k of ['objects', 'furniture', 'furn', 'animals', 'habitats', 'tocas', 'visitors']) if (s[k]) s[k] = [];
  for (let x = 12; x < 62; x++) for (let y = 24; y < 52; y++) { if (s._occ.fac[y * M + x]) continue; s.terrain[y * M + x] = 'g'; }
  for (let i = 0; i < s.height.length; i++) s.height[i] = 0; s._hver = (s._hver || 0) + 1;
  for (let x = 20; x < 53; x++) for (const y of [43, 44]) A.paintTerrain(s, x, y, 'k');
  for (let y = 33; y < 43; y++) for (const x of [36, 37]) A.paintTerrain(s, x, y, 'q');
  const mk = (x0, y0, x1, y1, b, f) => { const R = A.placeHabitat(s, x0, y0, x1, y1, b, f); r.push([b, R.ok, R.msg]); return s.habitats[s.habitats.length - 1]; };
  const P = (l) => { for (const [t, x, y, rot, sc] of l) { const R = A.placePlant(s, x, y, t); if (!R.ok) { r.push([t, x, y, R.msg]); continue; } const o = s.objects[s.objects.length - 1]; o.rot = rot; o.sc = sc; } };
  const S = mk(24, 34, 35, 42, 'savana', 'muro'); S.name = 'Savana';
  for (const [x, y] of [[31,35],[32,35],[33,35],[34,35],[31,36],[32,36],[33,36],[34,36],[32,37],[33,37]]) A.paintTerrain(s, x, y, 'w');
  r.push(['toca', (S.feed = [33, 41], S.water = [26, 41], A.placeToca(s, 25, 35, 'pedra').msg)]);
  P([['acacia', 29, 36, 0.4, 1.0], ['acacia', 34, 39, 2.1, 1.1], ['baoba', 27, 39, 1.0, 1.0], ['capim_alto', 28, 41, 0, 1], ['capim_alto', 30, 38, 1, 1.1], ['capim_alto', 34, 41, 2, 0.95], ['capim_alto', 25, 41, 2, 1.1], ['capim_alto', 30, 35, 2, 1.1], ['arbusto_seco', 32, 41, 0.5, 1], ['arbusto_seco', 25, 38, 1.5, 1.1], ['arbusto_seco', 30, 41, 2.5, 0.9]]);
  const F = mk(38, 34, 49, 42, 'floresta', 'tela'); F.name = 'Floresta';
  for (const [x, y] of [[45,35],[46,35],[47,35],[48,35],[45,36],[46,36],[47,36],[48,36],[46,37],[47,37]]) A.paintTerrain(s, x, y, 'w');
  r.push(['toca', (F.feed = [47, 41], F.water = [40, 41], A.placeToca(s, 39, 35, 'madeira').msg)]);
  P([['arvore_floresta', 43, 36, 0.4, 1.0], ['arvore_floresta', 48, 39, 2.1, 1.05], ['arvore_cipo', 41, 39, 1.0, 1.0], ['arvore_cipo', 45, 40, 2.6, 0.95], ['samambaia', 42, 41, 0, 1], ['samambaia', 44, 38, 1, 1.1], ['samambaia', 48, 41, 2, 0.95], ['samambaia', 39, 41, 2, 1.1], ['samambaia', 44, 35, 2, 1.1], ['arbusto', 46, 41, 0.5, 1], ['arbusto', 39, 38, 1.5, 1.1], ['arbusto', 43, 41, 2.5, 0.9]]);
  const an = (sp, h, l) => l.forEach(([x, z, rot], i) => { const R = A.buyAnimal(s, sp, x, z); if (!R.ok) r.push([sp, R.msg]); });
  an('zebra', S, [[29, 39], [31, 39], [30, 40]]); an('girafa', S, [[28, 37], [32, 39]]); an('macaco', F, [[42, 38], [44, 41], [46, 39], [43, 39], [41, 41]]);
  const pos = { zebra: [[-14.5, 7.5, 1.2], [-10.5, 9.5, 2.0], [-7.5, 6.6, -0.8]], girafa: [[-17.5, 1.8, 0.9], [-4.8, 4.8, -1.2]], macaco: [[13.6, 9.6, 0.3], [17.4, 10.6, -0.7], [21, 7.2, 0.4], [15.5, 6.0, 2.2], [11.2, 11, 0.8]] }, n = {};
  for (const a of s.animals) { const k = n[a.sp] = (n[a.sp] ?? -1) + 1, p = pos[a.sp][k]; if (p) { a.x = p[0]; a.z = p[1]; a.rot = p[2]; a.st = 'idle'; a.path = []; } }
  // um macaco sentado no galho (mesma altura e raio usados pela simulação)
  const C = A.content(s), arv = s.objects.find(o => o.type === 'arvore_cipo' && o.tx === 45), mac = s.animals.filter(a => a.sp === 'macaco')[4]; if (arv && mac) { const T = C.plants.arvore_cipo; mac.x = (arv.tx + .5) * 2 - 72 + 0.9; mac.z = (arv.ty + .5) * 2 - 72 + 0.8; mac.cy = T.galho * arv.sc; mac.st = 'tree_rest'; mac.rot = 0.6; }
  if (FILA) { P(['acacia', 'baoba', 'capim_alto', 'arbusto_seco', 'arvore_floresta', 'arvore_cipo', 'samambaia', 'arbusto'].map((t, i) => [t, 20 + [0, 3, 5, 7, 11, 14, 16, 18][i], 47, i * 0.7, 1]));
    [1, 0.5, 0.2].forEach((hp, i) => { const H = mk(17 + i * 5, 26, 20 + i * 5, 30, 'savana', 'ferro'); H.fenceHp = hp; }); const I = mk(38, 21, 50, 31, 'floresta', 'fosso'); I.name = 'Ilha'; P([['arvore_cipo', 43, 25, 1, 1], ['arvore_floresta', 46, 27, 2, 1], ['arbusto', 42, 27, 0, 1], ['samambaia', 44, 28, 0, 1]]); }
  s.furn = [[-14, 17.5, 'poste'], [-12.2, 17.5, 'banco'], [-10.8, 17.5, 'lixeira'], [2, 17.5, 'poste'], [18, 17.5, 'poste'], [-30, 17.5, 'poste']].map(([x, z, t], i) => { const tx = Math.floor((x + 72) / 2), ty = Math.floor((z + 72) / 2); return { id: 700 + i, type: t, tx, ty, rot: 0, ox: x - (tx * 2 - 71), oz: z - (ty * 2 - 71) }; });
  window.__fixo = s.animals.map(a => [a.id, a.x, a.z, a.rot, a.st, a.cy || 0]);
  g.setQuality(Q); const st = document.createElement('style'); st.textContent = 'body *:not(canvas){visibility:hidden!important} canvas{visibility:visible!important}'; document.head.append(st);
  g.controls.apply = () => {}; g.controls.update = () => {}; s.clock.speed = 0; return r; }"""
CAM = """([v]) => { const g = window.__game, s = g.state, c = g.world.camera, P = {
   savana_cima: [[-12, 25, 33], [-12, 0.5, 4.5]], floresta_cima: [[16, 25, 33], [16, 1.5, 4.5]], savana_perto: [[-15.5, 2.3, 12.6], [-9, 1.9, 0]], floresta_perto: [[13, 2.3, 13], [18, 2.3, 1]],
   savana_fora: [[-20, 3.4, 21], [-12, 2.2, 10]], floresta_fora: [[8, 3.4, 21], [15, 2.4, 10]], geral: [[2, 60, 70], [2, 0, 4]], longe: [[2, 26, 62], [2, 3, 0]], fila1: [[-23.5, 3.2, 31.6], [-23.5, 2.5, 23]], planta1: [[-29.5, 2.7, 30.5], [-29.5, 2.4, 23]], planta2: [[-20.5, 1.5, 27.6], [-20.5, 0.6, 23]], planta3: [[-6.5, 3.6, 32], [-6.5, 3.1, 23]], planta4: [[2.2, 1.5, 27.4], [2.2, 0.6, 23]], fila2: [[-1.5, 3.2, 31.6], [-1.5, 2.5, 23]], cerca: [[-24, 7.5, 2], [-24, 0.9, -10.5]], cerca2: [[-17.5, 2.6, -5.2], [-21, 1.2, -11]], ilha: [[17, 13, 9], [17, 0, -20]], rua: [[-14, 13, 66], [2, 0, 33]], rua_perto: [[-5, 2.4, 44], [-10.5, 1.8, 35]], muro_rua: [[14, 2.2, 42], [20, 1.6, 31]], mobilia: [[-9, 2.6, 22.5], [-13, 1.4, 14.5]],
   ...(window.__cams || {}) };
  const noite = v.endsWith('_noite'), k = v.replace(/_(dia|noite)$/, ''); s.clock.min = Math.floor(s.clock.min / 1440) * 1440 + (noite ? 21 : 10.5) * 60; const [p, t] = P[k]; c.position.set(...p); c.lookAt(...t); c.updateMatrixWorld(); s.clock.speed = 0; g.lastInput = performance.now() + 1e7;
  for (const [id, x, z, rot, st, cy] of window.__fixo) { const a = s.animals.find(q => q.id === id); if (a) { a.x = x; a.z = z; a.rot = rot; a.st = st; if (cy) a.cy = cy; } } g.world.dirty = true; }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await (await b.new_context(viewport={'width': LW, 'height': LH})).new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' or 'THREE' in m.text else None)
        await pg.goto(URL); await pg.wait_for_timeout(2500); await pg.click('text=Vamos lá!'); await pg.wait_for_timeout(300)
        print(await pg.evaluate(SETUP, [Q, any('fila' in v or 'planta' in v or 'cerca' in v or 'ilha' in v for v in VISTAS)])); await pg.wait_for_timeout(14000)
        for v in VISTAS:
            await pg.evaluate(CAM, [v]); await pg.wait_for_timeout(2500); await pg.screenshot(path=f'{OUT}{PRE}_{v}.png')
        print('info', await pg.evaluate("() => { const w = window.__game.world; w.render(); const i = w.renderer.info.render; return [i.calls, i.triangles]; }"))
        print('erros', errs[:8]); await b.close()
asyncio.run(main())
