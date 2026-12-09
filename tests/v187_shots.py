# 1.8.7: capturas de antes e depois (Metas, Construção rápida, ficha de um prédio, Finanças)
# Uso: python3 tests/v187_shots.py URL PREFIXO   (ex.: http://localhost:8764/index.html antes)
import asyncio, sys
from playwright.async_api import async_playwright
URL = sys.argv[1]; PRE = sys.argv[2]; OUT = '/home/claude/shots/'
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
CENA = """() => { const g = window.__game, s = g.state, A = window.__api, R = A.RAP; s.settings.tutorial.feito = true; try { g.ui.tut.hide(); } catch (e) {}
  s.settings.autoQualidade = false; g.setQuality('alto'); s.money = 3e5; s.clock.min = 9 * 60; s.areaLevel = 2; s.settings.fugas = false; s.obraGratis = true;
  R.construirRapido(s, 'zebra', 30, 40); R.construirRapido(s, 'macaco', 44, 40);
  A.placeFacility(s, 'lanchonete', 38, 48); A.placeFacility(s, 'banheiro', 31, 47);
  for (const r of ['tratador', 'faxineiro', 'seguranca', 'veterinario']) { let c = s.candidates.find(c => c.role === r); if (!c) { c = JSON.parse(JSON.stringify(s.candidates[0])); c.id = 9000 + Math.floor(Math.random() * 999); c.role = r; s.candidates.push(c); } A.hire(s, c.id, 'dia'); }
  for (const o of s.obras || []) o.ini = Date.now() - o.dur - 10; s.stats.rep.total = 0.55; return true; }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        ctx = await b.new_context(viewport={'width': 420, 'height': 860}, device_scale_factor=2); pg = await ctx.new_page()
        await pg.goto(URL); await pg.wait_for_timeout(2500); await pg.click('text=Vamos lá!'); await pg.wait_for_timeout(300)
        await pg.evaluate("() => { window.__game.save = async () => {}; }")
        await pg.evaluate(CENA); await pg.wait_for_timeout(1500)
        await pg.evaluate("() => { const s = window.__game.state; window.__api.sim(s, 31 * 1440); window.__api.seedCrowd(s); s.clock.speed = 0; }"); await pg.wait_for_timeout(2500)
        await pg.evaluate("() => { const g = window.__game; g.state.fin.novo = null; g.ui.closeModal(); g.ui.openModal('metas'); }"); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=OUT + PRE + '_metas.png')
        await pg.evaluate("() => { const u = window.__game.ui; if (u.tabs) { u.tabs.metas = 'esp'; u.renderModal(); } }"); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=OUT + PRE + '_especies.png')
        await pg.evaluate("() => { const u = window.__game.ui; if (u.tabs) { u.tabs.metas = 'pesq'; u.renderModal(); } }"); await pg.wait_for_timeout(700)
        await pg.screenshot(path=OUT + PRE + '_pesquisa.png')
        await pg.evaluate("() => window.__game.ui.openModal('gerencia', 'fin')"); await pg.wait_for_timeout(900)
        await pg.screenshot(path=OUT + PRE + '_financas.png')
        await pg.evaluate("() => { const u = window.__game.ui; u.closeModal(); u.closeModal(); u.cat = 'habitat'; u.opts.habMode = 'rapido'; u.toggleBuild(true); }"); await pg.wait_for_timeout(900)
        await pg.screenshot(path=OUT + PRE + '_rapido.png')
        await pg.evaluate("() => { const u = window.__game.ui, s = window.__game.state; u.toggleBuild(false); const f = s.facilities.find(f => f.type === 'lanchonete'); if (f.cond != null) f.cond = 0.42; u.select('fac', f.id); }"); await pg.wait_for_timeout(900)
        await pg.screenshot(path=OUT + PRE + '_predio.png')
        await b.close()
asyncio.run(main())
