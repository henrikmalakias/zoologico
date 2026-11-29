# 1.8.5: capturas de cada painel redesenhado (420 x 860, como o celular), para comparar antes e depois.
# Uso: python3 tests/v185_paineis.py URL PREFIXO [perfil] [eco 0/1]
# Ex.: python3 tests/v185_paineis.py http://localhost:8765/index.html depois ultra 0
import asyncio, sys, json
from playwright.async_api import async_playwright
URL = sys.argv[1]; PRE = sys.argv[2]; Q = sys.argv[3] if len(sys.argv) > 3 else 'ultra'; ECO = (sys.argv[4] if len(sys.argv) > 4 else '0') == '1'
OUT = '/home/claude/shots/'
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
CENA = """([Q, eco]) => { const g = window.__game, s = g.state, A = window.__api, R = A.RAP; s.settings.tutorial.feito = true; try { g.ui.tut.hide(); } catch (e) {}
  s.settings.autoQualidade = false; s.money = 2.5e6; s.clock.speed = 0; s.clock.min = 10 * 60; s.areaLevel = 3; s.settings.fugas = false; s.obraGratis = false;
  g.setQuality(Q); s.settings.economia = eco; g.applyEco();
  const r1 = R.construirRapido(s, 'zebra', 14, 12); const r2 = R.construirRapido(s, 'leao', 36, 12); const r3 = R.construirRapido(s, 'macaco', 56, 12); R.construirRapido(s, 'elefante', 14, 34);
  const roles = ['tratador', 'veterinario', 'faxineiro', 'seguranca'];
  for (const r of roles) { let c = s.candidates.find(c => c.role === r); if (!c) { c = JSON.parse(JSON.stringify(s.candidates[0])); c.id = 900 + roles.indexOf(r); c.role = r; s.candidates.push(c); } A.hire(s, c.id, 'dia'); }
  const z = s.animals.find(a => a.sp === 'zebra'); if (z) { z.hunger = 0.62; z.stress = 0.2; }
  const p = s.staff[0]; if (p) { p.pedido = { valor: Math.round(p.salary * 1.2), desde: s.clock.min }; p.sat = 0.42; }
  window.__ids = { zebra: z?.id, leao: s.animals.find(a => a.sp === 'leao')?.id, hab: r1.hab?.id, habLeao: r2.hab?.id, staff: s.staff.map(x => x.id) };
  return window.__ids; }"""
