# 1.8.4: animação no Ultra vista de perto. Uso: PORT=8765 python3 tests/v184_anim.py [ultra|alto] [prefixo]
# Cada espécie anda em linha reta (passo, trote e galope pela velocidade relativa) com a câmera de lado na altura do animal;
# depois: bebendo, rolando na lama (com a lama no corpo), elefante esguichando e os funcionários andando, correndo e trabalhando.
# Saída: /home/claude/shots/<prefixo>_<espécie>_<andadura>_<n>.png e um resumo com erros do console.
import asyncio, sys, os, json
from playwright.async_api import async_playwright
Q = sys.argv[1] if len(sys.argv) > 1 else 'ultra'; PRE = sys.argv[2] if len(sys.argv) > 2 else 'v184_' + Q
OUT = '/home/claude/shots/'
ESP0 = [('leao', 1.15), ('zebra', 1.45), ('elefante', 3.0), ('girafa', 4.6), ('macaco', 0.6), ('hipopotamo', 1.45), ('rinoceronte', 1.7), ('gorila', 1.4), ('tartaruga', 0.65), ('flamingo', 1.6)]
ESP = [e for e in ESP0 if not os.environ.get('SO') or e[0] in os.environ['SO'].split(',')]
ANDA = [('passo', 0.7), ('trote', 1.05), ('galope', 1.8)]
FUNC = ['tratador', 'veterinario', 'faxineiro', 'seguranca']
SETUP = """(arg) => { const [Q, esp, func] = arg; const g = window.__game, s = g.state, A = window.__api; s.settings.tutorial.feito = true; s.settings.autoQualidade = false; s.money = 5e6; s.clock.speed = 0; s.clock.min = 10 * 60;
  A.placeHabitat(s, 22, 20, 41, 34, 'savana', 'muro');
  for (const sp of esp) A.buyAnimal(s, sp, 31, 27);
  for (const r of func) { let c = s.candidates.find(c => c.role === r); if (!c) { c = JSON.parse(JSON.stringify(s.candidates[0])); c.id = 900 + func.indexOf(r) + Math.floor(Math.random() * 50); c.role = r; s.candidates.push(c); } A.hire(s, c.id, 'dia'); }
  g.setQuality(Q); if (window.__eco !== undefined) { s.settings.economia = window.__eco; g.applyEco(); }
  const st = document.createElement('style'); st.textContent = 'body *:not(canvas){visibility:hidden!important} canvas{visibility:visible!important}'; document.head.append(st);
  // motor de teste: leva o alvo em linha reta (vai e volta) e põe a câmera de lado na altura dele
  window.__alvo = null; let last = performance.now();
  const loop = t => { const dt = Math.min(0.1, (t - last) / 1000); last = t; const D = window.__alvo;
    if (D) { const o = D.kind === 'a' ? s.animals.find(a => a.id === D.id) : s.staff.find(p => p.id === D.id);
      if (o) { if (D.v > 0) { o.x += D.dir * D.v * dt; if (o.x > D.x0 + 7) D.dir = -1; if (o.x < D.x0 - 7) D.dir = 1; o.rot = D.dir > 0 ? Math.PI / 2 : -Math.PI / 2; }
        if (D.kind === 'a') { o.tgt = null; o.wp = null; if (D.st) o.st = D.st; } else { o.task = D.task || null; }
        const c = g.world.camera, H = D.H; c.position.set(o.x + D.cx * H, Math.max(0.6, H * D.cy), o.z + D.cz * H); c.lookAt(o.x, H * 0.45, o.z); c.updateMatrixWorld(); } }
    requestAnimationFrame(loop); };
  requestAnimationFrame(loop); g.controls.apply = () => {}; g.controls.update = () => {};
  for (const a of s.animals) { a.st = 'idle'; a.stT = 9999; a.tgt = null; }
}"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await (await b.new_context(viewport={'width': 560, 'height': 420})).new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append('PAGEERROR: ' + str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.goto(f'http://localhost:{os.environ.get("PORT", "8765")}/index.html'); await pg.wait_for_timeout(2500)
        await pg.click('text=Vamos lá!')
        if os.environ.get('ECO'): await pg.evaluate("() => { window.__eco = true; }")
        await pg.evaluate(SETUP, [Q, [e[0] for e in ESP], FUNC])
        for _ in range(300):
            await pg.wait_for_timeout(1000)
            st = await pg.evaluate("() => { const L = window.__api.library(); return [L.loading, L.tpl.size]; }")
            if Q == 'baixo' or (st[0] == 0 and st[1] >= len(ESP) + len(FUNC)): break
        print('modelos', st)
        cx, cz = -8, -17
        info = {}
        for sp, H in ESP:
            aid = await pg.evaluate("(sp) => { const s = window.__game.state; let k = 0; const al = s.animals.find(a => a.sp === sp); for (const a of s.animals) if (a !== al) { const ang = (k++) * 0.6; a.x = -8 + Math.cos(ang) * 9; a.z = -17 + Math.sin(ang) * 6; a.st = 'idle'; } al.x = -8; al.z = -17; return al.id; }", sp)
            base = await pg.evaluate("(sp) => window.__api.library && 0", sp)
            for nome, rel in (ANDA if sp not in ('tartaruga',) else ANDA[:1]):
                v = await pg.evaluate("([sp, rel]) => { const s = window.__game.state; const V = { leao: 1.6, zebra: 1.5, elefante: 1.1, girafa: 1.3, macaco: 1.4, hipopotamo: 1.0, rinoceronte: 1.2, flamingo: 0.9, gorila: 1.0, tartaruga: 0.25 }; return (V[sp] || 1.2) * rel; }", [sp, rel])
                await pg.evaluate("([id, v, H]) => { window.__alvo = { kind: 'a', id, v, dir: 1, x0: -8, H, cx: 0, cy: 0.5, cz: 2.4, st: 'walk' }; }", [aid, v, H])
                await pg.wait_for_timeout(1800)
                for n in range(3):
                    await pg.screenshot(path=OUT + f'{PRE}_{sp}_{nome}_{n}.png'); await pg.wait_for_timeout(170 if nome != 'passo' else 260)
                g = await pg.evaluate("(id) => { const e = window.__game.world.maps.animals.get(id); const u = e?.o.userData.sdf; return u ? [u.gn || 'alto', +(e.v || 0).toFixed(2)] : null; }", aid)
                info[f'{sp}_{nome}'] = g
            # de frente andando
            await pg.evaluate("([id, v, H]) => { window.__alvo = { kind: 'a', id, v: v, dir: 1, x0: -8, H, cx: 2.2, cy: 0.45, cz: 0.5, st: 'walk' }; }", [aid, 0.7 * 1.2, H])
            await pg.wait_for_timeout(1200); await pg.screenshot(path=OUT + f'{PRE}_{sp}_frente.png')
            # bebendo
            await pg.evaluate("([id, H]) => { window.__alvo = { kind: 'a', id, v: 0, dir: 1, x0: -8, H, cx: 1.6, cy: 0.5, cz: 1.6, st: 'drink' }; }", [aid, H])
            await pg.wait_for_timeout(2600); await pg.screenshot(path=OUT + f'{PRE}_{sp}_beber.png')
            if sp in ('elefante', 'rinoceronte', 'hipopotamo'):
                await pg.evaluate("([id, H]) => { window.__alvo = { kind: 'a', id, v: 0, dir: 1, x0: -8, H, cx: 1.8, cy: 0.6, cz: 1.8, st: 'bath' }; }", [aid, H])
                await pg.wait_for_timeout(3500); await pg.screenshot(path=OUT + f'{PRE}_{sp}_banho1.png')
                await pg.wait_for_timeout(5500); await pg.screenshot(path=OUT + f'{PRE}_{sp}_banho2.png')
                await pg.evaluate("([id, H]) => { window.__alvo = { kind: 'a', id, v: 0.6, dir: 1, x0: -8, H, cx: 0.4, cy: 0.5, cz: 2.2, st: 'walk' }; }", [aid, H])
                await pg.wait_for_timeout(1500); await pg.screenshot(path=OUT + f'{PRE}_{sp}_lama.png')
                m = await pg.evaluate("(id) => { const e = window.__game.world.maps.animals.get(id); return [+(e.mud || 0).toFixed(2), e.o.children[0].material.userData.lama || 0]; }", aid)
                info[f'{sp}_lama'] = m
            await pg.evaluate("(id) => { const a = window.__game.state.animals.find(a => a.id === id); a.x = -16; a.z = -12; a.st = 'idle'; window.__alvo = null; }", aid)
        # funcionários
        for r in FUNC:
            sid = await pg.evaluate("(r) => { const s = window.__game.state; const p = s.staff.find(p => p.role === r); p.x = -8; p.z = -17; p.task = null; for (const a of s.animals) { a.x = -16; a.z = -11; } return p.id; }", r)
            for nome, v in [('anda', 1.6), ('corre', 3.4)]:
                await pg.evaluate("([id, v]) => { window.__alvo = { kind: 's', id, v, dir: 1, x0: -8, H: 1.8, cx: 0, cy: 0.55, cz: 1.9 }; }", [sid, v])
                await pg.wait_for_timeout(1500)
                for n in range(2): await pg.screenshot(path=OUT + f'{PRE}_{r}_{nome}_{n}.png'); await pg.wait_for_timeout(200)
            await pg.evaluate("(id) => { window.__alvo = { kind: 's', id, v: 0, dir: 1, x0: -8, H: 1.8, cx: 0.5, cy: 0.85, cz: 0.9 }; }", sid)
            await pg.wait_for_timeout(1200); await pg.screenshot(path=OUT + f'{PRE}_{r}_rosto.png')
            k = await pg.evaluate("(id) => { const e = window.__game.world.maps.staff.get(id); return [e.kind, !!e.tpl?.userData.pessoaU]; }", sid)
            info[r] = k
            await pg.evaluate("(id) => { const p = window.__game.state.staff.find(p => p.id === id); p.x = -14; p.z = -24; window.__alvo = null; }", sid)
        print(json.dumps(info))
        print('erros', [e for e in errs if '404' not in e][:8]); await b.close()
asyncio.run(main())
