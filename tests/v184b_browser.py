# 1.8.4b no navegador: os 3 perfis do gráfico único (Leve/Equilibrado/Máximo), Economia, custo por quadro com muitos
# animais perto (comparado com a 1.8.4), ajuste automático descendo de perfil e saves antigos de cada gráfico (Baixo/Alto/Ultra).
# Uso: python3 tests/v184b_browser.py  (dist/ em http://localhost:8765 e a build da 1.8.4 em :8766). PARTES=perfis,custo,auto,save
import asyncio, os, json
from playwright.async_api import async_playwright
PARTES = os.environ.get('PARTES', 'perfis,custo,auto,save')
NEW = 'http://localhost:8765/index.html'; OLD = 'http://localhost:8766/index.html'; OUT = '/home/claude/shots/'
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
ESP = ['leao', 'zebra', 'elefante', 'girafa', 'macaco', 'hipopotamo', 'rinoceronte', 'gorila', 'tartaruga', 'flamingo']
CENA = """([Q, eco, n]) => { const g = window.__game, s = g.state, A = window.__api; s.settings.tutorial.feito = true; try { g.ui.tut.hide(); } catch (e) {} s.settings.autoQualidade = false; s.money = 9e6; s.clock.speed = 0; s.clock.min = 10 * 60;
  A.placeHabitat(s, 22, 20, 41, 34, 'savana', 'muro'); const esp = %s;
  for (let i = 0; i < n; i++) { const sp = esp[i %% esp.length]; A.buyAnimal(s, sp, 31, 27); }
  for (const sp of ['leao', 'gorila']) A.buyAnimal(s, sp, 31, 27);
  for (const r of ['tratador', 'veterinario', 'faxineiro', 'seguranca']) { let c = s.candidates.find(c => c.role === r); if (!c) { c = JSON.parse(JSON.stringify(s.candidates[0])); c.id = 900 + Math.floor(Math.random() * 90); c.role = r; s.candidates.push(c); } A.hire(s, c.id, 'dia'); }
  let k = 0; for (const a of s.animals) { a.x = -18 + (k %% 6) * 4; a.z = -26 + Math.floor(k / 6) * 4.5; a.rot = 0.6 + k; a.st = 'idle'; a.stT = 9999; a.tgt = null; k++; }
  k = 0; for (const p of s.staff) { p.x = -12 + k * 1.6; p.z = -9; p.rot = 0; p.task = null; k++; }
  g.setQuality(Q); s.settings.economia = eco; g.applyEco();
  const st = document.createElement('style'); st.textContent = 'body *:not(canvas){visibility:hidden!important} canvas{visibility:visible!important}'; document.head.append(st);
  g.controls.centerOn(-8, -17, 24); g.controls.cam.yaw = 0.3; g.controls.cam.pitch = 0.45; }""" % json.dumps(ESP)
INFO = """() => { const g = window.__game, s = g.state, W = g.world, L = window.__api.library(); const an = {}; let est = 0, ul = 0, mac = 0, furVis = 0, n = 0;
  for (const a of s.animals) { const e = W.maps.animals.get(a.id); if (!e) continue; n++; const tpl = [...L.tpl.entries()].find(([k, t]) => e.o.userData.sdf && e.o.children[0].geometry === t.children[0].geometry);
    an[a.sp] = tpl ? tpl[0] : e.kind; if (e.kind === 'sdf') est++; if (a.sp === 'macaco') mac = +(e.o.scale.x).toFixed(2); for (const c of e.o.children) if (c.userData.fur && c.visible) furVis++; }
  const st = {}; for (const p of s.staff) { const e = W.maps.staff.get(p.id); const tpl = [...L.tpl.entries()].find(([k, t]) => e.o.userData.sdf && e.o.children[0].geometry === t.children[0].geometry); st[p.role] = tpl ? tpl[0] : e.kind; }
  return { perfil: W.perfil, q: s.settings.quality, sombraSol: W.renderer.shadowMap.enabled, mapa: W.sun.shadow.mapSize.x, capim: !!W.grass, ceu360: !!W.usky, terreno: !!W.tarr, px: +W.renderer.getPixelRatio().toFixed(2),
    animais: n, sdf: est, macacoEscala: mac, peloVisivel: furVis, sombrasMacias: W.blobs.count, chaves: an, equipe: st, tom: W.renderer.toneMapping }; }"""
