# 1.8.7b: capturas de antes e depois (ficha da fêmea, ficha do filhote, ficha do recinto, pedido de doação/resgate)
# Uso: python3 tests/v187b_shots.py URL PREFIXO
import asyncio, sys
from playwright.async_api import async_playwright
URL = sys.argv[1]; PRE = sys.argv[2]; OUT = '/home/claude/shots/'
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
CENA = """() => { const g = window.__game, s = g.state, A = window.__api, R = A.RAP; s.settings.tutorial.feito = true; try { g.ui.tut.hide(); } catch (e) {}
  s.settings.autoQualidade = false; g.setQuality('alto'); s.money = 3e5; s.clock.min = 9 * 60; s.areaLevel = 2; s.settings.fugas = false; s.obraGratis = true; s.settings.pausaAlerta = false;
  R.construirRapido(s, 'zebra', 30, 40); A.placeFacility(s, 'clinica', 38, 48);
  for (const o of s.obras || []) o.ini = Date.now() - o.dur - 10; A.OB.obraTick(s, Date.now());
  const h = s.habitats[0], z = s.animals.filter(a => a.hab === h.id); z[0].sex = 'F'; z[1].sex = 'M';
  const b = JSON.parse(JSON.stringify(z[0])); b.id = 77777; b.name = 'Pipoca'; b.age = 1.5; b.x += 1; s.animals.push(b);
  return { hab: h.id, f: z[0].id, b: b.id }; }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        ctx = await b.new_context(viewport={'width': 420, 'height': 860}, device_scale_factor=2); pg = await ctx.new_page()
        await pg.goto(URL); await pg.wait_for_timeout(2500); await pg.click('text=Vamos lá!'); await pg.wait_for_timeout(300)
        await pg.evaluate("() => { window.__game.save = async () => {}; }")
        ids = await pg.evaluate(CENA); await pg.wait_for_timeout(1200)
        # 1.8.7b: a fêmea grávida (se o jogo tiver gestação)
        await pg.evaluate("(ids) => { const s = window.__game.state, f = s.animals.find(a => a.id === ids.f); if (window.__api.FIL) window.__api.FIL.engravidar(s, f, s.animals.find(a => a.sex === 'M' && a.hab === f.hab)); s.clock.speed = 0; }", ids)
        await pg.wait_for_timeout(2500)
        for nome, kind, key in [('femea', 'animal', 'f'), ('filhote', 'animal', 'b'), ('recinto', 'hab', 'hab')]:
            await pg.evaluate("([k, id]) => { const u = window.__game.ui; u.closeModal(); u.select(k, id); }", [kind, ids[key]]); await pg.wait_for_timeout(1500)
            await pg.screenshot(path=OUT + PRE + '_' + nome + '.png')
        await pg.evaluate("() => { const u = window.__game.ui, s = window.__game.state; u.closeSheet(); if (window.__api.PED) { window.__api.PED.novoPedido(s, 'resgate'); } }"); await pg.wait_for_timeout(3000)
        await pg.screenshot(path=OUT + PRE + '_pedido.png')
        await b.close()
asyncio.run(main())
