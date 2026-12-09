# 1.8.7: gastos novos e progressão no navegador (420 x 860): save da 1.8.6 aberto na 1.8.7, Metas com as abas
# Metas/Espécies/Pesquisa, liberar espécie, pesquisar, cadeado na construção rápida, reforma com tapume nos 3 perfis
# com e sem a Economia, Finanças e fechamento do mês, sem erro no console.
# Uso: python3 tests/v187_browser.py NOVO_URL [VELHO_URL]
import asyncio, sys
from playwright.async_api import async_playwright
NEW = sys.argv[1]; OLD = sys.argv[2] if len(sys.argv) > 2 else None
OUT = '/home/claude/shots/'
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
fails = []
def ok(c, m):
    print(('ok - ' if c else 'FALHOU: ') + m)
    if not c: fails.append(m)
async def espera_malhas(pg):
    for _ in range(200):
        if await pg.evaluate("() => window.__api.library().loading === 0"): break
        await pg.wait_for_timeout(1000)
CENA = """() => { const g = window.__game, s = g.state, A = window.__api, R = A.RAP; s.settings.tutorial.feito = true; try { g.ui.tut.hide(); } catch (e) {}
  s.settings.autoQualidade = false; s.money = 3e5; s.clock.min = 9 * 60; s.areaLevel = 2; s.settings.fugas = false; s.obraGratis = true;
  const a = R.construirRapido(s, 'zebra', 30, 40), b = R.construirRapido(s, 'macaco', 44, 40), c = R.construirRapido(s, 'leao', 16, 40);
  A.placeFacility(s, 'lanchonete', 38, 48); A.placeFacility(s, 'banheiro', 31, 47);
  for (const r of ['tratador', 'faxineiro', 'seguranca', 'veterinario']) { let k = s.candidates.find(c => c.role === r); if (!k) { k = JSON.parse(JSON.stringify(s.candidates[0])); k.id = 9000 + Math.floor(Math.random() * 999); k.role = r; s.candidates.push(k); } A.hire(s, k.id, 'dia'); }
  for (const o of s.obras || []) o.ini = Date.now() - o.dur - 10; return { zebra: a.ok, macaco: b.ok, leao: c.ok }; }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS); errs = []
        # ---------- save da 1.8.6 ----------
        if OLD:
            ctxo = await b.new_context(viewport={'width': 420, 'height': 860}); po = await ctxo.new_page()
            await po.goto(OLD); await po.wait_for_timeout(2500); await po.click('text=Vamos lá!'); await po.wait_for_timeout(400)
            velho = await po.evaluate("""() => { const g = window.__game, s = g.state, R = window.__api.RAP; s.settings.tutorial.feito = true; g.ui.tut.hide(); s.money = 5e6; s.areaLevel = 3; s.settings.fugas = false; s.obraGratis = false; g.setQuality('baixo');
                R.construirRapido(s, 'zebra', 14, 10); R.construirRapido(s, 'leao', 34, 10); R.construirRapido(s, 'elefante', 54, 10); window.__api.placeFacility(s, 'lanchonete', 38, 38); window.__api.placeFacility(s, 'banheiro', 32, 38); for (const o of s.obras || []) o.ini = Date.now() - o.dur - 10; window.__api.OB.obraTick(s, Date.now());
                for (const c of s.candidates.slice(0, 4)) window.__api.hire(s, c.id, 'dia'); window.__api.sim(s, 2 * 1440);
                const o = JSON.parse(JSON.stringify(g.currentSave())); return { o, v: s.gameVersion, schema: s.schemaVersion, hab: s.habitats.length, an: s.animals.length + (s.aCaminho || []).length, eq: s.staff.length, fac: s.facilities.length, obras: s.obras.length, money: Math.round(s.money), posts: s.social.posts.length }; }""")
            await ctxo.close()
            ctx = await b.new_context(viewport={'width': 420, 'height': 860}, device_scale_factor=2); pg = await ctx.new_page()
            await pg.goto(NEW.replace('index.html', 'version.json'))
            await pg.evaluate("""(o) => new Promise(res => { const r = indexedDB.open('zoologico', 1); r.onupgradeneeded = () => r.result.createObjectStore('saves'); r.onsuccess = () => { const tx = r.result.transaction('saves', 'readwrite'); tx.objectStore('saves').put(o, 'slot1'); tx.oncomplete = res; }; })""", velho['o'])
            pg.on('pageerror', lambda e: errs.append('PAGEERROR: ' + str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            await pg.goto(NEW); await pg.wait_for_timeout(9000)
            await pg.evaluate("() => { const g = window.__game; g.save = async () => {}; g.ui.closeModal(); }")
            mig = await pg.evaluate("""() => { const s = window.__game.state, A = window.__api; return { schema: s.schemaVersion, hab: s.habitats.length, an: s.animals.length + (s.aCaminho || []).length, eq: s.staff.length, fac: s.facilities.length, obras: s.obras.length, money: Math.round(s.money), posts: s.social.posts.length,
                lib: ['zebra', 'leao', 'elefante'].every(sp => !!s.prog.lib[sp] || ['zebra'].includes(sp)), gorila: !s.prog.lib.gorila, cond: s.facilities.filter(f => f.cond != null).map(f => f.cond) }; }""")
            print('antes', {k: v for k, v in velho.items() if k != 'o'}); print('depois', mig)
            ok(velho['schema'] == 13 and mig['schema'] == 14, 'save da 1.8.6 (13) aberto na 1.8.7 (14)')
            ok(all(mig[k] == velho[k] for k in ['hab', 'an', 'eq', 'fac', 'obras', 'posts']) and abs(mig['money'] - velho['money']) < 2e5, 'nada se perde: recintos, animais, equipe, prédios, obras, posts e dinheiro')
            ok(mig['lib'] and mig['gorila'] and mig['cond'] and all(abs(c - 0.85) < 0.05 for c in mig['cond']), 'save antigo: leão e elefante continuam liberados, gorila trancado, prédios a 85%')
            await pg.evaluate("() => window.__game.ui.openModal('metas', 'esp')"); await pg.wait_for_timeout(2500)
            await pg.screenshot(path=OUT + 'v187_save_especies.png')
            ok(await pg.evaluate("() => document.querySelectorAll('.fig.esp').length") >= 2, 'Metas > Espécies abre no save antigo')
            await ctx.close()
        # ---------- jogo novo ----------
        ctx = await b.new_context(viewport={'width': 420, 'height': 860}, device_scale_factor=2); pg = await ctx.new_page()
        pg.on('pageerror', lambda e: errs.append('PAGEERROR: ' + str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.goto(NEW); await pg.wait_for_timeout(2500); await pg.click('text=Vamos lá!'); await pg.wait_for_timeout(300)
        await pg.evaluate("() => { window.__game.save = async () => {}; window.__game.setQuality('ultra'); }")
        r = await pg.evaluate(CENA); print('cena', r)
        ok(r['zebra'] and r['macaco'] and not r['leao'], 'zoo novo: zebra e macaco constroem, leão trancado')
        await espera_malhas(pg)
        # cadeado na construção rápida
        await pg.evaluate("() => { const u = window.__game.ui; u.cat = 'habitat'; u.opts.habMode = 'rapido'; u.opts.qsp = 'gorila'; u.toggleBuild(true); }"); await pg.wait_for_timeout(1200)
        await pg.screenshot(path=OUT + 'v187_rapido_trancado.png')
        ok(await pg.evaluate("() => document.querySelectorAll('.drawer .lockret.on, .lockret.on').length") >= 5 and await pg.evaluate("() => !!document.querySelector('.lockbox')"), 'construção rápida: 5 espécies com cadeado e quadro "como liberar"')
        await pg.evaluate("() => [...document.querySelectorAll('.lockbox button')][0].click()"); await pg.wait_for_timeout(1200)
        ok(await pg.evaluate("() => !!document.querySelector('.fig.esp')"), 'botão "Ver em Metas" abre Metas > Espécies')
        # liberar o leão pela tela
        await pg.evaluate("() => { const s = window.__game.state; s.stats.rep.total = 0.5; window.__game.ui.renderModal(); }"); await pg.wait_for_timeout(1800)
        await pg.screenshot(path=OUT + 'v187_especies_pronta.png')
        await pg.evaluate("() => [...document.querySelectorAll('.fig.esp.pronta button')][0]?.click()"); await pg.wait_for_timeout(900)
        ok(await pg.evaluate("() => !!window.__game.state.prog.lib.leao"), 'tocar em Liberar libera o leão (com a licença)')
        # pesquisa
        await pg.evaluate("() => { const s = window.__game.state, u = window.__game.ui; s.prog.pesq = 60; u.tabs.metas = 'pesq'; u.renderModal(); }"); await pg.wait_for_timeout(900)
        await pg.evaluate("() => [...document.querySelectorAll('.fig.proj button')][0]?.click()"); await pg.wait_for_timeout(700)
        await pg.screenshot(path=OUT + 'v187_pesquisa.png')
        ok(await pg.evaluate("() => !!window.__game.state.prog.proj.racao && window.__game.state.prog.pesq === 40"), 'Pesquisa: projeto feito pelo botão')
        # desafios
        await pg.evaluate("() => { const s = window.__game.state, u = window.__game.ui; for (const k of Object.keys(window.__api.METAS || {})) {} u.tabs.metas = 'metas'; u.renderModal(); }"); await pg.wait_for_timeout(700)
        await pg.screenshot(path=OUT + 'v187_metas.png')
        # Finanças e fechamento do mês
        await pg.evaluate("() => { const g = window.__game, s = g.state; g.ui.closeModal(); window.__api.sim(s, 31 * 1440); window.__api.seedCrowd(s); s.clock.speed = 0; }"); await pg.wait_for_timeout(4000)
        ok(await pg.evaluate("() => !!document.querySelector('.modal') && /Fechamento do mês/.test(document.querySelector('.modal').textContent)"), 'fechamento do mês abre sozinho')
        await pg.screenshot(path=OUT + 'v187_fechamento.png')
        ok(await pg.evaluate("() => /Impostos/.test(document.querySelector('.modal').textContent) && /Manutenção do parque/.test(document.querySelector('.modal').textContent) && /Encargos/.test(document.querySelector('.modal').textContent)"), 'fechamento mostra encargos, manutenção do parque e impostos')
        await pg.evaluate("() => { const u = window.__game.ui; u.closeModal(); u.openModal('gerencia', 'fin'); }"); await pg.wait_for_timeout(900)
        await pg.screenshot(path=OUT + 'v187_financas.png')
        ok(await pg.evaluate("() => /Impostos até agora/.test(document.querySelector('.modal').textContent)"), 'Finanças mostra impostos até agora e os gastos novos')
        await pg.evaluate("() => window.__game.ui.closeModal()")
        # reforma: tapume nos 3 perfis, com e sem a Economia
        await pg.evaluate("() => { const s = window.__game.state, f = s.facilities.find(f => f.type === 'lanchonete'); f.cond = 0.3; s.money += 1e5; window.__game.ui.select('fac', f.id); }"); await pg.wait_for_timeout(900)
        await pg.screenshot(path=OUT + 'v187_predio_velho.png')
        await pg.evaluate("() => [...document.querySelectorAll('.sheet button')].find(b => /Reformar/.test(b.textContent))?.click()"); await pg.wait_for_timeout(1200)
        st = await pg.evaluate("() => { const s = window.__game.state, f = s.facilities.find(f => f.type === 'lanchonete'); return { ref: !!f.reforma, obra: s.obras.some(o => o.tipo === 'reforma') }; }")
        ok(st['ref'] and st['obra'], 'botão Reformar começa a obra')
        ok(await pg.evaluate("() => /Reforma em andamento/.test(document.querySelector('.sheet').textContent)"), 'ficha do prédio mostra a reforma em andamento')
        for q in ['ultra', 'alto', 'baixo']:
            for eco in [False, True]:
                await pg.evaluate("([q, eco]) => { const g = window.__game, s = g.state, f = s.facilities.find(f => f.type === 'lanchonete'); g.setQuality(q); s.settings.economia = eco; g.applyEco(); const c = window.__api.tileToWorld(f.tx, f.ty); g.controls.centerOn(c.x, c.z, 22); s.clock.speed = 1; }", [q, eco])
                await espera_malhas(pg); await pg.wait_for_timeout(2500)
                n = await pg.evaluate("() => { let n = 0; window.__game.world.scene.traverse(o => { if (o.userData?.kind === 'obra') n++; }); return n; }")
                ok(n >= 1, f'perfil {q}{" + Economia" if eco else ""}: tapume da reforma desenhado')
                await pg.screenshot(path=OUT + f'v187_reforma_{q}{"_eco" if eco else ""}.png')
        await pg.evaluate("() => { const s = window.__game.state; for (const o of s.obras) o.ini = Date.now() - o.dur - 10; }"); await pg.wait_for_timeout(3500)
        ok(await pg.evaluate("() => { const f = window.__game.state.facilities.find(f => f.type === 'lanchonete'); return f.cond === 1 && !f.reforma; }"), 'reforma termina: prédio novinho')
        fps = await pg.evaluate("() => new Promise(res => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else res(n / 3); }; requestAnimationFrame(f); })")
        print('quadros por segundo (swiftshader, só referência):', round(fps, 1))
        reais = [e for e in errs if '404' not in e and 'favicon' not in e]
        ok(not reais, 'sem erro no console' + ('' if not reais else ': ' + ' | '.join(reais[:4])))
        await b.close()
    print(f'\n{len(fails)} falha(s)' if fails else '\ntudo OK')
asyncio.run(main())
