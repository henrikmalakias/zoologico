# 1.8.7d no navegador (420 x 860): save da 1.8.7c aberto na 1.8.7d; prédios nos 3 perfis, com e sem Economia, dia e noite;
# perto/longe, toque no prédio, desgaste e Reformar, obra em andamento, Demolir, AO VIVO, fila na porta e DLC com "parecido".
# Uso: python3 tests/v187d_browser.py NOVO_URL VELHO_URL
import asyncio, sys
from playwright.async_api import async_playwright
NEW, OLD = sys.argv[1], sys.argv[2]; OUT = '/home/claude/shots/'
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
fails = []; total = 0
def ok(c, m):
    global total; total += 1; print(('ok - ' if c else 'FALHOU: ') + m, flush=True)
    if not c: fails.append(m)
CENA = open(__file__.replace('v187d_browser', 'v187c_shots')).read().split('CENA = """')[1].split('"""')[0]
MAIS = """() => { const g = window.__game, s = g.state, A = window.__api; s.money = 3e6; const r = {}; for (const [t, x, y] of [['loja', 36, 38], ['banheiro_familiar', 26, 38], ['centro', 48, 38], ['mesas', 38, 33], ['playground', 22, 38], ['banco', 34, 38], ['placa', 30, 27], ['estacionamento', 28, 62]]) { let k = null; const D = A.content(s).facilities[t]; for (let d = 0; d < 26 && !(k && k.ok); d++) for (const [dx, dy] of [[d, 0], [-d, 0], [0, d], [0, -d], [d, d], [-d, -d], [d, -d], [-d, d]]) { k = A.placeFacility(s, t, x + dx, y + dy); if (k.ok) break; } r[t] = k.ok || k.msg; } for (const o of s.obras || []) o.ini = Date.now() - o.dur - 10; A.OB.obraTick(s, Date.now()); return r; }"""
RESUMO = "s => ({ hab: s.habitats.length, an: s.animals.map(a => a.name).join(), eq: s.staff.length, fac: s.facilities.map(f => [f.type, f.tx, f.ty, f.dir, Math.round((f.cond ?? 9) * 50)].join()).join('|'), obras: s.obras.length, furn: s.furn.length, metas: Object.keys(s.metas).length })"
MALHAS = "() => { const w = window.__game.world; return { n: w.maps.facs.size, perto: [...w.maps.facs.values()].filter(e => e.o.userData.perto.visible).length, trocado: [...w.maps.facs.values()].every(e => e.o.userData.perto.visible !== e.o.userData.longe.visible) }; }"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS); errs = []
        def ouve(pg): pg.on('pageerror', lambda e: errs.append('PAGEERROR: ' + str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' or 'THREE.' in m.text else None)
        # ---------- save da 1.8.7c, com reforma em andamento ----------
        cx = await b.new_context(viewport={'width': 420, 'height': 860}); po = await cx.new_page(); await po.goto(OLD); await po.wait_for_timeout(2500); await po.click('text=Vamos lá!'); await po.wait_for_timeout(300)
        await po.evaluate("() => { window.__game.save = async () => {}; }"); await po.evaluate(CENA); print('   ', await po.evaluate(MAIS))
        velho = await po.evaluate("() => { const g = window.__game, s = g.state, A = window.__api; window.__api.sim(s, 2 * 1440); s.obraGratis = false; const L = s.facilities.find(f => f.type === 'lanchonete'), C = s.facilities.find(f => f.type === 'clinica'), W = s.facilities.find(f => f.type === 'banheiro'); L.cond = 0.4; C.cond = 0.1; W.cond = 0.2; g.save = async () => {}; g.ui.select('fac', W.id); [...document.querySelectorAll('.sheet button, .sheet .btn')].find(b => /Reformar/.test(b.textContent)).click(); s.obras.forEach(o => { o.dur = 9e5; }); const o = JSON.parse(JSON.stringify(g.currentSave())); return { o, v: s.gameVersion, schema: s.schemaVersion, r: (" + RESUMO + ")(s), money: s.money }; }"); await cx.close()
        cx = await b.new_context(viewport={'width': 420, 'height': 860}, has_touch=True); pg = await cx.new_page(); await pg.goto(NEW + 'version.json')
        await pg.evaluate("(o) => new Promise(res => { const r = indexedDB.open('zoologico', 1); r.onupgradeneeded = () => r.result.createObjectStore('saves'); r.onsuccess = () => { const tx = r.result.transaction('saves', 'readwrite'); tx.objectStore('saves').put(o, 'slot1'); tx.oncomplete = res; }; })", velho['o'])
        ouve(pg); await pg.goto(NEW); await pg.wait_for_timeout(6000); ev = pg.evaluate
        novo = await ev("() => { const s = window.__game.state; return { schema: s.schemaVersion, r: (" + RESUMO + ")(s), money: s.money }; }")
        ok(velho['schema'] == 16 and novo['schema'] == 16, 'save da 1.8.7c abre na 1.8.7d e continua no 16'); ok(novo['r'] == velho['r'] and abs(novo['money'] - velho['money']) < 3000, 'nada se perde: recintos, animais, equipe, prédios (lugar, lado, conservação), obras e metas')
        if novo['r'] != velho['r']: print(velho['r'], novo['r'])
        await ev("() => { const g = window.__game; g.save = async () => {}; g.ui.closeModal(); g.ui.closeSheet(); g.state.settings.autoQualidade = false; if (g.state.impr) g.state.impr.prox = 1e9; }")
        tipos = await ev("() => [...new Set(window.__game.state.facilities.map(f => f.type))]"); ok(len(tipos) >= 11, f'cena com {len(tipos)} tipos de prédio')
        VAI = "([t, d]) => { const g = window.__game, f = g.state.facilities.find(f => f.type === t), D = window.__api.content(g.state).facilities[t]; g.controls.centerOn(f.tx * 2 - 72 + D.w, f.ty * 2 - 72 + D.h, d); g.lastInput = performance.now(); }"
        # ---------- 3 perfis x Economia x dia e noite ----------
        for q, nome in [('baixo', 'Leve'), ('alto', 'Equilibrado'), ('ultra', 'Máximo')]:
            await ev("q => window.__game.setQuality(q)", q); await pg.wait_for_timeout(2500)
            for eco in (True, False):
                await ev("e => { const g = window.__game; g.state.settings.economia = e; g.applyEco(); g.state.clock.speed = 1; }", eco); t = f'{nome}, {"com" if eco else "sem"} Economia'
                await ev("() => { const s = window.__game.state; s.clock.min = Math.floor(s.clock.min / 1440) * 1440 + 11 * 60; }"); await ev(VAI, ['lanchonete', 105]); await pg.wait_for_timeout(1300); a = await ev(MALHAS); await ev(VAI, ['lanchonete', 14]); await pg.wait_for_timeout(1500); m = await ev(MALHAS)
                ok(a['perto'] == 0 and m['perto'] >= 1 and a['trocado'] and m['trocado'] and m['n'] >= len(tipos), f'{t}: longe usa a malha simples, perto a completa ({m["perto"]} de {m["n"]})')
                k = "() => { const w = window.__game.world; return { t: w.predView.vento(), fum: w.predView.fum.count, noite: w.predView.noite(), poca: w.predView.poca.visible }; }"; u0 = await ev(k); await pg.wait_for_timeout(700); u1 = await ev(k)
                ok((u1['t'] == u0['t'] and u1['fum'] == 0) if eco else (u1['t'] > u0['t'] and u1['fum'] > 0), f'{t}: {"vento e fumaça parados" if eco else "vento e fumaça em movimento"}'); ok(u1['noite'] == 0 and not u1['poca'], f'{t}: de dia as luzes ficam apagadas')
                await ev("() => { const s = window.__game.state; s.clock.min = Math.floor(s.clock.min / 1440) * 1440 + 21 * 60; }"); await pg.wait_for_timeout(1300); u2 = await ev(k); ok(u2['noite'] == 1 and u2['poca'], f'{t}: à noite as luzes acendem')
                await pg.screenshot(path=f'{OUT}v187d_{q}_{"eco" if eco else "normal"}_noite.png')
        # ---------- desgaste, reforma, toque ----------
        await ev("() => { const g = window.__game, s = g.state; g.setQuality('alto'); s.clock.min = Math.floor(s.clock.min / 1440) * 1440 + 11 * 60; }"); await pg.wait_for_timeout(2500)
        EST = "t => { const g = window.__game, f = g.state.facilities.find(f => f.type === t), w = g.world; return w.kit.predios.mats.indexOf(w.maps.facs.get(f.id).o.userData.perto.material); }"
        ok([await ev(EST, 'lanchonete'), await ev(EST, 'clinica'), await ev(EST, 'loja')] == [1, 2, 0], 'desgaste: 40% = estágio 1, 10% = estágio 2, novo = 0')
        ok(await ev("() => window.__game.world.obraView.map.size === 1"), 'reforma em andamento: tapume e andaime no prédio'); await ev(VAI, ['banheiro', 24]); await pg.wait_for_timeout(1500); await pg.screenshot(path=OUT + 'v187d_reforma.png')
        await ev("() => { const s = window.__game.state, A = window.__api, o = s.obras.find(o => o.tipo === 'reforma'); o.ini = Date.now() - o.dur - 10; A.OB.obraTick(s, Date.now()); }"); await pg.wait_for_timeout(900); ok(await ev(EST, 'banheiro') == 0 and await ev("() => window.__game.world.obraView.map.size === 0"), 'reforma pronta: prédio novinho, sem tapume')
        await ev(VAI, ['loja', 30]); await pg.wait_for_timeout(900); hit = await ev("() => { const g = window.__game, f = g.state.facilities.find(f => f.type === 'loja'), v = g.world.camera.position.clone().set(f.tx * 2 - 72 + 2, 1.5, f.ty * 2 - 72 + 2).project(g.world.camera), r = g.world.renderer.domElement.getBoundingClientRect(); const e = g.world.pickEntity(r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height); return e && e.kind === 'fac' && e.id === f.id; }"); ok(hit, 'tocar no prédio novo escolhe o prédio certo')
        await ev("() => { const g = window.__game, f = g.state.facilities.find(f => f.type === 'clinica'); g.ui.select('fac', f.id); }"); await pg.wait_for_timeout(700); ok('Reformar' in await ev("() => document.querySelector('.sheet').textContent"), 'ficha do prédio igual, com Reformar'); await ev("() => window.__game.ui.closeSheet()")
        # ---------- obra nova e demolir ----------
        r = await ev("() => { const g = window.__game, s = g.state, A = window.__api; s.obraGratis = false; const n = s.facilities.length; let k; for (let x = 12; x < 60 && !(k && k.ok); x++) for (let y = 26; y < 50 && !(k && k.ok); y++) k = A.placeFacility(s, 'lanchonete', x, y, { obra: true }); return { ok: k.ok, msg: k.msg, fac: s.facilities.length - n, obras: s.obras.length }; }"); await pg.wait_for_timeout(1200); ok(r['ok'] and r['obras'] == 1 and r['fac'] == 0 and await ev("() => window.__game.world.obraView.map.size === 1"), 'lanchonete nova entra em obra, com tapume e sem o prédio pronto'); 
        await ev("() => { const g = window.__game, o = g.state.obras[0]; g.controls.centerOn(o.fac.tx * 2 - 70, o.fac.ty * 2 - 70, 26); o.ini = Date.now() - o.dur * 0.6; }"); await pg.wait_for_timeout(1500); await pg.screenshot(path=OUT + 'v187d_obra.png'); n0 = (await ev(MALHAS))['n']
        await ev("() => { const s = window.__game.state, o = s.obras[0]; o.ini = Date.now() - o.dur - 10; window.__api.OB.obraTick(s, Date.now()); }"); await pg.wait_for_timeout(900); n1 = (await ev(MALHAS))['n']; ok(n1 == n0 + 1, 'obra pronta: o prédio novo aparece')
        await ev("() => { const s = window.__game.state; s.facilities.splice(s.facilities.findLastIndex(f => f.type === 'lanchonete'), 1); s._ver++; }"); await pg.wait_for_timeout(700); ok((await ev(MALHAS))['n'] == n0, 'prédio retirado some do mapa')
        # ---------- DLC com "parecido" ----------
        d = await ev("() => { const g = window.__game, s = g.state, F = window.__api.content(s).facilities; F.sorveteria = { nome: 'Sorveteria', w: 3, h: 2, custo: 10, cor: '#4aa5d8', parecido: 'lanchonete' }; F.torre = { nome: 'Torre', w: 2, h: 2, custo: 10, cor: '#aa55cc' }; s.facilities.push({ id: 880001, type: 'sorveteria', tx: 14, ty: 20, dir: 0 }, { id: 880002, type: 'torre', tx: 19, ty: 20, dir: 1 }); g.controls.centerOn(-37, -29, 20); return true; }"); await pg.wait_for_timeout(1500); d = await ev("() => { const M = window.__game.world.maps.facs, a = M.get(880001)?.o, b = M.get(880002)?.o; const s = window.__game.state; return { a: !!a?.userData.perto, w: a && a.userData.perto.geometry.boundingBox.max.x, b: !!b?.userData.perto }; }"); await pg.screenshot(path=OUT + 'v187d_dlc.png'); ok(d['a'] and 2.5 < d['w'] < 3.6 and d['b'], 'DLC: "parecido" usa o desenho novo no tamanho dela; sem "parecido" vira quiosque')
        await ev("() => { const s = window.__game.state; s.facilities = s.facilities.filter(f => f.id < 880000); }")
        # ---------- visitantes, fila e AO VIVO ----------
        await ev("() => { const s = window.__game.state; s.clock.min = Math.floor(s.clock.min / 1440) * 1440 + 10 * 60; s.clock.speed = 3; if (s.visitors.length < 10) window.__api.seedCrowd(s); for (const v of s.visitors) if (!v.esp) Object.assign(v, { leaving: false, hunger: 0.9, stay: 600, energy: 1 }); }")
        v = 0
        for _ in range(100):
            await pg.wait_for_timeout(1000); v = await ev("() => window.__game.state.visitors.filter(v => v.serv > 0 || v.fila).length")
            if v: break
        ok(v > 0, 'visitantes chegam à porta e são atendidos ou entram na fila'); await ev(VAI, ['lanchonete', 22]); await pg.wait_for_timeout(1200); await pg.screenshot(path=OUT + 'v187d_fila.png')
        for hora, nm in [(11, 'dia'), (21, 'noite')]:
            await ev("h => { const g = window.__game, s = g.state; s.clock.min = Math.floor(s.clock.min / 1440) * 1440 + h * 60; if (!g.live) g.toggleLive(); const f = s.facilities.find(f => f.type === 'lanchonete'), R = [0, Math.PI / 2, Math.PI, -Math.PI / 2][f.dir || 0], cx = f.tx * 2 - 70, cz = f.ty * 2 - 70, L = g.controls.live; L.x = cx + Math.sin(R) * 6.4; L.z = cz + Math.cos(R) * 6.4; L.yaw = R; L.pitch = 0.12; }", hora); await pg.wait_for_timeout(1800); await pg.screenshot(path=f'{OUT}v187d_aovivo_{nm}.png'); m = await ev(MALHAS); ok(m['perto'] >= 1, f'AO VIVO de {nm}: prédio completo de perto')
        await ev("() => window.__game.toggleLive()")
        for q in ['ultra', 'baixo', 'alto', 'ultra']: await ev("q => window.__game.setQuality(q)", q); await pg.wait_for_timeout(1200)
        ok((await ev(MALHAS))['n'] == n0, 'trocar de perfil várias vezes mantém os prédios')
        reais = [e for e in errs if '404' not in e and 'favicon' not in e]; ok(not reais, 'sem erro no console'); print(reais[:6]); await b.close()
    print(f'\n{total - len(fails)}/{total} verificações'); sys.exit(1 if fails else 0)
asyncio.run(main())
