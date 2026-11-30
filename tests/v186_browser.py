# 1.8.6: rede social, jornal, nota online, emojis (de perto e no AO VIVO), filas, conversa visitante–funcionário,
# nos 3 perfis do gráfico, com e sem a Economia, e um save da 1.8.5 aberto na 1.8.6.
# Uso: python3 tests/v186_browser.py NOVO_URL [VELHO_URL]   (ex.: http://localhost:8765/index.html http://localhost:8764/index.html)
import asyncio, sys, json
from playwright.async_api import async_playwright
NEW = sys.argv[1]; OLD = sys.argv[2] if len(sys.argv) > 2 else None
OUT = '/home/claude/shots/'
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
fails = []
def ok(c, m):
    print(('ok - ' if c else 'FALHOU: ') + m)
    if not c: fails.append(m)
CENA = """(Q) => { const g = window.__game, s = g.state, A = window.__api, R = A.RAP; s.settings.tutorial.feito = true; try { g.ui.tut.hide(); } catch (e) {}
  s.settings.autoQualidade = false; g.setQuality(Q); s.money = 3e6; s.clock.min = 9 * 60; s.areaLevel = 3; s.settings.fugas = false; s.obraGratis = true;
  R.construirRapido(s, 'zebra', 30, 40); R.construirRapido(s, 'macaco', 44, 40); R.construirRapido(s, 'elefante', 30, 24); R.construirRapido(s, 'leao', 16, 40);
  A.placeFacility(s, 'lanchonete', 38, 48); A.placeFacility(s, 'banheiro', 31, 47);
  for (const r of ['tratador', 'faxineiro', 'seguranca', 'veterinario', 'tratador', 'faxineiro']) { let c = s.candidates.find(c => c.role === r); if (!c) { c = JSON.parse(JSON.stringify(s.candidates[0])); c.id = 9000 + Math.floor(Math.random() * 999); c.role = r; s.candidates.push(c); } A.hire(s, c.id, 'dia'); }
  for (const o of s.obras || []) o.fim = Date.now() - 1; s.stats.rep.total = 0.75; return true; }"""
async def espera_malhas(pg):
    for _ in range(200):
        if await pg.evaluate("() => window.__api.library().loading === 0"): break
        await pg.wait_for_timeout(1000)