async def snap(pg, nome):
    await pg.wait_for_timeout(400)
    for _ in range(90):
        if await pg.evaluate("() => !window.__retratos || window.__retratos.pendentes() === 0"): break
        await pg.wait_for_timeout(1000)
    await pg.wait_for_timeout(500); await pg.screenshot(path=f'{OUT}{PRE}_{nome}.png')
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS); errs = []
        ctx = await b.new_context(viewport={'width': 420, 'height': 860}, device_scale_factor=2); pg = await ctx.new_page()
        pg.on('pageerror', lambda e: errs.append('PAGEERROR: ' + str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.goto(URL); await pg.wait_for_timeout(2500)
        await snap(pg, '00_abertura')
        await pg.click('text=Vamos lá!'); await pg.wait_for_timeout(300)
        ids = await pg.evaluate(CENA, [Q, ECO])
        # espera as malhas e os retratos
        for _ in range(240):
            await pg.wait_for_timeout(1000)
            st = await pg.evaluate("() => { const L = window.__api.library(); const R = window.__retratos; return [L.loading, R ? R.pendentes() : 0]; }")
            if st[0] == 0 and st[1] == 0: break
        await pg.evaluate("() => { const g = window.__game; g.state.clock.speed = 0; for (const o of g.state.obras || []) o.fim = Date.now() - 1; }")
        await pg.wait_for_timeout(2500)
        await pg.evaluate("() => { const g = window.__game, s = g.state, a = s.animals.find(a => a.id === window.__ids.zebra); g.controls.centerOn(a.x, a.z, 22); g.ui.select('animal', a.id); }")
        await snap(pg, '01_ficha_animal')
        await pg.evaluate("() => { const g = window.__game, s = g.state, a = s.animals.find(a => a.id === window.__ids.leao); g.controls.centerOn(a.x, a.z, 22); g.ui.select('animal', a.id); }")
        await snap(pg, '01b_ficha_leao')
        await pg.evaluate("() => { const g = window.__game; g.ui.select('hab', window.__ids.hab); }")
        await snap(pg, '02_ficha_recinto')
        await pg.evaluate("() => { const sh = document.querySelector('.sheet'); sh.scrollTop = 9999; }")
        await snap(pg, '02b_ficha_recinto_fim')
        await pg.evaluate("() => { const g = window.__game; g.ui.closeSheet(); g.ui.openModal('equipe', 'func'); }")
        await snap(pg, '03_equipe')
        await pg.evaluate("() => { const m = document.querySelector('.modal'); m.scrollTop = 9999; }")
        await snap(pg, '03b_equipe_fim')
        await pg.evaluate("() => { const g = window.__game; g.ui.openModal('equipe', 'cv'); }")
        await snap(pg, '04_curriculos')
        await pg.evaluate("() => { const g = window.__game; g.ui.openModal('equipe', 'sub'); }")
        await snap(pg, '04b_subgerente')
        await pg.evaluate("() => { const g = window.__game; g.ui.closeModal(); g.ui.select('staff', window.__ids.staff[0]); }")
        await snap(pg, '05_ficha_funcionario')
        await pg.evaluate("() => { const g = window.__game; g.ui.closeSheet(); g.ui.openModal('gerencia', 'geral'); }")
        await snap(pg, '06_gerencia')
        await pg.evaluate("() => { const g = window.__game; g.ui.openModal('gerencia', 'fin'); }")
        await snap(pg, '07_financas')
        await pg.evaluate("() => { const g = window.__game; g.ui.openModal('gerencia', 'ani'); }")
        await snap(pg, '08_animais')
        await pg.evaluate("() => { const g = window.__game; g.ui.openModal('gerencia', 'hab'); }")
        await snap(pg, '08b_habitats')
        await pg.evaluate("() => { const g = window.__game; g.ui.zpSel = 'leao'; g.ui.openModal('gerencia', 'zoo'); }")
        await snap(pg, '09_zoopedia')
        await pg.evaluate("() => { const g = window.__game; g.ui.openModal('gerencia', 'area'); }")
        await snap(pg, '09b_areas')
        await pg.evaluate("() => { const g = window.__game; g.ui.openModal('metas'); }")
        await snap(pg, '10_metas')
        for t in ['cfg', 'save', 'dlc', 'news', 'ajuda']:
            await pg.evaluate("(t) => { const g = window.__game; g.ui.openModal('menu', t); }", t)
            await snap(pg, '11_menu_' + t)
        await pg.evaluate("() => { const g = window.__game, s = g.state; g.ui.showReport({ minutos: 380, dinheiro: 4120, alertas: 1, curriculos: 2, eventos: s.log.slice(-6).concat([{ msg: 'Leão comeu bem e foi dormir na toca.', t: s.clock.min, kind: 'bom' }]) }, '📰 Enquanto você esteve fora'); }")
        await snap(pg, '12_relatorio')
        await pg.evaluate("() => { const g = window.__game; g.ui.closeModal(); g.ui.toast('Comedouro da zebra está acabando.', 'ruim'); g.ui.toast('Meta concluída: Primeiro recinto!', 'bom'); }")
        await snap(pg, '13_avisos')
        # estados vazios: jogo novo sem nada
        await pg.evaluate("() => { const g = window.__game, s = g.state; s.staff.splice(0); s.candidates.splice(0); s.managers.splice(0); s.animals.splice(0); g.ui.openModal('equipe', 'func'); }")
        await snap(pg, '14_vazio_equipe')
        await pg.evaluate("() => { const g = window.__game; g.ui.openModal('equipe', 'cv'); }")
        await snap(pg, '14b_vazio_curriculos')
        await pg.evaluate("() => { const g = window.__game; g.ui.openModal('gerencia', 'ani'); }")
        await snap(pg, '14c_vazio_animais')
        # retratos das 10 espécies e dos 4 funcionários (se a versão tiver)
        tem = await pg.evaluate("() => !!window.__retratos")
        if tem:
            await pg.evaluate("""() => new Promise(async res => { const R = window.__retratos, g = window.__game, C = window.__api.content ? null : null;
              const sps = ['leao','zebra','elefante','girafa','macaco','hipopotamo','rinoceronte','gorila','tartaruga','flamingo'];
              const box = document.createElement('div'); box.id = 'galeria'; box.style.cssText = 'position:fixed;inset:0;z-index:99;background:#f7eed6;display:flex;flex-wrap:wrap;gap:8px;padding:12px;align-content:flex-start;overflow:auto';
              for (const sp of sps) R.url(g.state, sp, 'F'); R.url(g.state, 'leao', 'M'); R.url(g.state, 'gorila', 'M');
              for (let i = 0; i < 120 && R.pendentes(); i++) await new Promise(r => setTimeout(r, 1000));
              for (const sp of sps) box.append(R.elemento(g.state, sp, 'F', 96));
              for (const sp of ['leao','gorila']) box.append(R.elemento(g.state, sp, 'M', 96));
              const roles = ['tratador','veterinario','faxineiro','seguranca','subgerente'];
              const humores = [0.9, 0.6, 0.35, 0.15];
              roles.forEach((r, i) => box.append(R.avatarEl({ id: i + 3, role: r, name: 'Teste', sat: humores[i % 4], energy: 0.8, xp: i * 40, nivel: i % 4 }, 88)));
              document.body.append(box); setTimeout(res, 2500); })""")
            await snap(pg, '15_retratos')
        print(json.dumps(ids), 'erros', errs[:8]); await b.close()
asyncio.run(main())
