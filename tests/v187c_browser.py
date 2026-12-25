# 1.8.7c no navegador (420 x 860): save da 1.8.7b aberto na 1.8.7c sem perder nada; rádio nos 3 perfis com e sem Economia
# (o jogo não pausa; o tempo para só com a mensagem aberta e volta sozinho), Quarentena, animal inquieto, seta da fuga,
# fiscal andando no mapa, relatório, VIP, crítico, AO VIVO, painel aberto, save no meio da visita, sem erro no console.
# Uso: python3 tests/v187c_browser.py NOVO_URL VELHO_URL
import asyncio, sys
from playwright.async_api import async_playwright
NEW = sys.argv[1]; OLD = sys.argv[2]; OUT = '/home/claude/shots/'
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
fails = []
def ok(c, m):
    print(('ok - ' if c else 'FALHOU: ') + m, flush=True)
    if not c: fails.append(m)
CENA = open(__file__.replace('_browser', '_shots')).read().split('CENA = """')[1].split('"""')[0]
RESUMO = "s => ({ hab: s.habitats.length, an: s.animals.length, eq: s.staff.length, sub: s.managers.length, fac: s.facilities.length, posts: s.social.posts.length, jornal: s.social.jornal.length, pesq: Math.floor(s.prog.pesq), metas: Object.keys(s.metas).length, prox: s.pedidos.prox, nomes: s.animals.map(a => a.name).join() })"
LIMPA = "() => { const g = window.__game, s = g.state; g.ui.closeModal(); g.ui.closeSheet(); s.impr.ativo = null; s.impr.hist = []; s.impr.prox = 1e9; for (const a of s.animals) { Object.assign(a, { sick: false, surto: 0, passa: 0, inq: null, hunger: 0.1, thirst: 0.1, health: 1 }); if (a.escaped) { const h = s.habitats.find(x => x.id === a.hab); Object.assign(a, { escaped: false, escaping: null, st: 'idle', stT: 1, x: (h.x + h.w / 2) * 2 - 72, z: (h.y + h.h / 2) * 2 - 72 }); } } for (const h of s.habitats) { h.food = 1; h.waterLvl = 1; h.fenceHp = 1; h.gateOpen = false; h.breaches = []; } for (const st of s.staff) if (st.task?.alertId) st.task = null; s.pedidos.lista = []; s.alerts = []; g.ui.radio.zera(); s.clock.speed = 1; }"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS); errs = []
        def ouve(pg): pg.on('pageerror', lambda e: errs.append('PAGEERROR: ' + str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        # ---------- save da 1.8.7b ----------
        cx = await b.new_context(viewport={'width': 420, 'height': 860}); po = await cx.new_page(); await po.goto(OLD); await po.wait_for_timeout(2500); await po.click('text=Vamos lá!'); await po.wait_for_timeout(300)
        await po.evaluate(CENA)
        velho = await po.evaluate("() => { const g = window.__game, s = g.state; g.setQuality('baixo'); s.settings.pausaAlerta = true; window.__api.sim(s, 3 * 1440); s.prog.pesq = 37; const o = JSON.parse(JSON.stringify(g.currentSave())); return { o, v: s.gameVersion, schema: s.schemaVersion, r: (" + RESUMO + ")(s), money: s.money }; }"); await cx.close()
        cx = await b.new_context(viewport={'width': 420, 'height': 860}); pg = await cx.new_page(); await pg.goto(NEW + 'version.json')
        await pg.evaluate("(o) => new Promise(res => { const r = indexedDB.open('zoologico', 1); r.onupgradeneeded = () => r.result.createObjectStore('saves'); r.onsuccess = () => { const tx = r.result.transaction('saves', 'readwrite'); tx.objectStore('saves').put(o, 'slot1'); tx.oncomplete = res; }; })", velho['o'])
        ouve(pg); await pg.goto(NEW); await pg.wait_for_timeout(5000)
        mig = await pg.evaluate("() => { const s = window.__game.state; return { schema: s.schemaVersion, r: (" + RESUMO + ")(s), money: s.money, impr: !!s.impr && !s.impr.ativo, dias: (s.impr.prox - s.clock.min) / 1440 }; }")
        ok(velho['schema'] == 15 and mig['schema'] == 16, 'save da 1.8.7b (15) aberto na 1.8.7c (16)'); print('   ', velho['r']['hab'], 'recintos', velho['r']['an'], 'animais', velho['r']['eq'], 'equipe', velho['r']['posts'], 'posts')
        ok(mig['r'] == velho['r'] and abs(mig['money'] - velho['money']) < 2000, 'nada se perde: recintos, animais, nomes, equipe, prédios, posts, jornal, pesquisa, metas e pedidos'); ok(mig['impr'] and 2.5 < mig['dias'] < 3.1, 'primeiro imprevisto em ~3 dias')
        ok(await pg.evaluate("() => new Promise(res => { const r = indexedDB.open('zoologico', 1); r.onsuccess = () => { const q = r.result.transaction('saves').objectStore('saves').get('backup-schema-15'); q.onsuccess = () => res(!!q.result); }; })"), 'cópia de segurança do save antigo guardada'); await cx.close()
        # ---------- jogo ----------
        cx = await b.new_context(viewport={'width': 420, 'height': 860}, device_scale_factor=1, has_touch=True); pg = await cx.new_page(); ouve(pg)
        await pg.goto(NEW); await pg.wait_for_timeout(2500); await pg.click('text=Vamos lá!'); await pg.wait_for_timeout(300); ev = pg.evaluate
        await ev("() => { window.__game.save = async () => {}; }"); await ev(CENA)
        async def malhas():
            for _ in range(150):
                if await ev("() => window.__api.library().loading === 0"): break
                await pg.wait_for_timeout(1000)
        for q, nome in [('baixo', 'Leve'), ('alto', 'Equilibrado'), ('ultra', 'Máximo')]:
            await ev("q => window.__game.setQuality(q)", q); await pg.wait_for_timeout(1500); await malhas()
            for eco in (True, False):
                await ev(LIMPA); await ev("e => { const g = window.__game; g.state.settings.economia = e; g.applyEco(); }", eco); t = f'{nome}, {"com" if eco else "sem"} Economia'
                await ev("() => { window.__api.IMP.comecar(window.__game.state, 'surto'); }"); await pg.wait_for_selector('.radio:not(.hidden)', timeout=15000)
                await pg.wait_for_timeout(700); m0 = await ev("() => window.__game.state.clock.min"); await pg.wait_for_timeout(1500); m1 = await ev("() => window.__game.state.clock.min")
                card = await ev("() => { const e = document.querySelector('.radio'), r = e.getBoundingClientRect(), bar = document.querySelector('.bar').getBoundingClientRect(); return { txt: e.textContent, x0: r.left, x1: r.right, y1: r.bottom, bar: bar.top, dur: getComputedStyle(e).animationDuration, speed: window.__game.state.clock.speed, btns: [...e.querySelectorAll('[data-k]')].map(b => { const q = b.getBoundingClientRect(); return [b.dataset.k, q.height, q.top]; }) }; }")
                ok(m1 > m0 and card['speed'] == 1, f'{t}: gripe chega pelo rádio e o jogo NÃO para'); ok('gripe' in card['txt'] and card['x0'] >= 0 and card['x1'] <= 420 and card['y1'] <= card['bar'] + 2 and all(x[1] >= 34 for x in card['btns']), f'{t}: cartão cabe na tela, botões grandes')
                ok(('0.14' in card['dur']) == eco, f'{t}: animação do cartão {"reduzida" if eco else "normal"}')
                await pg.click('.radio [data-k=ver]'); await pg.wait_for_timeout(500); a0 = await ev("() => [window.__game.state.clock.min, window.__game.ui.parado]"); await pg.wait_for_timeout(1500); a1 = await ev("() => window.__game.state.clock.min")
                ok(a0[1] and a1 == a0[0], f'{t}: com a mensagem aberta o tempo para')
                await ev("() => [...document.querySelectorAll('.modal .btn')].find(b => b.textContent === 'Enviar').click()"); await pg.wait_for_timeout(1800); d = await ev("() => { const s = window.__game.state; return { min: s.clock.min, sp: s.clock.speed, modal: !!document.querySelector('.modal'), quar: s.staff.some(x => x.task?.quar) }; }")
                ok(not d['modal'] and d['min'] > a1 and d['sp'] == 1 and d['quar'], f'{t}: decidiu (Quarentena), a janela fecha e o tempo volta sozinho')
                # fiscal no mapa
                await ev(LIMPA); await ev("() => { const s = window.__game.state, A = window.__api.IMP.comecar(s, 'inspecao'); A.chega = s.clock.min; s.clock.speed = 3; }")
                v = False
                for _ in range(140):
                    await pg.wait_for_timeout(500); v = await ev("() => { const v = window.__game.state.visitors.find(x => x.esp); if (v) window.__game.controls.centerOn(v.x, v.z, 16); return !!v && !!document.querySelector('.alert.visita') && !!window.__game.world._esp; }")
                    if v: break
                ok(v, f'{t}: fiscal andando no mapa, com capacete e balão')
        # ---------- quarentena até a clínica ----------
        await ev("() => window.__game.setQuality('baixo')"); await malhas(); await ev(LIMPA)
        await ev("() => { const s = window.__game.state; window.__api.IMP.comecar(s, 'surto'); }"); await pg.wait_for_selector('.radio:not(.hidden) [data-k=quarentena]', timeout=15000); await pg.click('.radio [data-k=quarentena]'); await pg.wait_for_timeout(700)
        ok('Deixa comigo' in await ev("() => document.querySelector('.radio').textContent"), 'Quarentena com um toque no cartão: "Deixa comigo, chefe!"'); await pg.wait_for_timeout(3500); ok(await ev("() => document.querySelector('.radio').classList.contains('hidden')"), 'o cartão some sozinho depois de respondido')
        await ev("() => window.__api.sim(window.__game.state, 240)"); await pg.wait_for_timeout(600); q = await ev("() => { const s = window.__game.state, a = s.animals.find(x => x.quar); if (a) window.__game.ui.select('animal', a.id); return !!a; }"); await pg.wait_for_timeout(500); ok(q and 'Em quarentena' in await ev("() => document.querySelector('.sheet').textContent"), 'ficha mostra "Em quarentena" na clínica')
        # ---------- inquieto e fuga ----------
        await ev(LIMPA); await ev("() => { const s = window.__game.state, h = s.habitats[0]; h.fenceHp = 0.5; window.__api.IMP.inquietar(s, s.animals.find(a => a.hab === h.id && !a.internado), h); }"); await pg.wait_for_selector('.radio:not(.hidden)', timeout=15000); await pg.wait_for_timeout(500); tx = await ev("() => document.querySelector('.radio').textContent")
        ok('inquiet' in tx and 'cerca está gasta' in tx and 'Consertar' in tx, 'animal inquieto: o rádio diz o motivo e oferece o conserto'); await pg.click('.radio [data-k=enviar]'); await pg.wait_for_timeout(600); ok(await ev("() => window.__game.state.staff.some(x => x.task?.type === 'repair')"), 'segurança vai consertar a cerca')
        await ev(LIMPA); await ev("() => { const g = window.__game, s = g.state, a = s.animals.find(x => !x.internado && x.hab); window.__api.fuga(s, a); g.controls.centerOn(a.x + 45, a.z + 30, 30); }"); await pg.wait_for_selector('.radio.urgente:not(.hidden)', timeout=15000); await pg.wait_for_timeout(800)
        f = await ev("() => { const e = document.querySelector('.alert.borda'), r = e?.getBoundingClientRect(); return r && { x: r.left + r.width / 2, y: r.top, sp: window.__game.state.clock.speed }; }"); ok(f and 0 < f['x'] < 420 and 0 < f['y'] < 860 and f['sp'] == 1, 'fuga: cartão vermelho na hora, seta na borda da tela e o jogo segue'); await pg.screenshot(path=OUT + 'v187c_fuga.png')
        await pg.click('.radio [data-k=ir]'); await pg.wait_for_timeout(900); ok(await ev("() => { const s = window.__game.state, a = s.animals.find(x => x.escaped), c = window.__game.controls.cam; return Math.hypot(a.x - c.x, a.z - c.z) < 14 && !document.querySelector('.alert.borda'); }"), '"Onde está?" leva a câmera até o animal')
        # ---------- painel aberto e AO VIVO ----------
        await ev("() => { const g = window.__game; g.ui.radio.esconde(); g.ui.radio.vistos.clear(); g.ui.select('hab', g.state.habitats[0].id); }"); await pg.wait_for_timeout(900); ok(await ev("() => { const r = document.querySelector('.radio').getBoundingClientRect(), s = document.querySelector('.sheet').getBoundingClientRect(), c = document.querySelector('.campad').getBoundingClientRect(); return r.height > 0 && r.bottom <= s.top + 60 && r.right <= c.left + 6; }"), 'com uma ficha aberta o cartão sobe, sem tapar os botões da câmera'); await pg.screenshot(path=OUT + 'v187c_alto.png')
        await ev("() => { const g = window.__game; g.ui.closeSheet(); g.toggleLive(); g.ui.radio.esconde(); g.ui.radio.vistos.clear(); }"); await pg.wait_for_timeout(1200); ok(await ev("() => !document.querySelector('.radio').classList.contains('hidden') && !document.querySelector('.radio [data-k=ver]')"), 'AO VIVO: o rádio chama e o jogo não para'); await pg.screenshot(path=OUT + 'v187c_aovivo.png'); await ev("() => window.__game.toggleLive()")
        # ---------- lista, visita, relatório, VIP, crítico, configuração ----------
        await ev(LIMPA); await ev("() => { const s = window.__game.state; s.animals.filter(a => a.hab)[0].sick = true; window.__api.refreshAlerts(s); window.__api.PED.novoPedido(s, 'doacao'); }"); await pg.wait_for_timeout(900); ok('Rádio 2' in await ev("() => document.querySelector('.nextalert').textContent"), 'botão Rádio conta as mensagens'); await ev("() => document.querySelector('.nextalert').click()"); await pg.wait_for_timeout(700)
        ok(await ev("() => document.querySelectorAll('.rd-item').length === 2 && window.__game.ui.parado"), 'lista do rádio com 2 mensagens'); await pg.click('.rd-item [data-k=enviar]'); await pg.wait_for_timeout(500); await pg.click('.rd-item [data-k=recusar]'); await pg.wait_for_timeout(700); ok(await ev("() => !document.querySelector('.modal') && !window.__game.ui.parado"), 'respondeu tudo: a lista fecha e o tempo volta')
        await ev(LIMPA); await ev("() => { const s = window.__game.state, I = window.__api.IMP; I.comecar(s, 'inspecao'); s.impr.ativo.fase = 'visita'; I.concluirVisita(s, null); }"); await pg.wait_for_selector('.radio:not(.hidden) [data-k=ver]', timeout=15000); await pg.click('.radio [data-k=ver]'); await pg.wait_for_timeout(600); ok(await ev("() => /Nota [1-5]/.test(document.querySelector('.rel-nota').textContent) && document.querySelectorAll('.modal .baric').length === 5"), 'relatório da inspeção com nota e 5 critérios')
        await ev(LIMPA); await ev("() => { window.__api.IMP.comecar(window.__game.state, 'vip'); }"); await pg.wait_for_selector('.radio:not(.hidden) [data-k=ver]', timeout=15000); await pg.click('.radio [data-k=ver]'); await pg.wait_for_timeout(600); ok('Pedido:' in await ev("() => document.querySelector('.modal').textContent"), 'VIP: janela com o pedido e a dica')
        await ev(LIMPA); await ev("() => { const s = window.__game.state, A = window.__api, u = window.__game.ui; s.clock.speed = 0; A.IMP.comecar(s, 'critico'); s.impr.ativo.fase = 'visita'; A.IMP.concluirVisita(s, null); A.SOC.socialDia(s); u.tabs.social = 'jornal'; u.openModal('social'); }"); await pg.wait_for_timeout(700); ok('Crítica' in await ev("() => document.querySelector('.jornal').textContent"), 'matéria do crítico no jornal')
        await ev(LIMPA); await ev("() => { const u = window.__game.ui; u.tabs.menu = 'cfg'; u.openModal('menu'); }"); await pg.wait_for_timeout(500); ok('Parar o tempo ao responder o rádio' in await ev("() => document.querySelector('.modal').textContent") and not await ev("() => window.__game.ui.parado"), 'opção em Configurações; os outros painéis não param o tempo')
        # ---------- save no meio da visita ----------
        await ev(LIMPA); n = await ev("() => { const g = window.__game, s = g.state, A = window.__api.IMP.comecar(s, 'inspecao'); A.chega = s.clock.min; window.__api.sim(s, 16); const o = JSON.stringify(g.currentSave()); g.pasteSave(o); return g.state.impr.ativo?.fase; }"); await pg.wait_for_timeout(3000); ok(n == 'visita' and await ev("() => { const s = window.__game.state; s.clock.speed = 1; return s.impr.ativo?.fase === 'visita' || s.impr.hist.length > 0; }"), 'recarregar o save no meio da inspeção continua a visita')
        # tranquilo e app fechado
        tr = await ev("() => { const s = window.__game.state; s.settings.tranquilo = true; s.impr.ativo = null; for (let i = 0; i < 20; i++) { s.impr.prox = s.clock.min; window.__api.sim(s, 1440); } return { m: s.stats.mortes, f: s.animals.some(a => a.escaped || a.inq), multa: s.fin.meses.some(x => x.cat?.multas) || s.stats.today.exp.multas > 0, n: s.impr.seq }; }"); ok(not tr['f'] and not tr['multa'] and tr['n'] > 3, 'Modo Tranquilo, 20 dias com o app fechado: sem fuga e sem multa')
        errs2 = [e for e in errs if 'Failed to load resource' not in e]; ok(not errs2, 'sem erro no console ' + str(errs2[:3])); await b.close()
    print('\nTUDO OK' if not fails else f'\n{len(fails)} FALHARAM: {fails}'); sys.exit(1 if fails else 0)
asyncio.run(main())
