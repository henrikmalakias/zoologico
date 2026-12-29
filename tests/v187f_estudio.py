# 1.8.7f: estúdio de capturas dos animais e funcionários (laço do jogo parado, desenha só o quadro pedido; funciona na versão nova e na antiga).
# Uso: python3 tests/v187f_estudio.py URL PREFIXO perfil itens vistas [LARGxALT]   itens: zebra,leao,tratador...  vistas: familia,perto,cara,cima (com _noite para a noite)
import asyncio, sys, base64, json, os
from playwright.async_api import async_playwright
URL, PRE, Q, ITENS, VISTAS = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4].split(','), sys.argv[5].split(',')
LW, LH = map(int, (sys.argv[6] if len(sys.argv) > 6 else '560x420').split('x'))
OUT = os.environ.get('OUT', '/home/claude/shots/')
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
FUNC = ['tratador', 'veterinario', 'faxineiro', 'seguranca', 'subgerente']
H = dict(leao=1.15, zebra=1.45, elefante=2.7, girafa=4.3, macaco=0.85, hipopotamo=1.4, rinoceronte=1.6, gorila=1.35, tartaruga=0.7, flamingo=1.6, tigre=1.25, panda=1.15, panda_vermelho=0.72, capivara=0.85, suricato=0.62)
SETUP = """([Q, itens, func]) => { const g = window.__game, s = g.state, A = window.__api, M = 72; g._frame = g.frame; g.frame = () => {}; s.settings.tutorial.feito = true; try { g.ui.tut.hide(); } catch (e) {}
  s.settings.autoQualidade = false; s.settings.economia = false; g.applyEco(); s.money = 5e8; s.areaLevel = 2; s.obraGratis = true; if (s.impr) s.impr.prox = 1e9; g.save = async () => {}; s.clock.speed = 0;
  for (const k of ['objects', 'furniture', 'furn', 'animals', 'habitats', 'tocas', 'visitors']) if (s[k]) s[k] = [];
  for (let x = 12; x < 62; x++) for (let y = 24; y < 52; y++) { if (s._occ.fac[y * M + x]) continue; s.terrain[y * M + x] = 'g'; }
  for (let i = 0; i < s.height.length; i++) s.height[i] = 0; s._hver = (s._hver || 0) + 1;
  const R = A.placeHabitat(s, 25, 32, 43, 42, 'savana', 'muro'), r = [R.ok, R.msg]; const h = s.habitats[s.habitats.length - 1]; if (!h) return r; h.feed = [26, 33]; h.water = [42, 33];
  const C = A.content(s);
  A.buyAnimal(s, 'zebra', 34, 38); const mod = JSON.stringify(s.animals[0] || {}); if (!s.animals.length) r.push('sem modelo'); s.animals = [];
  let nid = 7000; for (const sp of itens) if (C.species[sp]) for (let i = 0; i < 5; i++) { const a = JSON.parse(mod); a.id = nid++; a.sp = sp; a.name = sp; a.hab = h.id; s.animals.push(a); a.sex = i === 0 ? 'M' : i === 1 ? 'F' : i === 2 ? 'F' : 'M'; const ad = C.species[sp].vida.adulto; a.age = i < 2 ? ad * 1.5 : 0; a.adulto = ad; if (i >= 2) a.age = ad * [0.02, 0.45, 0.8][i - 2]; }
  if (itens.includes('veiculo')) itens = [...itens, 'tratador'].filter((x, i, a) => a.indexOf(x) === i);
  for (const f of itens) if (func.includes(f)) for (let i = 0; i < 2; i++) { const c = JSON.parse(JSON.stringify(s.candidates[0] || {})); s.staff.push({ ...c, id: 9000 + func.indexOf(f) * 10 + i, role: f, name: f, x: 0, z: 0, rot: 0, energy: 1, sat: 1, attrs: { rapidez: 3 }, task: null }); }
  g.setQuality(Q); g.controls.apply = () => {}; g.controls.update = () => {}; g.world.update(s, 0.03); return r; }"""
