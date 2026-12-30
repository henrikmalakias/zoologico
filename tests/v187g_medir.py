# 1.8.7g: igual à medição da 1.8.7f; TROCA=1 põe as 5 espécies novas no lugar de 5 antigas só na versão nova (mesma quantidade de animais).
# 1.8.7f: triângulos, chamadas de desenho, tempo de quadro (desenho e conta da animação) e tempo da primeira carga das malhas, com 20 animais
# (10 espécies) e 8 funcionários perto, nos 3 perfis, novo e velho em rodízio. Uso: python3 tests/v187g_medir.py NOVO VELHO [perfis]
import asyncio, sys, re
from playwright.async_api import async_playwright
import os
SRC = open(__file__.replace('g_medir', 'f_estudio')).read(); SETUP = re.search(r'SETUP = """(.*?)"""', SRC, re.S).group(1); FUNC = ['tratador', 'veterinario', 'faxineiro', 'seguranca', 'subgerente']
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']; PERFIS = (sys.argv[3] if len(sys.argv) > 3 else 'baixo,alto,ultra').split(',')
ESP = ['leao', 'zebra', 'elefante', 'girafa', 'macaco', 'hipopotamo', 'rinoceronte', 'flamingo', 'gorila', 'tartaruga']
CENA = """([v, sem]) => { const g = window.__game, s = g.state, w = g.world, c = w.camera; s.clock.min = 630; const X = -3, Z = 4; const vis = new Map(); s.animals.forEach(a => { const i = vis.get(a.sp) || 0; vis.set(a.sp, i + 1); const k = [...vis.keys()].indexOf(a.sp); if (i > 1) { a.x = 400; a.z = 400; } else { a.x = X - 9 + (k % 5) * 4.4; a.z = Z - 9 + Math.floor(k / 5) * 4.6 + i * 2.2; a.rot = 0.6 + k; } a.st = 'idle'; a.path = []; });
  s.staff.forEach((p, i) => { p.x = X - 7 + i * 2; p.z = Z + 2.5; p.rot = 0; p.task = null; p.fora = p.dentro = false; }); c.fov = 45; const V = { perto: [X, 5, Z + 12, X, 0.8, Z - 3], cima: [X, 34, Z + 22, X, 0, Z], aovivo: [X, 1.7, Z + 7, X, 1.3, Z - 4] }[v]; c.position.set(V[0], V[1], V[2]); c.lookAt(V[3], V[4], V[5]); c.updateProjectionMatrix(); c.updateMatrixWorld(); for (const k of ['animals', 'staff']) w.layers[k].visible = !sem; for (let i = 0; i < 4; i++) w.update(s, 0.033); }"""
MED = """() => { const g = window.__game, w = g.world, r = w.renderer, gl = r.getContext(), px = new Uint8Array(4), ts = [], us = []; w.render(); const i = r.info.render, n = [i.calls, i.triangles]; for (let j = 0; j < 4; j++) { let t = performance.now(); w.update(g.state, 0.033); us.push(performance.now() - t); t = performance.now(); w.render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ts.push(performance.now() - t); } ts.sort((a, b) => a - b); us.sort((a, b) => a - b); return [n[0], n[1], ts[1], us[1]]; }"""
NOVO = ['tigre', 'panda', 'elefante', 'girafa', 'panda_vermelho', 'capivara', 'rinoceronte', 'suricato', 'gorila', 'tartaruga'] if os.environ.get('TROCA') else ESP
async def main():
    async with async_playwright() as p:
        for q in PERFIS:
            P = []; carga = []
            for u in sys.argv[1:3]:
                b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS); pg = await (await b.new_context(viewport={'width': 420, 'height': 860})).new_page(); pg.on('pageerror', lambda e: print('ERRO', e)); await pg.goto(u); await pg.wait_for_timeout(1800); await pg.click('text=Vamos lá!'); await pg.wait_for_timeout(200)
                await pg.evaluate("q => { window.__game.state.settings.autoQualidade = false; window.__game.setQuality(q); }", q); await pg.evaluate(SETUP, [q, (NOVO if u == sys.argv[1] else ESP) + FUNC[:4], FUNC])
                carga.append(await pg.evaluate("async () => { const g = window.__game, t = performance.now(); for (let i = 0; i < 900; i++) { g.world.update(g.state, 0.03); if (!window.__api.library().loading && i > 3) break; await new Promise(r => setTimeout(r, 100)); } return (performance.now() - t) / 1000; }")); await pg.wait_for_timeout(2500); P.append((b, pg))
            print(f'{q}: primeira carga das malhas {carga[1]:.1f} s -> {carga[0]:.1f} s', flush=True)
            for v in ('perto', 'cima', 'aovivo'):
                for sem in (True, False):
                    for _, pg in P: await pg.evaluate(CENA, [v, sem])
                    R = [[], []]
                    for _ in range(7):
                        for k in (0, 1): R[k].append(await P[k][1].evaluate(MED))
                    md = lambda k, i: sorted(x[i] for x in R[k])[3]
                    if sem: base = [(R[k][0][0], R[k][0][1]) for k in (0, 1)]; continue
                    print(f'  {v:7} chamadas {R[1][0][0]} -> {R[0][0][0]} (animais e equipe {R[1][0][0] - base[1][0]} -> {R[0][0][0] - base[0][0]}) | triângulos {R[1][0][1]} -> {R[0][0][1]} (deles {R[1][0][1] - base[1][1]} -> {R[0][0][1] - base[0][1]}) | desenho {md(1, 2):.0f} -> {md(0, 2):.0f} ms ({(md(0, 2) / md(1, 2) - 1) * 100:+.0f}%) | conta {md(1, 3):.1f} -> {md(0, 3):.1f} ms', flush=True)
            for b, _ in P: await b.close()
asyncio.run(main())
