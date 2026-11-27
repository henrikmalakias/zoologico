# 1.8.4 no navegador: save da 1.8.3b carregando na 1.8.4; Baixo e Alto iguais aos da 1.8.3b (mesma cena, mesmo sorteio,
# comparado com a variação normal entre duas execuções da build antiga); Ultra com e sem Economia (respingos do elefante
# só sem Economia); custo da animação com muitos animais perto (1.8.3b x 1.8.4).
# Uso: python3 tests/v184_browser.py  (dist/ em http://localhost:8765 e a build da 1.8.3b em :8766)
import asyncio, json, os
PARTES = os.environ.get('PARTES', 'igual,ultra,save')
from playwright.async_api import async_playwright
from PIL import Image, ImageChops, ImageStat
NEW = 'http://localhost:8765/index.html'; OLD = 'http://localhost:8766/index.html'; OUT = '/home/claude/shots/'
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
SEED = """(() => { let s = 12345; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; })();"""
CENA = """(Q) => { const g = window.__game, s = g.state, A = window.__api; s.settings.tutorial.feito = true; try { g.ui.tut.hide(); } catch (e) {} s.settings.autoQualidade = false; s.money = 5e6; s.clock.speed = 0; s.clock.min = 10 * 60;
  A.placeHabitat(s, 22, 20, 41, 34, 'savana', 'muro');
  for (const sp of ['leao', 'zebra', 'elefante', 'girafa', 'rinoceronte', 'hipopotamo', 'gorila']) A.buyAnimal(s, sp, 31, 27); for (const a of s.animals) a.sex = a.sp === 'leao' || a.sp === 'gorila' ? 'M' : 'F';
  for (const r of ['tratador', 'veterinario', 'faxineiro', 'seguranca']) { let c = s.candidates.find(c => c.role === r); if (!c) { c = JSON.parse(JSON.stringify(s.candidates[0])); c.id = 900 + ['tratador', 'veterinario', 'faxineiro', 'seguranca'].indexOf(r); c.role = r; s.candidates.push(c); } A.hire(s, c.id, 'dia'); }
  let k = 0; for (const a of s.animals) { a.x = -14 + (k % 4) * 4; a.z = -21 + Math.floor(k / 4) * 5; a.rot = 0.6; a.st = 'sleep'; a.stT = 9999; a.tgt = null; k++; }
  k = 0; for (const p of s.staff) { p.x = -12 + k * 1.6; p.z = -10; p.rot = 0; p.task = null; k++; }
  g.setQuality(Q); s.settings.economia = false; g.applyEco();
  const st = document.createElement('style'); st.textContent = 'body *:not(canvas){visibility:hidden!important} canvas{visibility:visible!important}'; document.head.append(st);
  g.controls.centerOn(-8, -15, 26); g.controls.cam.yaw = 0.4; g.controls.cam.pitch = 0.5; }"""
async def abre(b, url, Q, nome, errs):
    ctx = await b.new_context(viewport={'width': 640, 'height': 480}); await ctx.add_init_script(SEED); pg = await ctx.new_page()
    pg.on('pageerror', lambda e: errs.append(nome + ' PAGEERROR: ' + str(e))); pg.on('console', lambda m: errs.append(nome + ' ' + m.text) if m.type == 'error' else None)
    await pg.goto(url); await pg.wait_for_timeout(2500); await pg.click('text=Vamos lá!'); await pg.wait_for_timeout(300)
    await pg.evaluate(CENA, Q)
    for _ in range(200):
        await pg.wait_for_timeout(1000)
        st = await pg.evaluate("() => { const L = window.__api.library(); return [L.loading, L.tpl.size]; }")
        if Q == 'baixo' or (st[0] == 0 and st[1] >= 9): break
    await pg.wait_for_timeout(2500)
    return ctx, pg