VISTA = """([it, v, H, func, extra]) => { const g = window.__game, s = g.state, w = g.world, c = w.camera, noite = v.endsWith('_noite'), k = v.replace('_noite', ''), F = func.includes(it);
  s.clock.min = (noite ? 21 : 10.5) * 60; const L = F ? s.staff.filter(p => p.role === it) : s.animals.filter(a => a.sp === it), X = -3, Z = (k === 'familia' && H > 2) || (H > 3 && k !== 'cara' && k !== 'cima') ? -4.5 : 5;
  for (const a of s.animals) { a.x = 400; a.z = 400; a.st = 'idle'; a.path = []; } for (const p of s.staff) { p.x = 400; p.z = 400; p.task = null; p.fora = false; p.dentro = false; }
  const by = H * (F ? 0.62 : 0.95), pos = (o, x, z, rot) => { o.x = x; o.z = z; o.rot = rot; };
  if (k === 'familia') { const xs = F ? [-0.5, 0.5] : [-1.35, 0.05, 1.05, 1.7, 2.45]; const d = Math.max(H, 1.0); L.forEach((o, i) => pos(o, X + xs[i] * d * (F ? 1 : 1.15) * (H > 3 ? 0.8 : 1), Z + (i > 1 ? d * 0.35 : 0), F ? 0.25 - i * 0.5 : 0.75)); let D = d * (F ? 2.6 : 6.3) * (H > 3 ? 0.8 : 1); c.fov = 32; if (D > 16) { c.fov = 2 * Math.atan(Math.tan(16 * Math.PI / 180) * D / 16) * 180 / Math.PI; D = 16; } c.position.set(X + 0.55 * d, H * 0.95 + 0.35, Z + D); c.lookAt(X + (F ? 0 : 0.52 * d), H * 0.44, Z); }
  else if (k === 'lado') { L.slice(0, 1).forEach(o => pos(o, X, Z, 1.5708)); c.fov = 32; c.position.set(X, H * 0.7, Z + H * 3.4); c.lookAt(X, H * 0.48, Z); }
  else if (k === 'perto') { L.slice(0, 1).forEach(o => pos(o, X, Z, F ? 0.45 : 0.85)); const D = H * (F ? 2.1 : 2.7); c.fov = 32; c.position.set(X + D * 0.35, H * 0.85, Z + D); c.lookAt(X + (F ? 0 : 0.1 * H), H * (F ? 0.5 : 0.47), Z); }
  else if (k === 'cara' && L[0]) { L.slice(0, 1).forEach(o => pos(o, X, Z, F ? 0.3 : 0.6)); c.position.set(X, 1, Z + 3); for (let i = 0; i < 12; i++) w.update(s, 0.05); w.scene.updateMatrixWorld(true); const e = (F ? w.maps.staff : w.maps.animals).get(L[0].id), b = e.o.userData.sdf.bones.cabeca, p = b.getWorldPosition(c.position.clone()), R = F ? 0.42 : H * (({ girafa: 0.17, elefante: 0.42, tartaruga: 0.35, flamingo: 0.14, zebra: 0.3, macaco: 0.3 })[it] || 0.36); c.fov = 30; c.position.set(p.x + R * 1.2, p.y + R * 0.7, p.z + R * 4.4); c.lookAt(p.x + (F ? 0 : R * 0.35), p.y + (F ? 0.05 : -R * 0.05), p.z); }
  else if (k.startsWith('st_') && L[1] && !F) { const o = L[1], q = k.slice(3), hb = s.habitats[0]; hb.clean = q === 'sujo' ? 0 : 1; o.sick = q === 'doente'; o.st = q === 'dorme' ? 'sleep' : 'idle'; o.gest = q === 'gravida' ? { ini: s.clock.min / 1440 - 9, ate: s.clock.min / 1440 + 1 } : null; const ad = window.__api.content(s).species[it].vida; o.age = q === 'idoso' ? ad.velhice + 5 : ad.adulto * 1.5; pos(o, X, Z, 0.95); const D = H * 2.75; c.fov = 32; c.position.set(X + D * 0.1, H * 0.95, Z + D); c.lookAt(X, H * 0.45, Z); const n = q === 'gravida' ? 40 : 60; for (let i = 0; i < n; i++) w.update(s, 0.1); }
  else if (k === 'cima') { L.forEach((o, i) => pos(o, X + (F ? (i - 0.5) * 2.4 : [-2.5, 1.5, 4.2, -5.2, 5.8][i] * Math.max(0.8, Math.min(1.5, H / 1.5))), Z + (F ? 0 : [0, 1.5, 3, 3, -1][i]), [0.6, 2.2, -0.8, 1.6, -2.2][i])); c.fov = 50; c.position.set(X, 17, Z + 13); c.lookAt(X, 0, Z); }
  if (it === 'veiculo') { const st = s.staff[0]; for (const p of s.staff) p.veh = null; if (st) { st.x = X - 1; st.z = Z; st.rot = 0.75; st.veh = v.includes('jipe') ? 'jipe' : 'caminhao'; st.task = { type: 'recapture', phase: 'travel' }; c.fov = 34; const D = k.includes('cima') ? 17 : 8.2; c.position.set(X + D * 0.15, k.includes('cima') ? 17 : 3.1, Z + D); c.lookAt(X - 0.6, 1.2, Z); } }
  if (extra) for (const o of L) Object.assign(o, extra);
  c.updateProjectionMatrix(); c.updateMatrixWorld(); for (let i = 0; i < 12; i++) w.update(s, 0.05); for (const m of [w.maps.animals, w.maps.staff]) for (const e of m.values()) { const A = e.o.userData?.sdf?.A; if (A) { A.piT = A.pi = 3; if (A.g && k !== 'cara') A.g = null; A.espera = 9; if (F) { A.ol = 9; A.alvo = [0.15, k === 'cara' ? -0.12 : -0.05]; } } } for (let i = 0; i < (F ? 24 : 8); i++) w.update(s, 0.05); w.render(); w.render(); return w.renderer.domElement.toDataURL('image/jpeg', 0.92); }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS); pg = await (await b.new_context(viewport={'width': LW, 'height': LH})).new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' or 'THREE' in m.text or 'modelo' in m.text else None)
        await pg.goto(URL); await pg.wait_for_timeout(1500); await pg.click('text=Vamos lá!'); await pg.wait_for_timeout(200)
        print(await pg.evaluate(SETUP, [Q, ITENS, FUNC])); await pg.wait_for_timeout(1500)
        for _ in range(240):
            n = await pg.evaluate("() => { const g = window.__game; g.world.update(g.state, 0.03); return [window.__api.library().loading, !!g.world.tarr || g.world.leve]; }")
            if n[0] == 0 and n[1]: break
            await pg.wait_for_timeout(500)
        for it in ITENS:
            for v in VISTAS:
                u = await pg.evaluate(VISTA, [it, v, H.get(it, 1.8), FUNC, json.loads(os.environ['EXTRA']) if os.environ.get('EXTRA') else None]); open(f'{OUT}{PRE}_{it}_{v}.jpg', 'wb').write(base64.b64decode(u.split(',')[1]))
        print('erros', [e for e in errs if '404' not in e][:8]); await b.close()
asyncio.run(main())
