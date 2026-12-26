# 1.8.7d: triângulos, chamadas de desenho e tempo de quadro com 24 prédios, nos 3 perfis. Uso: python3 tests/v187d_medir.py URL
import asyncio, sys, json
from playwright.async_api import async_playwright
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
SETUP = """() => { const g = window.__game, s = g.state, A = window.__api; s.settings.tutorial.feito = true; try { g.ui.tut.hide(); } catch (e) {} g.save = async () => {}; s.settings.autoQualidade = false; s.settings.economia = false; g.applyEco(); s.clock.speed = 0; s.areaLevel = 2; if (s.impr) s.impr.prox = 1e9; s.objects = []; s.clock.min = Math.floor(s.clock.min / 1440) * 1440 + 630;
  for (let x = 10; x < 62; x++) for (let y = 26; y < 50; y++) s.terrain[y * 72 + x] = 'g'; for (let x = 10; x < 62; x++) for (const y of [34, 35, 42, 43]) s.terrain[y * 72 + x] = 'k'; s._ver = (s._ver || 0) + 1; let id = 90000;
  const T = ['lanchonete', 'loja', 'clinica', 'banheiro', 'banheiro_familiar', 'centro', 'playground', 'mesas', 'banco', 'placa']; for (const [y] of [[34], [42]]) { let x = 16; for (const t of T) { const D = A.content(s).facilities[t]; s.facilities.push({ id: id++, type: t, tx: x, ty: y - D.h, dir: 0, dirty: 0 }); x += D.w + 1; } }
  s.facilities.push({ id: id++, type: 'estacionamento', tx: 28, ty: 62, dir: 2 }); g.controls.apply = () => {}; g.controls.update = () => {}; }"""
MED = """async ([q, v]) => { const g = window.__game, w = g.world, c = w.camera, r = w.renderer; const P = { alto: [0, 105], medio: [0, 45], perto: [-14, 16] }[v]; const d = P[1]; if (v === 'perto') { c.position.set(-20, 1.8, 17); c.lookAt(6, 1.6, 9); } else { c.position.set(P[0], Math.sin(0.95) * d, 6 + Math.cos(0.95) * d); c.lookAt(P[0], 0, 6); } c.updateMatrixWorld();
  for (let i = 0; i < 6; i++) await new Promise(f => requestAnimationFrame(f)); const gl = r.getContext(), px = new Uint8Array(4), ts = []; const conta = () => { w.render(); const i = r.info.render; return [i.calls, i.triangles]; }; const tudo = conta(); w.layers.facs.visible = false; const p0 = w.ruaView.portao; if (p0) p0.visible = false; const sem = conta(); w.layers.facs.visible = true; if (p0) p0.visible = true;
  for (let i = 0; i < 14; i++) { const t = performance.now(); w.render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ts.push(performance.now() - t); } ts.sort((a, b) => a - b); return { total: tudo, predios: [tudo[0] - sem[0], tudo[1] - sem[1]], ms: +ts[7].toFixed(1) }; }"""
async def main():
    out = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS); pg = await (await b.new_context(viewport={'width': 420, 'height': 860})).new_page(); pg.on('pageerror', lambda e: print('ERRO', e))
        await pg.goto(sys.argv[1]); await pg.wait_for_timeout(2500); await pg.click('text=Vamos lá!'); await pg.evaluate(SETUP)
        for q in ['baixo', 'alto', 'ultra']:
            await pg.evaluate("q => window.__game.setQuality(q)", q); await pg.wait_for_timeout(6000)
            for v in ['alto', 'medio', 'perto']: out[q + ' ' + v] = await pg.evaluate(MED, [q, v]); print(q, v, out[q + ' ' + v], flush=True)
        await b.close()
asyncio.run(main())
