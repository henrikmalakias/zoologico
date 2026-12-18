# 1.8.7b no navegador (420 x 860): save da 1.8.7 aberto na 1.8.7b, pedido que abre sozinho (pausa) e o botão
# "pedido", Aceitar/Recusar, Doar na ficha, "Permitir filhotes", ficha da grávida e do filhote, filhote menor nos
# 3 perfis com e sem a Economia, sem erro no console.
# Uso: python3 tests/v187b_browser.py NOVO_URL VELHO_URL
import asyncio, sys
from playwright.async_api import async_playwright
NEW = sys.argv[1]; OLD = sys.argv[2]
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
  R.construirRapido(s, 'zebra', 30, 40); R.construirRapido(s, 'macaco', 44, 40); A.placeFacility(s, 'clinica', 38, 48); A.placeFacility(s, 'lanchonete', 44, 48);
  for (const r of ['tratador', 'faxineiro', 'seguranca', 'veterinario']) { let k = s.candidates.find(c => c.role === r); if (!k) { k = JSON.parse(JSON.stringify(s.candidates[0])); k.id = 9000 + Math.floor(Math.random() * 999); k.role = r; s.candidates.push(k); } A.hire(s, k.id, 'dia'); }
  for (const o of s.obras || []) o.ini = Date.now() - o.dur - 10; A.OB.obraTick(s, Date.now()); return true; }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS); errs = []
        # ---------- save da 1.8.7 ----------
        ctxo = await b.new_context(viewport={'width': 420, 'height': 860}); po = await ctxo.new_page()
        await po.goto(OLD); await po.wait_for_timeout(2500); await po.click('text=Vamos lá!'); await po.wait_for_timeout(400)
        velho = await po.evaluate("""() => { const g = window.__game, s = g.state, R = window.__api.RAP; s.settings.tutorial.feito = true; g.ui.tut.hide(); s.money = 5e6; s.areaLevel = 3; s.settings.fugas = false; g.setQuality('baixo');
            s.obraGratis = true; R.construirRapido(s, 'zebra', 30, 40); R.construirRapido(s, 'macaco', 44, 40); window.__api.placeFacility(s, 'lanchonete', 38, 48);
            for (const o of s.obras || []) o.ini = Date.now() - o.dur - 10; window.__api.OB.obraTick(s, Date.now());
            for (const c of s.candidates.slice(0, 4)) window.__api.hire(s, c.id, 'dia'); window.__api.sim(s, 3 * 1440); s.prog.pesq = 37;
            const o = JSON.parse(JSON.stringify(g.currentSave())); return { o, v: s.gameVersion, schema: s.schemaVersion, hab: s.habitats.length, an: s.animals.length + (s.aCaminho || []).length, eq: s.staff.length, fac: s.facilities.length, money: Math.round(s.money), posts: s.social.posts.length, pesq: Math.floor(s.prog.pesq) }; }""")
        await ctxo.close()
        ctx = await b.new_context(viewport={'width': 420, 'height': 860}, device_scale_factor=2); pg = await ctx.new_page()
        await pg.goto(NEW.replace('index.html', 'version.json'))
        await pg.evaluate("""(o) => new Promise(res => { const r = indexedDB.open('zoologico', 1); r.onupgradeneeded = () => r.result.createObjectStore('saves'); r.onsuccess = () => { const tx = r.result.transaction('saves', 'readwrite'); tx.objectStore('saves').put(o, 'slot1'); tx.oncomplete = res; }; })""", velho['o'])
        pg.on('pageerror', lambda e: errs.append('PAGEERROR: ' + str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.goto(NEW); await pg.wait_for_timeout(9000)
        await pg.evaluate("() => { const g = window.__game; g.save = async () => {}; g.ui.closeModal(); }")
        mig = await pg.evaluate("""() => { const s = window.__game.state; return { schema: s.schemaVersion, hab: s.habitats.length, an: s.animals.length + (s.aCaminho || []).length, eq: s.staff.length, fac: s.facilities.length, money: Math.round(s.money), posts: s.social.posts.length, pesq: Math.floor(s.prog.pesq), fil: s.habitats.every(h => h.filhotes === true), prox: s.pedidos.prox - Math.floor(s.clock.min / 1440) }; }""")
        print('antes', {k: v for k, v in velho.items() if k != 'o'}); print('depois', mig)
        ok(velho['schema'] == 14 and mig['schema'] == 15, 'save da 1.8.7 (14) aberto na 1.8.7b (15)')
        ok(all(mig[k] == velho[k] for k in ['hab', 'an', 'eq', 'fac', 'posts', 'pesq']) and abs(mig['money'] - velho['money']) < 2e5, 'nada se perde: recintos, animais, equipe, prédios, posts, pesquisa e dinheiro')
        ok(mig['fil'] and mig['prox'] == 2, 'save antigo: filhotes permitidos e primeiro pedido em 2 dias')
        await ctx.close()
        # ---------- jogo novo ----------
        ctx = await b.new_context(viewport={'width': 420, 'height': 860}, device_scale_factor=2); pg = await ctx.new_page()
        pg.on('pageerror', lambda e: errs.append('PAGEERROR: ' + str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.goto(NEW); await pg.wait_for_timeout(2500); await pg.click('text=Vamos lá!'); await pg.wait_for_timeout(300)
        await pg.evaluate("() => { window.__game.save = async () => {}; window.__game.setQuality('ultra'); }")
        await pg.evaluate(CENA); await espera_malhas(pg)
        # pedido chega com o jogo rodando: abre sozinho e pausa
        await pg.evaluate("() => { const s = window.__game.state; s.settings.pausaAlerta = true; s.clock.speed = 1; window.__api.PED.novoPedido(s, 'resgate'); }"); await pg.wait_for_timeout(3000)
        st = await pg.evaluate("() => ({ modal: !!document.querySelector('.fig.pedido'), speed: window.__game.state.clock.speed })")
        ok(st['modal'] and st['speed'] == 0, 'pedido abre sozinho e pausa o jogo')
        await pg.screenshot(path=OUT + 'v187b_pedido_resgate.png')
        await pg.evaluate("() => [...document.querySelectorAll('.fig.pedido button')].find(b => /Aceitar/.test(b.textContent)).click()"); await pg.wait_for_timeout(1000)
        ok(await pg.evaluate("() => window.__game.state.animals.some(a => a.resgatado && a.internado) && !document.querySelector('.fig.pedido')"), 'Aceitar o resgate: animal na clínica, janela fecha')
        # pedido não respondido: botão "pedido" no mapa
        await pg.evaluate("() => { const s = window.__game.state; window.__api.PED.novoPedido(s, 'doacao'); }"); await pg.wait_for_timeout(2500)
        await pg.evaluate("() => window.__game.ui.closeModal()"); await pg.wait_for_timeout(1500)
        ok(await pg.evaluate("() => { const b = document.querySelector('.nextalert.pedido'); return b && !b.classList.contains('hidden') && /1 pedido/.test(b.textContent); }"), 'pedido fechado sem responder: botão "1 pedido" no mapa')
        await pg.screenshot(path=OUT + 'v187b_chip.png')
        await pg.evaluate("() => document.querySelector('.nextalert.pedido').click()"); await pg.wait_for_timeout(900)
        await pg.evaluate("() => [...document.querySelectorAll('.fig.pedido button')].find(b => /Recusar/.test(b.textContent)).click()"); await pg.wait_for_timeout(900)
        ok(await pg.evaluate("() => !window.__game.state.pedidos.lista.length && document.querySelector('.nextalert.pedido').classList.contains('hidden')"), 'Recusar pelo botão: pedido some')
        # grávida, filhote e Permitir filhotes
        ids = await pg.evaluate("""() => { const s = window.__game.state, F = window.__api.FIL, z = s.animals.filter(a => a.sp === 'zebra'); z[0].sex = 'F'; z[1].sex = 'M'; F.engravidar(s, z[0], z[1]);
            z[0].gest.ate = s.clock.min / 1440 - 0.01; F.filhotesDia(s); const bb = s.animals.find(a => a.mae === z[0].id); bb.age = 0.5; F.engravidar(s, z[2].sex === 'F' ? z[2] : (z[2].sex = 'F', z[2]), z[1]); s.clock.speed = 0;
            return { f: z[2].id, b: bb.id, hab: z[0].hab }; }""")
        for nome, kind, key in [('gravida', 'animal', 'f'), ('filhote', 'animal', 'b'), ('recinto', 'hab', 'hab')]:
            await pg.evaluate("([k, id]) => window.__game.ui.select(k, id)", [kind, ids[key]]); await pg.wait_for_timeout(1500)
            await pg.screenshot(path=OUT + f'v187b_{nome}.png')
        ok(await pg.evaluate("() => /Filhotes/.test(document.querySelector('.sheet').textContent) && /Permitir filhotes/.test(document.querySelector('.sheet').textContent)"), 'ficha do recinto: cartão Filhotes com Permitir filhotes')
        await pg.evaluate("() => [...document.querySelectorAll('.fig.filhotes button')].find(b => /Ligado/.test(b.textContent)).click()"); await pg.wait_for_timeout(700)
        ok(await pg.evaluate("(h) => window.__game.state.habitats.find(x => x.id === h).filhotes === false", ids['hab']), 'Permitir filhotes desliga pelo botão')
        await pg.evaluate("(id) => window.__game.ui.select('animal', id)", ids['f']); await pg.wait_for_timeout(900)
        ok(await pg.evaluate("() => /Gestação/.test(document.querySelector('.sheet').textContent) && /Grávida/.test(document.querySelector('.sheet').textContent)"), 'ficha da grávida: pílula e barra da gestação')
        await pg.evaluate("(id) => window.__game.ui.select('animal', id)", ids['b']); await pg.wait_for_timeout(900)
        ok(await pg.evaluate("() => /Bebê/.test(document.querySelector('.sheet').textContent) && /Mãe:/.test(document.querySelector('.sheet').textContent)"), 'ficha do filhote: fase Bebê e a mãe')
        # filhote menor no desenho, 3 perfis com e sem a Economia
        for q in ['ultra', 'alto', 'baixo']:
            for eco in [False, True]:
                await pg.evaluate("([q, eco, id]) => { const g = window.__game, s = g.state, a = s.animals.find(x => x.id === id); g.ui.closeSheet(); g.setQuality(q); s.settings.economia = eco; g.applyEco(); g.controls.centerOn(a.x, a.z, 14); s.clock.speed = 1; }", [q, eco, ids['b']])
                await espera_malhas(pg); await pg.wait_for_timeout(2500)
                sc = await pg.evaluate("([b, m]) => { const W = window.__game.world; let sb = 0, sm = 0; W.scene.traverse(o => { if (o.userData?.kind === 'animal' && o.userData.id === b) sb = o.scale.x; if (o.userData?.kind === 'animal' && o.userData.id === m) sm = o.scale.x; }); return [sb, sm]; }", [ids['b'], ids['f']])
                ok(sc[0] > 0 and sc[1] > 0 and sc[0] < sc[1] * 0.75, f'perfil {q}{" + Economia" if eco else ""}: filhote desenhado menor que a mãe ({sc[0]:.2f} x {sc[1]:.2f})')
                await pg.screenshot(path=OUT + f'v187b_mapa_{q}{"_eco" if eco else ""}.png')
        # Doar pela ficha
        await pg.evaluate("(id) => { const s = window.__game.state; s.clock.speed = 0; window.__game.ui.select('animal', id); }", ids['f']); await pg.wait_for_timeout(900)
        await pg.evaluate("() => [...document.querySelectorAll('.sheet button')].find(b => /Doar/.test(b.textContent)).click()"); await pg.wait_for_timeout(700)
        await pg.evaluate("() => [...document.querySelectorAll('.confirm button, .modal button')].find(b => /Sim|Confirmar|OK|Doar/.test(b.textContent) && !/Não/.test(b.textContent))?.click()"); await pg.wait_for_timeout(900)
        ok(await pg.evaluate("(id) => !window.__game.state.animals.some(a => a.id === id) && window.__game.state.prog.doados === 1", ids['f']), 'Doar pela ficha: animal sai e conta a doação')
        reais = [e for e in errs if '404' not in e and 'favicon' not in e]
        ok(not reais, 'sem erro no console' + ('' if not reais else ': ' + ' | '.join(reais[:4])))
        await b.close()
    print(f'\n{len(fails)} falha(s)' if fails else '\ntudo OK')
asyncio.run(main())