async def nemo(pg): return await pg.evaluate("() => [...document.querySelectorAll('.emo')].filter(e => e.style.display !== 'none').length")
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS); errs = []
        # ---------- save da 1.8.5 ----------
        if OLD:
            ctxo = await b.new_context(viewport={'width': 420, 'height': 860}); po = await ctxo.new_page()
            await po.goto(OLD); await po.wait_for_timeout(2500); await po.click('text=Vamos lá!'); await po.wait_for_timeout(400)
            velho = await po.evaluate("""() => { const g = window.__game, s = g.state, R = window.__api.RAP; s.settings.tutorial.feito = true; g.ui.tut.hide(); s.money = 5e6; s.areaLevel = 3; s.settings.fugas = false; s.obraGratis = false; g.setQuality('baixo');
                R.construirRapido(s, 'zebra', 14, 10); R.construirRapido(s, 'macaco', 34, 10); R.construirRapido(s, 'leao', 54, 10);
                for (const c of s.candidates.slice(0, 4)) window.__api.hire(s, c.id, 'dia'); s.staff[0].pedido = { valor: 200, desde: s.clock.min };
                const o = JSON.parse(JSON.stringify(g.currentSave())); return { o, v: s.gameVersion, schema: s.schemaVersion, hab: s.habitats.length, an: s.animals.length + (s.aCaminho || []).length, eq: s.staff.length, obras: s.obras.length, money: Math.round(s.money), ped: s.staff[0].pedido?.valor }; }""")
            await ctxo.close()
            ctx = await b.new_context(viewport={'width': 420, 'height': 860}, device_scale_factor=2); pg = await ctx.new_page()
            await pg.goto(NEW.replace('index.html', 'version.json'))
            await pg.evaluate("""(o) => new Promise(res => { const r = indexedDB.open('zoologico', 1); r.onupgradeneeded = () => r.result.createObjectStore('saves'); r.onsuccess = () => { const tx = r.result.transaction('saves', 'readwrite'); tx.objectStore('saves').put(o, 'slot1'); tx.oncomplete = res; }; })""", velho['o'])
            pg.on('pageerror', lambda e: errs.append('PAGEERROR: ' + str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            await pg.goto(NEW); await pg.wait_for_timeout(9000)
            await pg.evaluate("() => { const g = window.__game; g.save = async () => {}; g.ui.closeModal(); }")
            mig = await pg.evaluate("() => { const s = window.__game.state; return { schema: s.schemaVersion, hab: s.habitats.length, an: s.animals.length + (s.aCaminho || []).length, eq: s.staff.length, obras: s.obras.length, money: Math.round(s.money), ped: s.staff[0]?.pedido?.valor, social: !!s.social && Array.isArray(s.social.posts), jeito: s.animals.every(a => !!a.jeito) }; }")
            print('antes', {k: v for k, v in velho.items() if k != 'o'}); print('depois', mig)
            ok(velho['schema'] == 12 and mig['schema'] == 13, 'save da 1.8.5 (12) aberto na 1.8.6 (13)')
            ok(all(mig[k] == velho[k] for k in ['hab', 'an', 'eq', 'obras', 'ped']) and abs(mig['money'] - velho['money']) < 2e5, 'nada se perde: recintos, animais, equipe, obras, pedido de aumento e dinheiro')
            ok(mig['social'] and mig['jeito'], 'save antigo ganha a rede social e o jeito de cada animal')
            await pg.evaluate("() => window.__game.ui.openSocial()"); await pg.wait_for_timeout(1500)
            await pg.screenshot(path=OUT + 'v186_save_social.png')
            ok(await pg.evaluate("() => !!document.querySelector('.modal.m-cel .cel')"), 'rede social abre no save antigo')
            await ctx.close()
        # ---------- jogo novo: cena completa ----------
        ctx = await b.new_context(viewport={'width': 420, 'height': 860}, device_scale_factor=2); pg = await ctx.new_page()
        pg.on('pageerror', lambda e: errs.append('PAGEERROR: ' + str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.goto(NEW); await pg.wait_for_timeout(2500); await pg.click('text=Vamos lá!'); await pg.wait_for_timeout(300)
        await pg.evaluate("() => { const g = window.__game; g.save = async () => {}; }")
        await pg.evaluate(CENA, 'ultra'); await espera_malhas(pg)
        # um dia inteiro de jogo (posts, nota e jornal), depois de volta às 10h
        await pg.evaluate("() => { const s = window.__game.state; window.__api.sim(s, 2 * 1440 + 60); window.__api.seedCrowd(s); s.clock.speed = 3; }")
        st = await pg.evaluate("() => { const S = window.__game.state.social; return { posts: S.posts.length, ed: S.jornal.length, nota: S.nota, hist: S.hist.length }; }")
        print('social', st)
        ok(st['posts'] >= 3 and st['ed'] >= 2 and st['hist'] >= 2, 'dois dias de jogo: posts, nota online e jornal')
        await pg.wait_for_timeout(15000)
        badge = await pg.evaluate("() => document.querySelector('.bar button:nth-child(3) .badge')?.textContent || ''")
        ok(badge != '', f'botão Social na barra com contador ({badge})')
        await pg.screenshot(path=OUT + 'v186_hud.png')
        # rede social, nota e jornal
        await pg.evaluate("() => { window.__game.state.clock.speed = 0; window.__game.ui.openSocial('posts'); }"); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=OUT + 'v186_posts.png')
        ok(await pg.evaluate("() => document.querySelectorAll('.cel .post').length") >= 3, 'celular mostra os posts')
        ok(await pg.evaluate("() => !document.querySelector('.bar button:nth-child(3) .badge')"), 'contador zera ao abrir os posts (e o jornal)') if False else None
        await pg.evaluate("() => { const u = window.__game.ui; u.tabs.social = 'nota'; u.renderModal(); }"); await pg.wait_for_timeout(700)
        await pg.screenshot(path=OUT + 'v186_nota.png')
        ok(await pg.evaluate("() => !!document.querySelector('.cel .nota-grande') && !!document.querySelector('.cel .barras')"), 'aba Nota com a nota grande e os últimos dias')
        await pg.evaluate("() => { const u = window.__game.ui; u.tabs.social = 'jornal'; u.marcarSocial(); u.renderModal(); }"); await pg.wait_for_timeout(1200)
        await pg.screenshot(path=OUT + 'v186_jornal.png')
        ok(await pg.evaluate("() => !!document.querySelector('.modal.m-jornal .jornal h2')"), 'jornal de papel abre pelo celular')
        await pg.evaluate("() => { const u = window.__game.ui; u.closeModal(); }"); await pg.wait_for_timeout(1200)
        ok(await pg.evaluate("() => !document.querySelector('.bar button:nth-child(3) .badge')"), 'contador zera depois de ver posts e jornal')
        await pg.evaluate("() => window.__game.ui.openModal('gerencia', 'jornal')"); await pg.wait_for_timeout(900)
        await pg.screenshot(path=OUT + 'v186_ger_jornal.png')
        ok(await pg.evaluate("() => !!document.querySelector('.modal .jornal .mast')"), 'jornal também na Gerência')
        await pg.evaluate("() => window.__game.ui.closeModal()")
        # filas: todo mundo com fome ao mesmo tempo
        await pg.evaluate("() => { const s = window.__game.state; for (const v of s.visitors) { v.hunger = 0.95; v.goal = null; v.route = []; v.useT = 0; } s.clock.speed = 3; }")
        maxq = 0
        for _ in range(70):
            await pg.wait_for_timeout(1000); maxq = max(maxq, await pg.evaluate("() => window.__game.state.visitors.filter(v => v.fila).length"))
            if maxq >= 3: break
        ok(maxq >= 3, f'fila de verdade na lanchonete ({maxq} esperando)')
        await pg.evaluate("() => { const g = window.__game, s = g.state, f = s.facilities.find(f => f.type === 'lanchonete'); const p = window.__api.tileToWorld ? window.__api.tileToWorld(f.tx, f.ty) : { x: (f.tx - 36) * 2 + 1, z: (f.ty - 36) * 2 + 1 }; g.controls.centerOn(p.x, p.z, 16); s.clock.speed = 1; }")
        await pg.wait_for_timeout(2500)
        await pg.screenshot(path=OUT + 'v186_fila.png')
        # conversa: põe um visitante com queixa ao lado de um funcionário livre
        conv = await pg.evaluate("""async () => { const s = window.__game.state; const r0 = s.social.dia.recl + s.social.dia.elogios;
            for (let k = 0; k < 30; k++) { const st = s.staff.find(x => !x.fora && !x.veh && !x.inHab && !(x._papo > 0) && !(x.task && x.task.phase === 'work'));
              const v = s.visitors.find(v => !v.fila && !v.serv && !v.rua && !v.panic && !v.leaving);
              if (st && v) { v.x = st.x + 1; v.z = st.z; v.queixa = 'sujeira'; v.falou = false; v.route = [{ x: st.x + 1.2, z: st.z + 0.3 }]; v._chk = 0; v.olha = 0; st._papoAte = 0; }
              await new Promise(r => setTimeout(r, 250)); if (s.social.dia.recl + s.social.dia.elogios > r0) return true; }
            return false; }""")
        ok(conv, 'visitante reclama/elogia com um funcionário')
        # emojis: de perto aparecem, de longe somem, desligados em Configurações
        await pg.evaluate("() => { const g = window.__game, s = g.state; const v = s.visitors.find(v => !v.rua) || s.visitors[0]; g.controls.centerOn(v.x, v.z, 18); for (const x of s.visitors.slice(0, 20)) x._emo = { k: 'encantado', t: 30 }; }")
        await pg.wait_for_timeout(1500)
        n1 = await nemo(pg); await pg.screenshot(path=OUT + 'v186_emojis_perto.png')
        ok(n1 >= 1, f'emojis de perto ({n1})')
        await pg.evaluate("() => { const g = window.__game; g.controls.centerOn(0, 0, 120); }"); await pg.wait_for_timeout(3500)
        ok(await nemo(pg) == 0, 'emojis somem ao afastar a câmera')
        # perfis × Economia
        for q in ['ultra', 'alto', 'baixo']:
            for eco in [False, True]:
                await pg.evaluate("([q, eco]) => { const g = window.__game, s = g.state; g.setQuality(q); s.settings.economia = eco; g.applyEco(); const v = s.visitors.find(v => !v.rua) || s.visitors[0]; g.controls.centerOn(v.x, v.z, 18); for (const x of s.visitors) x._emo = { k: 'feliz', t: 30 }; for (const x of s.staff) x._emo = { k: 'orgulhoso', t: 30 }; }", [q, eco])
                await espera_malhas(pg); await pg.wait_for_timeout(3500)
                n = await nemo(pg); lim = {'ultra': 16, 'alto': 10, 'baixo': 6}[q]
                ok(1 <= n <= lim, f'perfil {q}{" + Economia" if eco else ""}: {n} emojis (máximo {lim})')
                anim = await pg.evaluate("() => { const e = document.querySelector('.emo'); return e ? getComputedStyle(e.querySelector('.ic')).animationName : 'none'; }")
                if eco: ok(anim == 'none', f'perfil {q} + Economia: emoji sem animação')
                await pg.screenshot(path=OUT + f'v186_emojis_{q}{"_eco" if eco else ""}.png')
        await pg.evaluate("() => { const g = window.__game, s = g.state; g.setQuality('ultra'); s.settings.economia = false; g.applyEco(); }")
        # AO VIVO: sempre (dentro de ~26 m)
        await pg.evaluate("() => { const g = window.__game, s = g.state; g.toggleLive(); for (const x of s.visitors) x._emo = { k: 'risada', t: 30 }; }")
        await pg.wait_for_timeout(3000)
        nl = await nemo(pg); await pg.screenshot(path=OUT + 'v186_aovivo.png')
        ok(nl >= 1, f'emojis no AO VIVO ({nl})')
        await pg.evaluate("() => { const s = window.__game.state; s.settings.emojis = false; }"); await pg.wait_for_timeout(800)
        ok(await nemo(pg) == 0, 'desligado em Configurações: nenhum emoji')
        await pg.evaluate("() => { const g = window.__game, s = g.state; s.settings.emojis = true; g.toggleLive(); g.ui.openModal('menu', 'cfg'); }"); await pg.wait_for_timeout(800)
        ok(await pg.evaluate("() => [...document.querySelectorAll('.cfg b')].some(b => /Emojis/.test(b.textContent))"), 'opção "Emojis dos personagens" em Configurações')
        await pg.evaluate("() => { const m = document.querySelector('.modal'); const b = [...m.querySelectorAll('.cfg b')].find(b => /Emojis/.test(b.textContent)); b.scrollIntoView(); }"); await pg.wait_for_timeout(400)
        await pg.screenshot(path=OUT + 'v186_config.png')
        # ficha do animal com o jeito
        await pg.evaluate("() => { const g = window.__game, s = g.state; g.ui.closeModal(); const a = s.animals.find(a => a.sp === 'macaco') || s.animals[0]; g.controls.centerOn(a.x, a.z, 22); g.ui.select('animal', a.id); }")
        for _ in range(70):
            if await pg.evaluate("() => window.__retratos.pendentes() === 0"): break
            await pg.wait_for_timeout(1000)
        await pg.wait_for_timeout(600); await pg.screenshot(path=OUT + 'v186_ficha_jeito.png')
        ok(await pg.evaluate("() => [...document.querySelectorAll('.sheet .pill')].some(p => /Brincalhão|Curioso|Tímido|Preguiçoso|Comilão/.test(p.textContent))"), 'ficha do animal mostra o jeito')
        reais = [e for e in errs if '404' not in e and 'favicon' not in e]
        ok(not reais, 'sem erro no console' + (': ' + ' | '.join(reais[:5]) if reais else ''))
        await b.close()
    print(f"\n{'TUDO OK' if not fails else str(len(fails)) + ' FALHARAM'}")
    sys.exit(1 if fails else 0)
asyncio.run(main())