CTX = {}
async def abre(b, url, Q, eco, n, errs, nome, vw=640, vh=480):
    # um contexto por build: o cache das malhas (IndexedDB) fica entre os perfis, como no aparelho
    if url not in CTX: CTX[url] = await b.new_context(viewport={'width': vw, 'height': vh})
    ctx = CTX[url]; pg = await ctx.new_page()
    # jogo novo a cada perfil, mantendo só o cache das malhas ('modelo-...')
    await pg.goto(url.replace('index.html', 'version.json'))
    await pg.evaluate("""() => new Promise(res => { const r = indexedDB.open('zoologico', 1); r.onupgradeneeded = () => r.result.createObjectStore('saves'); r.onsuccess = () => { const db = r.result, tx = db.transaction('saves', 'readwrite'), st = tx.objectStore('saves'); const c = st.openCursor(); c.onsuccess = () => { const k = c.result; if (!k) return; if (!String(k.key).startsWith('modelo-')) k.delete(); k.continue(); }; tx.oncomplete = () => { db.close(); res(); }; }; r.onerror = () => res(); })""")
    await pg.evaluate("() => { try { localStorage.clear(); } catch (e) {} }")
    pg.on('pageerror', lambda e: errs.append(nome + ' PAGEERROR: ' + str(e))); pg.on('console', lambda m: errs.append(nome + ' ' + m.text) if m.type == 'error' else None)
    await pg.goto(url); await pg.wait_for_timeout(2500); await pg.click('text=Vamos lá!'); await pg.wait_for_timeout(300)
    await pg.evaluate(CENA, [Q, eco, n])
    for _ in range(300):
        await pg.wait_for_timeout(1000)
        st = await pg.evaluate("() => { const L = window.__api.library(); return [L.loading, L.tpl.size]; }")
        if st[0] == 0 and st[1] >= 16: break
    await pg.wait_for_timeout(2000)
    return pg, pg
