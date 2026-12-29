# 1.8.7g: tira de fotos de um gesto (ou estado) quadro a quadro. Uso: python3 tests/v187g_gestos.py URL SAIDA perfil especie:gesto[:lado][,...] [n quadros] ; gesto = nome do gesto ou st=<estado>
import asyncio, sys, base64, io, os, re
from PIL import Image
from playwright.async_api import async_playwright
src = open(os.path.join(os.path.dirname(__file__), 'v187f_estudio.py')).read(); ns = {}
exec(re.search(r"ARGS = .*?\n", src).group(0) + re.search(r"FUNC = .*?\n", src).group(0) + re.search(r"^H = .*?\n", src, re.M).group(0) + re.search(r'SETUP = """.*?"""\n', src, re.S).group(0), ns)
URL, OUT, Q, L = sys.argv[1], sys.argv[2], sys.argv[3], [x.split(':') for x in sys.argv[4].split(',')]; N = int(sys.argv[5]) if len(sys.argv) > 5 else 6
W, HH = 320, 320
TIRA = """([sp, gesto, vista, n, H, idade]) => { const g = window.__game, s = g.state, w = g.world, c = w.camera, X = -3, Z = 5; s.clock.min = 10.5 * 60; const L = s.animals.filter(a => a.sp === sp), a = L[idade === 'B' ? 2 : 0];
  for (const b of s.animals) { b.x = 400; b.z = 400; b.st = 'idle'; } a.x = X; a.z = Z; a.rot = vista === 'frente' ? 0.35 : vista === 'lado' ? 1.5708 : 0.9; const st = gesto.startsWith('st=') ? gesto.slice(3) : null, k = idade === 'B' ? 0.55 : 1; a.st = st || 'idle';
  c.fov = 32; const z = gesto === 'garras' ? 1.45 : 1, D = H * k * 4.1 * z; c.position.set(X, H * k * 0.95, Z + D); c.lookAt(X, H * k * 0.62 * z, Z); c.updateProjectionMatrix(); c.updateMatrixWorld(); for (let i = 0; i < 12; i++) w.update(s, 0.05); const e = w.maps.animals.get(a.id), A = e.o.userData.sdf.A; A.g = null; A.espera = 99; A.senta = 0; A.deita = 0; A.paradoT = -99; if (!st) e.pedeGesto = gesto; const out = [];
  w.update(s, 0.033); const d = st ? 6 : A.g?.d || 3, passos = Math.round(d / 0.033), q = Math.max(1, Math.floor(passos / (n + 0.5))); for (let i = 1; i <= passos && out.length < n; i++) { if (st === 'anda') { a.st = 'walk'; } A.paradoT = -99; w.update(s, 0.033); if (i % q === 0) { w.renderer.render(w.scene, c); out.push(w.renderer.domElement.toDataURL('image/jpeg', 0.9)); } } return out; }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ns['ARGS']); pg = await (await b.new_context(viewport={'width': W, 'height': HH})).new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.goto(URL); await pg.wait_for_timeout(1500); await pg.click('text=Vamos lá!'); await pg.wait_for_timeout(200)
        await pg.evaluate(ns['SETUP'], [Q, sorted({x[0].replace('*', '') for x in L}), ns['FUNC']]); await pg.wait_for_timeout(1200)
        for _ in range(240):
            if await pg.evaluate("() => { const g = window.__game; g.world.update(g.state, 0.03); return window.__api.library().loading === 0 && (!!g.world.tarr || g.world.leve); }"): break
            await pg.wait_for_timeout(400)
        T = Image.new('RGB', (W * N, HH * len(L)))
        for r, x in enumerate(L):
            sp = x[0].replace('*', ''); im = await pg.evaluate(TIRA, [sp, x[1], x[2] if len(x) > 2 else 'tres', N, ns['H'].get(sp, 1), 'B' if '*' in x[0] else 'A'])
            for i, u in enumerate(im): T.paste(Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).resize((W, HH)), (i * W, r * HH))
        T.save(OUT, quality=88); print('erros', [e for e in errs if '404' not in e][:6]); await b.close()
asyncio.run(main())
