# 1.8.7e: triângulos, chamadas de desenho e tempo de quadro da cena do protótipo nos 3 perfis, novo e velho medidos em rodízio
# (a máquina de teste oscila; o rodízio dá o mesmo ruído para os dois). Uso: python3 tests/v187e_medir.py NOVO VELHO [perfis] [vistas]
import asyncio, sys, re
from playwright.async_api import async_playwright
AQUI = __file__ if '__file__' in globals() else 'tests/v187e_medir.py'
SRC = open(AQUI.replace('_medir', '_proto')).read(); SETUP = re.search(r'SETUP = """(.*?)"""', SRC, re.S).group(1); CAM = re.search(r'CAM = """(.*?)"""', SRC, re.S).group(1); ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
PERFIS = (sys.argv[3] if len(sys.argv) > 3 else 'baixo,alto,ultra').split(','); VISTAS = (sys.argv[4] if len(sys.argv) > 4 else 'geral,savana_cima,savana_perto,floresta_perto,savana_fora,floresta_fora').split(',')
PARA = "() => { const g = window.__game; g.controls.apply = () => {}; g._frame = g._frame || g.frame; g.frame = () => {}; for (const k of ['animals', 'staff']) g.world.layers[k].visible = false; }"
SOLTA = "() => { const g = window.__game; for (const k of ['animals', 'staff']) g.world.layers[k].visible = true; if (g._frame) { g.frame = g._frame; g._frame = null; requestAnimationFrame(t => g.frame(t)); } }"
MED = """() => { const w = window.__game.world, r = w.renderer, gl = r.getContext(), px = new Uint8Array(4), ts = []; w.render(); const i = r.info.render, n = [i.calls, i.triangles]; for (let j = 0; j < 5; j++) { const t = performance.now(); w.render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ts.push(performance.now() - t); } ts.sort((a, b) => a - b); return [n[0], n[1], ts[2]]; }"""
async def main():
    async with async_playwright() as p:
        P = []
        for u in sys.argv[1:3]:
            b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS); pg = await (await b.new_context(viewport={'width': 420, 'height': 860})).new_page(); pg.on('pageerror', lambda e: print('ERRO', e))
            await pg.goto(u); await pg.wait_for_timeout(2500); await pg.click('text=Vamos lá!'); await pg.evaluate(SETUP, [PERFIS[0], False]); P.append((b, pg))
        for q in PERFIS:
            for b, pg in P: await pg.evaluate(SOLTA); await pg.evaluate("q => window.__game.setQuality(q)", q)
            await P[0][1].wait_for_timeout(16000)
            for v in VISTAS:
                for b, pg in P: await pg.evaluate(SOLTA); await pg.evaluate(CAM, [v + '_dia'])
                await P[0][1].wait_for_timeout(2500)
                for b, pg in P: await pg.evaluate(PARA)
                await P[0][1].wait_for_timeout(400); R = [[], []]
                for _ in range(7):
                    for k in (0, 1): R[k].append(await P[k][1].evaluate(MED))
                m = [sorted(x[2] for x in r)[3] for r in R]; print(f'{q:6} {v:15} chamadas {R[1][0][0]} -> {R[0][0][0]} | triângulos {R[1][0][1]} -> {R[0][0][1]} | ms {m[1]:.0f} -> {m[0]:.0f} ({(m[0] / m[1] - 1) * 100:+.0f}%)', flush=True)
        for b, _ in P: await b.close()
asyncio.run(main())
