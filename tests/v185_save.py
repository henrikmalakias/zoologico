# 1.8.5: save antigo (feito na 1.8.4b, em :8766) aberto na 1.8.5 (:8765), com os painéis novos abertos em cima dele.
import asyncio, json
from playwright.async_api import async_playwright
NEW = 'http://localhost:8765/index.html'; OLD = 'http://localhost:8766/index.html'; OUT = '/home/claude/shots/'
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS); errs = []
        ctxo = await b.new_context(viewport={'width': 420, 'height': 860}); po = await ctxo.new_page()
        await po.goto(OLD); await po.wait_for_timeout(2500); await po.click('text=Vamos lá!'); await po.wait_for_timeout(400)
        velho = await po.evaluate("""() => { const g = window.__game, s = g.state, R = window.__api.RAP; s.settings.tutorial.feito = true; g.ui.tut.hide(); s.money = 5e6; s.areaLevel = 3; s.settings.fugas = false; s.obraGratis = false; g.setQuality('baixo');
            R.construirRapido(s, 'zebra', 14, 10); R.construirRapido(s, 'macaco', 34, 10); R.construirRapido(s, 'leao', 54, 10);
            for (const c of s.candidates.slice(0, 4)) window.__api.hire(s, c.id, 'dia'); s.staff[0].pedido = { valor: 200, desde: s.clock.min };
            const o = JSON.parse(JSON.stringify(g.currentSave())); return { o, v: s.gameVersion, schema: s.schemaVersion, hab: s.habitats.length, an: s.animals.length + (s.aCaminho || []).length, eq: s.staff.length, obras: s.obras.length, money: Math.round(s.money) }; }""")
        await ctxo.close()
        ctx = await b.new_context(viewport={'width': 420, 'height': 860}, device_scale_factor=2); pg = await ctx.new_page()
        await pg.goto(NEW.replace('index.html', 'version.json'))
        await pg.evaluate("""(o) => new Promise(res => { const r = indexedDB.open('zoologico', 1); r.onupgradeneeded = () => r.result.createObjectStore('saves'); r.onsuccess = () => { const tx = r.result.transaction('saves', 'readwrite'); tx.objectStore('saves').put(o, 'slot1'); tx.oncomplete = res; }; })""", velho['o'])
        pg.on('pageerror', lambda e: errs.append('PAGEERROR: ' + str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.goto(NEW); await pg.wait_for_timeout(9000)
        await pg.evaluate("() => { const g = window.__game; g.save = async () => {}; g.saveNow = () => {}; g.ui.closeModal(); }")
        mig = await pg.evaluate("() => { const s = window.__game.state; return { v: s.gameVersion, schema: s.schemaVersion, q: s.settings.quality, hab: s.habitats.length, an: s.animals.length + (s.aCaminho || []).length, eq: s.staff.length, obras: s.obras.length, money: Math.round(s.money) }; }")
        print('antes', {k: v for k, v in velho.items() if k != 'o'}); print('depois', mig)
        for nome, js in [('equipe', "g.ui.openModal('equipe', 'func')"), ('recinto', "g.ui.closeModal(); g.ui.select('hab', s.habitats[0].id)"), ('gerencia', "g.ui.closeSheet(); g.ui.openModal('gerencia', 'ani')")]:
            await pg.evaluate("() => { const g = window.__game, s = g.state; %s; }" % js)
            for _ in range(60):
                if await pg.evaluate("() => window.__retratos.pendentes() === 0"): break
                await pg.wait_for_timeout(1000)
            await pg.wait_for_timeout(600); await pg.screenshot(path=OUT + f'v185_save_{nome}.png')
        print('erros', [e for e in errs if '404' not in e][:10]); await b.close()
asyncio.run(main())