CUSTO = """() => new Promise(res => { const g = window.__game, W = g.world, s = g.state; const t = []; let i = 0;
  const pass = () => { const t0 = performance.now(); W.update(s, 1 / 30); W.render(); W.renderer.getContext().finish(); t.push(performance.now() - t0); if (++i < 40) setTimeout(pass, 0); else { t.sort((a, b) => a - b); res({ mediana: +t[20].toFixed(1), p90: +t[36].toFixed(1), tri: W.renderer.info.render.triangles, draw: W.renderer.info.render.calls }); } };
  pass(); })"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS); errs = []; R = {}
        if 'perfis' in PARTES:
            for Q, eco in [('baixo', False), ('alto', False), ('ultra', False), ('ultra', True), ('baixo', True)]:
                ctx, pg = await abre(b, NEW, Q, eco, 10, errs, 'perfil ' + Q)
                R[f'perfil_{Q}{"_eco" if eco else ""}'] = await pg.evaluate(INFO); print(Q, eco, json.dumps(R[f'perfil_{Q}{"_eco" if eco else ""}'], ensure_ascii=False), flush=True)
                await pg.screenshot(path=OUT + f'v184b_perfil_{Q}{"_eco" if eco else ""}.png'); await ctx.close()
        if 'custo' in PARTES:
            # 30 animais + 4 funcionários perto da câmera: custo de um quadro (atualizar + desenhar), 1.8.4 x 1.8.4b
            for nome, url, Q in [('antigo_baixo', OLD, 'baixo'), ('antigo_alto', OLD, 'alto'), ('antigo_ultra', OLD, 'ultra'), ('leve', NEW, 'baixo'), ('equilibrado', NEW, 'alto'), ('maximo', NEW, 'ultra')]:
                ctx, pg = await abre(b, url, Q, False, 30, errs, 'custo ' + nome)
                await pg.evaluate("() => { const g = window.__game; g.frame = () => {}; }"); await pg.wait_for_timeout(300)
                R['custo_' + nome] = await pg.evaluate(CUSTO); print(nome, R['custo_' + nome], flush=True)
                await pg.screenshot(path=OUT + f'v184b_custo_{nome}.png'); await ctx.close()
        if 'auto' in PARTES:
            ctx, pg = await abre(b, NEW, 'ultra', False, 10, errs, 'auto')
            seq = await pg.evaluate("""() => { const g = window.__game, s = g.state, out = []; s.settings.autoQualidade = true; const t0 = g.ui.toast.bind(g.ui); g.ui.toast = (m, k) => { out.push(m); t0(m, k); };
              for (let i = 0; i < 4000 && out.length < 5; i++) { const q = s.settings.quality; g.perf(0.1); if (s.settings.quality !== q) out.push('perfil:' + g.world.perfil); } return out; }""")
            R['auto'] = seq; await ctx.close()
        if 'save' in PARTES:
            for Q in ['baixo', 'alto', 'ultra']:
                ctxo = await b.new_context(viewport={'width': 420, 'height': 860}); po = await ctxo.new_page(); po.on('pageerror', lambda e: errs.append('OLD PAGEERROR: ' + str(e)))
                await po.goto(OLD); await po.wait_for_timeout(2500); await po.click('text=Vamos lá!'); await po.wait_for_timeout(400)
                velho = await po.evaluate("""(Q) => { const g = window.__game, s = g.state, R = window.__api.RAP; s.settings.tutorial.feito = true; g.ui.tut.hide(); s.money = 5e6; s.areaLevel = 3; s.settings.fugas = false; s.obraGratis = false; g.setQuality(Q);
                    R.construirRapido(s, 'zebra', 14, 10); R.construirRapido(s, 'macaco', 34, 10); R.construirRapido(s, 'leao', 54, 10);
                    for (const c of s.candidates.slice(0, 4)) window.__api.hire(s, c.id, 'dia');
                    const o = JSON.parse(JSON.stringify(g.currentSave())); return { o, v: s.gameVersion, q: s.settings.quality, hab: s.habitats.length, an: s.animals.length, eq: s.staff.length, obras: s.obras.length, money: Math.round(s.money) }; }""", Q)
                await ctxo.close()
                ctx = await b.new_context(viewport={'width': 420, 'height': 860}); pg = await ctx.new_page()
                pg.on('pageerror', lambda e: errs.append('NEW PAGEERROR: ' + str(e))); pg.on('console', lambda m: errs.append('NEW ' + m.text) if m.type == 'error' else None)
                await pg.goto(NEW); await pg.wait_for_timeout(2500); await pg.click('text=Vamos lá!'); await pg.wait_for_timeout(400)
                await pg.evaluate("() => { const g = window.__game; g.save = async () => {}; g.saveNow = () => {}; }")
                await pg.evaluate("""(o) => new Promise(res => { const r = indexedDB.open('zoologico', 1); r.onsuccess = () => { const tx = r.result.transaction('saves', 'readwrite'); tx.objectStore('saves').put(o, 'slot1'); tx.oncomplete = res; }; })""", velho['o'])
                pg2 = await ctx.new_page(); pg2.on('pageerror', lambda e: errs.append('NEW PAGEERROR: ' + str(e))); pg2.on('console', lambda m: errs.append('NEW ' + m.text) if m.type == 'error' else None)
                await pg.close(); pg = pg2; await pg.goto(NEW); await pg.wait_for_timeout(12000)
                mig = await pg.evaluate("() => { const s = window.__game.state; return { v: s.gameVersion, schema: s.schemaVersion, q: s.settings.quality, perfil: window.__game.world.perfil, hab: s.habitats.length, an: s.animals.length, eq: s.staff.length, obras: s.obras.length, money: Math.round(s.money) }; }")
                # o botão do perfil marcado em Configurações
                R['save_' + Q] = { 'antes': {k: v for k, v in velho.items() if k != 'o'}, 'depois': mig }
                await pg.screenshot(path=OUT + f'v184b_save_{Q}.png'); await ctx.close()
        print(json.dumps(R, ensure_ascii=False, indent=1), flush=True)
        print('erros', [e for e in errs if '404' not in e][:12]); await b.close()
asyncio.run(main())