def dif(a, b):
    d = ImageChops.difference(Image.open(a).convert('RGB'), Image.open(b).convert('RGB')); return sum(ImageStat.Stat(d).mean) / 3
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS); errs = []; R = {}
        # ---------- 1) Baixo e Alto iguais: mesmas malhas (soma das posições e cores) e mesma pose depois de 1 quadro com estado fixo ----------
        POSE = """() => { const g = window.__game, s = g.state, W = g.world, L = window.__api.library(); const out = { malhas: {}, poses: [] };
          for (const [k, t] of [...L.tpl.entries()].sort()) { const m = t.children[0].geometry, sum = a => { let x = 0; for (let i = 0; i < a.length; i += 7) x += a[i]; return +x.toFixed(2); }; out.malhas[k] = [m.attributes.position.count, sum(m.attributes.position.array), sum(m.attributes.color.array)]; }
          for (const [mp, lista] of [[W.maps.animals, s.animals], [W.maps.staff, s.staff]]) for (const a of lista) { const e = mp.get(a.id); if (!e) continue; const u = e.o.userData.sdf || e.o.userData;
            for (const k of ['walk', 'lie', 'eat', 'roll', 'alert', 'bath', 'rest', 'one']) delete u[k]; u.phase = 1; e.px = a.x - 0.05; e.pz = a.z; }
          for (const a of s.animals) a.st = 'walk';
          W.t = 0; W.update(s, 0.05);
          for (const [mp, lista] of [[W.maps.animals, s.animals], [W.maps.staff, s.staff]]) for (const a of lista) { const e = mp.get(a.id); if (!e) continue; const r = []; e.o.traverse(o => { if (o.isBone || o.isGroup || o.isObject3D) r.push(+(o.rotation.x + o.rotation.y * 3 + o.rotation.z * 7 + o.position.y * 11).toFixed(4)); }); out.poses.push(r.join(',')); }
          return out; }"""
        for Q in (['baixo', 'alto'] if 'igual' in PARTES else []):
            res = {}
            for nome, url in [('antiga', OLD), ('nova', NEW)]:
                ctx, pg = await abre(b, url, Q, nome, errs)
                await pg.evaluate("() => { window.__game.clock = null; }")
                res[nome] = await pg.evaluate(POSE)
                await pg.screenshot(path=OUT + f'v184_igual_{Q}_{nome}.png')
                await ctx.close()
            R[Q] = { 'malhas_iguais': res['antiga']['malhas'] == res['nova']['malhas'], 'modelos': list(res['nova']['malhas'].keys()), 'modelos_antiga': list(res['antiga']['malhas'].keys()),
                     'poses_iguais': res['antiga']['poses'] == res['nova']['poses'], 'n_poses': len(res['nova']['poses']) }
        # ---------- 2) Ultra: Economia, respingos, custo da animação ----------
        for nome, url in ([('1.8.3b', OLD), ('1.8.4', NEW)] if 'ultra' in PARTES else []):
            ctx, pg = await abre(b, url, 'ultra', nome, errs)
            t = await pg.evaluate("""async () => { const g = window.__game, s = g.state, A = window.__api; for (let i = 0; i < 4; i++) for (const sp of ['zebra', 'leao', 'elefante', 'girafa', 'rinoceronte']) A.buyAnimal(s, sp, 31, 27);
              let k = 0; for (const a of s.animals) { a.x = -15 + (k % 6) * 2.6; a.z = -22 + Math.floor(k / 6) * 3; a.st = 'walk'; a.tgt = { x: a.x + 3, z: a.z }; k++; }
              await new Promise(r => setTimeout(r, 4000));
              const W = g.world; let tot = 0; const N = 60; for (let i = 0; i < N; i++) { for (const a of s.animals) a.x += 0.03; const t0 = performance.now(); W.update(s, 1 / 30); tot += performance.now() - t0; }
              return { animais: s.animals.length, ms_por_quadro: +(tot / N).toFixed(2) }; }""")
            R['custo_' + nome] = t
            if nome == '1.8.4':
                r = await pg.evaluate("""async () => { const g = window.__game, s = g.state, W = g.world; const el = s.animals.find(a => a.sp === 'elefante'); for (const a of s.animals) if (a !== el) { a.st = 'idle'; a.x = -30; }
                  el.x = -8; el.z = -15; el.st = 'bath'; el.stT = 9999; el.tgt = null; g.controls.centerOn(-8, -15, 14);
                  const conta = () => W.fx.jato ? W.fx.jato.m.count : 0; let semEco = 0; for (let i = 0; i < 40; i++) { el.st = 'bath'; W.update(s, 1 / 30); semEco = Math.max(semEco, conta()); }
                  s.settings.economia = true; g.applyEco(); if (W.fx.jato) W.fx.jato.life.fill(0); let comEco = 0; for (let i = 0; i < 40; i++) { el.st = 'bath'; W.update(s, 1 / 30); comEco = Math.max(comEco, conta()); }
                  const e = W.maps.animals.get(el.id); return { gotas_sem_economia: semEco, gotas_com_economia: comEco, eco: W.eco, dbg: [!!e?.o.userData.sdf?.jato, +(e?.o.userData.sdf?.spray || 0).toFixed(2), e?.near, W.ultra, e?.kind] }; }""")
                R['respingos'] = r
                await pg.wait_for_timeout(1500); await pg.screenshot(path=OUT + 'v184_ultra_eco.png')
            await ctx.close()
        # ---------- 3) save da 1.8.3b na 1.8.4 ----------
        if 'save' in PARTES:
            ctxo = await b.new_context(viewport={'width': 420, 'height': 860}); po = await ctxo.new_page(); po.on('pageerror', lambda e: errs.append('OLD PAGEERROR: ' + str(e)))
            await po.goto(OLD); await po.wait_for_timeout(2500); await po.click('text=Vamos lá!'); await po.wait_for_timeout(400)
            velho = await po.evaluate("""() => { const g = window.__game, s = g.state, R = window.__api.RAP; s.settings.tutorial.feito = true; g.ui.tut.hide(); s.money = 5e6; s.areaLevel = 3; s.settings.fugas = false; s.obraGratis = false; s.settings.quality = 'ultra';
                R.construirRapido(s, 'zebra', 14, 10); R.construirRapido(s, 'elefante', 34, 10); R.construirRapido(s, 'leao', 54, 10);
                for (const c of s.candidates.slice(0, 4)) window.__api.hire(s, c.id, 'dia');
                const o = JSON.parse(JSON.stringify(g.currentSave())); return { o, v: s.gameVersion, hab: s.habitats.length, an: s.animals.length, eq: s.staff.length, obras: s.obras.length, money: Math.round(s.money) }; }""")
            await ctxo.close()
            ctx = await b.new_context(viewport={'width': 420, 'height': 860}); pg = await ctx.new_page()
            pg.on('pageerror', lambda e: errs.append('NEW PAGEERROR: ' + str(e))); pg.on('console', lambda m: errs.append('NEW ' + m.text) if m.type == 'error' else None)
            await pg.goto(NEW); await pg.wait_for_timeout(2500); await pg.click('text=Vamos lá!'); await pg.wait_for_timeout(400)
            await pg.evaluate("() => { const g = window.__game; g.save = async () => {}; g.saveNow = () => {}; }")
            await pg.evaluate("""(o) => new Promise(res => { const r = indexedDB.open('zoologico', 1); r.onsuccess = () => { const tx = r.result.transaction('saves', 'readwrite'); tx.objectStore('saves').put(o, 'slot1'); tx.oncomplete = res; }; })""", velho['o'])
            pg2 = await ctx.new_page(); pg2.on('pageerror', lambda e: errs.append('NEW PAGEERROR: ' + str(e))); pg2.on('console', lambda m: errs.append('NEW ' + m.text) if m.type == 'error' else None)
            await pg.close(); pg = pg2; await pg.goto(NEW); await pg.wait_for_timeout(9000)
            mig = await pg.evaluate("() => { const s = window.__game.state; return { v: s.gameVersion, schema: s.schemaVersion, hab: s.habitats.length, an: s.animals.length, eq: s.staff.length, obras: s.obras.length, money: Math.round(s.money), q: s.settings.quality }; }")
            R['save'] = { 'antes': {k: v for k, v in velho.items() if k != 'o'}, 'depois': mig }
            await pg.screenshot(path=OUT + 'v184_save_antigo.png'); await ctx.close()
        print(json.dumps(R, ensure_ascii=False, indent=1))
        print('erros', [e for e in errs if '404' not in e][:10]); await b.close()
asyncio.run(main())
