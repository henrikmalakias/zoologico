# 1.8.7d: capturas dos prédios (de cima e de perto, dia e noite). Uso: python3 tests/v187d_shots.py URL PREFIXO tipos perfil [estagio] [vistas]
import asyncio, sys
from playwright.async_api import async_playwright
URL, PRE, TIPOS, Q = sys.argv[1], sys.argv[2], sys.argv[3].split(','), sys.argv[4]
COND = float(sys.argv[5]) if len(sys.argv) > 5 else 1
VISTAS = sys.argv[6].split(',') if len(sys.argv) > 6 else ['cima_dia', 'perto_dia', 'cima_noite', 'perto_noite']
OUT = '/home/claude/shots/'
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
SETUP = """([Q, tipos, cond]) => { const g = window.__game, s = g.state, A = window.__api; s.settings.tutorial.feito = true; try { g.ui.tut.hide(); } catch (e) {}
  s.settings.autoQualidade = false; s.settings.economia = false; g.applyEco(); s.money = 5e6; s.areaLevel = 2; s.obraGratis = true; s.clock.speed = 0; if (s.impr) s.impr.prox = 1e9; g.save = async () => {};
  const r = []; const cells = []; for (let x = 14; x < 58; x++) { for (let y = 32; y < 42; y++) s.terrain[y * 72 + x] = 'g'; for (let y = 42; y < 44; y++) cells.push([x, y]); } s.objects = []; s.furniture = [];
  for (const [x, y] of cells) s.terrain[y * 72 + x] = 'k'; s._ver = (s._ver || 0) + 1;
  let x = 16; for (const t of tipos) { if (t === 'entrada') continue; const D = A.content(s).facilities[t]; let R; if (D.zona === 'lote') { R = A.placeFacility(s, t, 28, 62); } else { R = A.placeFacility(s, t, x, 42 - D.h); if (!(R && (R.ok ?? R))) s.facilities.push({ id: 90000 + x, type: t, tx: x, ty: 42 - D.h, dir: 0, dirty: 0 }); x += D.w + 1; } r.push([t, R && (R.ok ?? R), R && R.msg]); }
  for (const o of s.obras || []) o.ini = Date.now() - o.dur - 10; A.OB.obraTick(s, Date.now()); for (const f of s.facilities) if (cond < 1 && f.type !== 'entrada') f.cond = cond;
  g.setQuality(Q); const st = document.createElement('style'); st.textContent = 'body *:not(canvas){visibility:hidden!important} canvas{visibility:visible!important}'; document.head.append(st);
  g.controls.apply = () => {}; g.controls.update = () => {}; return r.concat(s.facilities.map(f => [f.type, f.tx, f.ty, f.dir])); }"""
CAM = """([tipo, v]) => { const g = window.__game, s = g.state, f = s.facilities.find(f => f.type === tipo), D = window.__api.content(s).facilities[tipo]; const cx = f.tx * 2 - 72 + D.w, cz = f.ty * 2 - 72 + D.h, T = Math.max(D.w, D.h) * 2;
  s.clock.min = Math.floor(s.clock.min / 1440) * 1440 + (v.endsWith('noite') ? 21 : 10.5) * 60; const c = g.world.camera, y0 = 0;
  if (v.startsWith('cima')) { const d = T * 1.5 + 6, p = 0.92; c.position.set(cx + d * 0.28, Math.sin(p) * d, cz + Math.cos(p) * d); c.lookAt(cx, 1.2, cz); }
  else if (v.startsWith('fundo')) { const d = T * 1.4 + 6, p = 0.92; c.position.set(cx - d * 0.2, Math.sin(p) * d, cz - Math.cos(p) * d); c.lookAt(cx, 1.2, cz); }
  else if (v.startsWith('longe')) { const d = 60, p = 0.92; c.position.set(cx, Math.sin(p) * d, cz + Math.cos(p) * d); c.lookAt(cx, 0, cz); }
  else if (v.startsWith('tras')) { const d = T * 1.6 + 5; c.position.set(cx - d * 0.6, d * 0.5, cz - d * 0.7); c.lookAt(cx, 1.4, cz); }
  else { const d = (tipo === 'entrada' ? 12 : T * 0.62 + 4.2) * (tipo === 'estacionamento' ? -1 : 1); c.position.set(cx - d * 0.5, 1.9, cz + d * 0.92); c.lookAt(cx, T > 5 ? 2.0 : 1.95, cz); }
  c.updateMatrixWorld(); s.clock.speed = 0; g.lastInput = performance.now() + 1e7; }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await (await b.new_context(viewport={'width': 640, 'height': 520})).new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' or 'THREE' in m.text else None)
        await pg.goto(URL); await pg.wait_for_timeout(2500); await pg.click('text=Vamos lá!'); await pg.wait_for_timeout(300)
        print(await pg.evaluate(SETUP, [Q, TIPOS, COND])); await pg.wait_for_timeout(5000)
        for t in TIPOS:
            for v in VISTAS:
                await pg.evaluate(CAM, [t, v]); await pg.wait_for_timeout(1600); await pg.screenshot(path=f'{OUT}{PRE}_{t}_{v}.png')
        print('erros', errs[:6]); await b.close()
asyncio.run(main())
