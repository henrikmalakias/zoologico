# 1.8.7g: pranchas do protótipo: macho, fêmea e filhote ao lado de uma espécie atual, de perto e de cima, de dia e à noite.
# Uso: python3 tests/v187g_proto.py URL PASTA perfil especie:vizinha[,...]
import asyncio, sys, base64, io, os, re
from PIL import Image, ImageDraw, ImageFont
from playwright.async_api import async_playwright
src = open(os.path.join(os.path.dirname(__file__), 'v187f_estudio.py')).read(); ns = {}
exec(re.search(r"ARGS = .*?\n", src).group(0) + re.search(r"FUNC = .*?\n", src).group(0) + re.search(r"^H = .*?\n", src, re.M).group(0) + re.search(r'SETUP = """.*?"""\n', src, re.S).group(0), ns)
URL, OUT, Q, L = sys.argv[1], sys.argv[2], sys.argv[3], [x.split(':') for x in sys.argv[4].split(',')]
NOME = dict(tigre='Tigre', panda='Panda-gigante', panda_vermelho='Panda-vermelho', capivara='Capivara', suricato='Suricato', leao='leão', gorila='gorila', macaco='macaco', zebra='zebra', flamingo='flamingo', tartaruga='tartaruga')
W, HH = 640, 460
VISTA = """([sp, viz, H, HV, noite, cima]) => { const g = window.__game, s = g.state, w = g.world, c = w.camera, X = -3, Z = 4.5; s.clock.min = (noite ? 21 : 10.5) * 60; const L = s.animals.filter(a => a.sp === sp), V = s.animals.filter(a => a.sp === viz)[0];
  for (const b of s.animals) { b.x = 400; b.z = 400; b.st = 'idle'; } const M = Math.max(H, HV * 0.8), d = Math.max(0.75, M * 1.15), pos = (a, x, z, r) => { a.x = x; a.z = z; a.rot = r; };
  if (cima) { pos(L[0], X - 3.0, Z - 1, 0.7); pos(L[1], X - 0.4, Z + 0.6, 2.0); pos(L[2], X + 1.4, Z + 1.4, -0.7); pos(V, X + 3.4, Z - 1.2, -0.5); if (L[3]) pos(L[3], X + 0.9, Z - 2.2, 1.4); c.fov = 38; c.position.set(X, 13, Z + 10); c.lookAt(X, 0, Z); }
  else { pos(L[0], X - 1.95 * d, Z, 0.75); pos(L[1], X - 0.45 * d, Z + 0.1, 0.45); pos(L[2], X + 0.55 * d, Z + d * 0.45, -0.1); pos(V, X + 1.75 * d, Z - 0.1, -0.7); c.fov = 32; const D = d * 5.9; c.position.set(X, M * 0.95, Z + D); c.lookAt(X, M * 0.5, Z); }
  c.updateProjectionMatrix(); c.updateMatrixWorld(); for (let i = 0; i < 12; i++) w.update(s, 0.05); for (const e of w.maps.animals.values()) { const A = e.o.userData?.sdf?.A; if (A) { A.g = null; A.espera = 99; A.senta = 0; A.paradoT = -99; A.piT = 3; A.alvo = [0.1, 0]; A.olhaT = 9; A.ver = false; } } for (let i = 0; i < 26; i++) w.update(s, 0.05); w.render(); w.render(); return w.renderer.domElement.toDataURL('image/jpeg', 0.93); }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ns['ARGS'])
        for bio in ('floresta', 'savana'):
            G = [x for x in L if (x[0] == 'suricato') == (bio == 'savana')]
            if not G: continue
            pg = await (await b.new_context(viewport={'width': W, 'height': HH})).new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(URL); await pg.wait_for_timeout(1500); await pg.click('text=Vamos lá!'); await pg.wait_for_timeout(200)
            await pg.evaluate(ns['SETUP'].replace("'savana', 'muro'", "'%s', 'muro'" % bio), [Q, sorted({y for x in G for y in x}), ns['FUNC']]); await pg.wait_for_timeout(1200)
            for _ in range(300):
                if await pg.evaluate("() => { const g = window.__game; g.world.update(g.state, 0.03); return window.__api.library().loading === 0 && (!!g.world.tarr || g.world.leve); }"): break
                await pg.wait_for_timeout(400)
            for sp, viz in G:
                T = Image.new('RGB', (W * 2 + 12, HH * 2 + 12 + 54), '#fbf3dc'); d = ImageDraw.Draw(T); f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 26); f2 = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 19)
                d.text((14, 12), NOME[sp], fill='#5a3a1a', font=f); d.text((26 + d.textlength(NOME[sp], font=f), 18), 'macho, fêmea e filhote, com ' + NOME[viz] + ' (atual) à direita', fill='#6b5236', font=f2)
                for i, (n, cm) in enumerate([(0, 0), (1, 0), (0, 1), (1, 1)]):
                    u = await pg.evaluate(VISTA, [sp, viz, ns['H'].get(sp, 1), ns['H'].get(viz, 1), n, cm]); T.paste(Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).resize((W, HH)), ((i % 2) * (W + 12), 54 + (i // 2) * (HH + 12)))
                T.save(OUT + sp + '.jpg', quality=88)
            print(bio, 'erros', errs[:5])
        await b.close()
asyncio.run(main())
