# 1.8.7c: capturas de antes e depois (alerta de doença com o jogo rodando, inspeção no mapa, relatório, rádio, jornal)
# Uso: python3 tests/v187c_shots.py URL PREFIXO
import asyncio, sys
from playwright.async_api import async_playwright
URL = sys.argv[1]; PRE = sys.argv[2]; OUT = '/home/claude/shots/'
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
CENA = """() => { const g = window.__game, s = g.state, A = window.__api, R = A.RAP; s.settings.tutorial.feito = true; try { g.ui.tut.hide(); } catch (e) {}
  s.settings.autoQualidade = false; g.setQuality('alto'); s.money = 3e5; s.clock.min = 5 * 1440 + 9 * 60; s.clock.day = 5; s.areaLevel = 2; s.settings.fugas = true; s.obraGratis = true; if (s.impr) s.impr.prox = 1e9;
  R.construirRapido(s, 'zebra', 30, 28); R.construirRapido(s, 'macaco', 42, 28); A.placeFacility(s, 'clinica', 44, 38); A.placeFacility(s, 'lanchonete', 38, 38); A.placeFacility(s, 'banheiro', 32, 38);
  for (const r of ['tratador', 'faxineiro', 'seguranca', 'veterinario']) { let k = s.candidates.find(c => c.role === r); if (!k) { k = JSON.parse(JSON.stringify(s.candidates[0])); k.id = 9000 + s.staff.length; k.role = r; s.candidates.push(k); } A.hire(s, k.id, 'dia'); }
  for (const o of s.obras || []) o.ini = Date.now() - o.dur - 10; A.OB.obraTick(s, Date.now()); for (const a of s.animals) a.welfare = 0.85; const h = s.habitats[0]; g.controls.centerOn((h.x + h.w / 2) * 2 - 72, (h.y + h.h / 2) * 2 - 72, 34); s.clock.speed = 1; return true; }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        ctx = await b.new_context(viewport={'width': 420, 'height': 860}, device_scale_factor=2); pg = await ctx.new_page()
        pg.on('pageerror', lambda e: print('PAGEERROR', e)); pg.on('console', lambda m: print('ERRO', m.text) if m.type == 'error' else None)
        await pg.goto(URL); await pg.wait_for_timeout(2500); await pg.click('text=Vamos lá!'); await pg.wait_for_timeout(300)
        await pg.evaluate("() => { window.__game.save = async () => {}; }"); await pg.evaluate(CENA)
        for _ in range(120):
            if await pg.evaluate("() => window.__api.library().loading === 0"): break
            await pg.wait_for_timeout(1000)
        await pg.wait_for_timeout(5000)
        shot = lambda n: pg.screenshot(path=OUT + PRE + '_' + n + '.png'); ev = pg.evaluate
        await ev("() => { const s = window.__game.state, A = window.__api; if (A.IMP) A.IMP.comecar(s, 'surto'); else { s.animals[0].sick = true; A.refreshAlerts(s); } }"); await pg.wait_for_timeout(2500); await shot('doenca')
        if await ev("() => !window.__api.IMP"): await b.close(); return
        await ev("() => { const s = window.__game.state, u = window.__game.ui, a = s.animals.find(x => x.surto); u.radio.esconde(); u.openAlert(s.alerts[0].id); }"); await pg.wait_for_timeout(1500); await shot('alerta')
        await ev("() => { const s = window.__game.state, u = window.__game.ui; u.closeModal(); u.select('hab', s.animals.find(x => x.surto).hab); }"); await pg.wait_for_timeout(1500); await shot('recinto')
        await ev("() => { const s = window.__game.state, u = window.__game.ui; u.closeSheet(); const h = s.habitats[1]; h.fenceHp = 0.5; const a = s.animals.find(x => x.hab === h.id); window.__api.IMP.inquietar(s, a, h); const L = s.habitats[0]; L.food = 0; for (const x of s.animals) if (x.hab === L.id) x.hunger = 0.9; window.__api.PED.novoPedido(s, 'doacao'); }"); await pg.wait_for_timeout(2500); await shot('inquieto')
        await ev("() => window.__game.ui.openModal('radio')"); await pg.wait_for_timeout(1500); await shot('radio')
        await ev("() => { const s = window.__game.state, I = window.__api.IMP; window.__game.ui.closeModal(); s.impr.ativo = null; for (const a of s.animals) { a.sick = false; a.surto = 0; a.passa = 0; a.inq = null; a.hunger = 0.1; } s.alerts = []; s.pedidos.lista = []; for (const h of s.habitats) { h.food = 1; h.fenceHp = 1; } s.facilities.find(f => f.type === 'banheiro').dirty = 0.6; window.__game.ui.radio.zera(); I.comecar(s, 'inspecao'); }"); await pg.wait_for_timeout(2500); await shot('fiscal_aviso')
        await ev("() => { const s = window.__game.state; s.impr.ativo.chega = s.clock.min; s.impr.ativo.ate = s.clock.min + 240; s.clock.speed = 3; }")
        for _ in range(60):
            await pg.wait_for_timeout(1000)
            if await ev("() => { const s = window.__game.state, v = s.visitors.find(x => x.esp); if (v) window.__game.controls.centerOn(v.x, v.z, 15); return (s.impr.ativo?.i || 0) >= 1; }"): break
        await pg.wait_for_timeout(400); await shot('fiscal_mapa')
        await ev("() => window.__game.ui.openModal('visita')"); await pg.wait_for_timeout(1200); await shot('visita')
        await ev("() => { const s = window.__game.state; window.__game.ui.closeModal(); window.__api.IMP.concluirVisita(s, null); }"); await pg.wait_for_timeout(1500); await shot('resultado')
        await ev("() => { window.__game.ui.openModal('relatorio'); }"); await pg.wait_for_timeout(1200); await shot('relatorio')
        await ev("() => { const s = window.__game.state, A = window.__api, u = window.__game.ui; u.closeModal(); s.impr.ativo = null; A.IMP.comecar(s, 'critico'); s.impr.ativo.fase = 'visita'; A.IMP.concluirVisita(s, null); s.clock.speed = 0; A.SOC.socialDia(s); u.tabs.social = 'jornal'; u.openModal('social'); }"); await pg.wait_for_timeout(1500); await shot('jornal')
        await ev("() => { const s = window.__game.state, A = window.__api, u = window.__game.ui; u.closeModal(); s.impr.ativo = null; s.clock.speed = 1; A.IMP.comecar(s, 'vip'); }"); await pg.wait_for_timeout(2500); await shot('vip')
        await ev("() => { const s = window.__game.state, A = window.__api, g = window.__game; const a = s.animals[0]; g.ui.radio.esconde(); A.fuga(s, a); g.controls.centerOn(a.x + 45, a.z + 30, 34); }"); await pg.wait_for_timeout(3500); await shot('fuga')
        await b.close()
asyncio.run(main())
