# 1.8.4b: closes de comparação (antes/depois) do gráfico único. Uso: PORT=8765 SO=zebra,leao,macaco python3 tests/v184b_proto.py [ultra|alto|baixo] [prefixo]
# Cada animal fica parado no meio de um recinto (de lado e de 3/4 de frente) e anda de lado; o tratador também; e uma vista do grupo.
# Saída: /home/claude/shots/<prefixo>_<nome>_<vista>.png
import asyncio, sys, os, json
from playwright.async_api import async_playwright
Q = sys.argv[1] if len(sys.argv) > 1 else 'ultra'; PRE = sys.argv[2] if len(sys.argv) > 2 else 'p84b_' + Q
OUT = '/home/claude/shots/'
ESP0 = [('leao', 1.15), ('zebra', 1.45), ('elefante', 3.0), ('girafa', 4.6), ('macaco', 0.85), ('hipopotamo', 1.45), ('rinoceronte', 1.7), ('gorila', 1.4), ('tartaruga', 0.65), ('flamingo', 1.6)]
ESP = [e for e in ESP0 if not os.environ.get('SO') or e[0] in os.environ['SO'].split(',')]
FUNC = [f for f in ['tratador', 'veterinario', 'faxineiro', 'seguranca'] if not os.environ.get('FUNC') or f in os.environ['FUNC'].split(',')]
SETUP = """(arg) => { const [Q, esp, func] = arg; const g = window.__game, s = g.state, A = window.__api; s.settings.tutorial.feito = true; s.settings.autoQualidade = false; s.money = 5e6; s.clock.speed = 0; s.clock.min = 10 * 60;
  A.placeHabitat(s, 22, 20, 41, 34, 'savana', 'muro');
  for (const sp of esp) { A.buyAnimal(s, sp, 31, 27); if (sp === 'leao') A.buyAnimal(s, sp, 31, 27); }
  for (const r of func) { let c = s.candidates.find(c => c.role === r); if (!c) { c = JSON.parse(JSON.stringify(s.candidates[0])); c.id = 900 + func.indexOf(r) + Math.floor(Math.random() * 50); c.role = r; s.candidates.push(c); } A.hire(s, c.id, 'dia'); }
  g.setQuality(Q); if (window.__eco !== undefined) { s.settings.economia = window.__eco; g.applyEco?.(); }
  const st = document.createElement('style'); st.textContent = 'body *:not(canvas){visibility:hidden!important} canvas{visibility:visible!important}'; document.head.append(st);
  window.__alvo = null; let last = performance.now();
  const loop = t => { const dt = Math.min(0.1, (t - last) / 1000); last = t; const D = window.__alvo;
    if (D) { const o = D.kind === 'a' ? s.animals.find(a => a.id === D.id) : s.staff.find(p => p.id === D.id);
      if (o) { if (D.v > 0) { o.x += D.dir * D.v * dt; if (o.x > D.x0 + 6) D.dir = -1; if (o.x < D.x0 - 6) D.dir = 1; o.rot = D.dir > 0 ? Math.PI / 2 : -Math.PI / 2; } else o.rot = D.rot ?? Math.PI / 2;
        if (D.kind === 'a') { o.tgt = null; o.wp = null; o.st = D.st || 'idle'; } else { o.task = null; }
        const c = g.world.camera, H = D.H; c.position.set(o.x + D.cx * H, Math.max(0.5, H * D.cy), o.z + D.cz * H); c.lookAt(o.x + (D.lx || 0) * H, D.ly ?? H * (D.v ? 0.45 : 0.55), o.z); c.updateMatrixWorld(); } }
    requestAnimationFrame(loop); };
  requestAnimationFrame(loop); g.controls.apply = () => {}; g.controls.update = () => {};
  for (const a of s.animals) { a.st = 'idle'; a.stT = 9999; a.tgt = null; }
}"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await (await b.new_context(viewport={'width': 520, 'height': 420})).new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append('PAGEERROR: ' + str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.goto(f'http://localhost:{os.environ.get("PORT", "8765")}/index.html'); await pg.wait_for_timeout(2500)
        await pg.click('text=Vamos lá!')
        if os.environ.get('ECO'): await pg.evaluate("() => { window.__eco = true; }")
        await pg.evaluate(SETUP, [Q, [e[0] for e in ESP], FUNC])
        need = len(ESP) + (1 if any(e[0] == 'leao' for e in ESP) else 0) + len(FUNC)
        for _ in range(300):
            await pg.wait_for_timeout(1000)
            st = await pg.evaluate("() => { const L = window.__api.library(); return [L.loading, L.tpl.size]; }")
            if st[0] == 0 and st[1] >= need: break
        print('modelos', st)
        # vista do grupo
        await pg.evaluate("(esp) => { const s = window.__game.state; s.animals.forEach((a, i) => { a.x = -14 + i * 3.2; a.z = -17 + (i % 2) * 2.5; a.rot = 0.6; a.st = 'idle'; }); s.staff.forEach((p, i) => { p.x = -12 + i * 2; p.z = -12; p.rot = 2.6; p.task = null; }); }", [e[0] for e in ESP])
        await pg.evaluate("() => { const s = window.__game.state, o = s.animals[0]; window.__alvo = null; const c = window.__game.world.camera; c.position.set(-5, 6.5, -2); c.lookAt(-6, 0.8, -16); c.updateMatrixWorld(); }")
        await pg.wait_for_timeout(1800); await pg.screenshot(path=OUT + f'{PRE}_grupo.png')
        for sp, H in ESP:
            aid = await pg.evaluate("(sp) => { const s = window.__game.state; let k = 0; const al = s.animals.find(a => a.sp === sp && (sp !== 'leao' || a.sex === 'M')); for (const a of s.animals) if (a !== al) { const ang = (k++) * 0.6; a.x = -8 + Math.cos(ang) * 10; a.z = -17 + Math.sin(ang) * 7; a.st = 'idle'; } for (const p of s.staff) { p.x = -16; p.z = -26; } al.x = -8; al.z = -17; return al.id; }", sp)
            for vista, D in [('lado', dict(v=0, cx=0, cy=0.5, cz=2.3, rot=1.5708)), ('frente', dict(v=0, cx=2.3, cy=0.62, cz=1.7, rot=1.5708, ly=None)), ('anda', dict(v=1.0, cx=0, cy=0.5, cz=2.4, st='walk')), ('cara', dict(v=0, cx=1.75, cy=0.82, cz=0.75, rot=1.5708, lx=0.55))]:
                if os.environ.get('VISTAS') and vista not in os.environ['VISTAS'].split(','): continue
                await pg.evaluate("([id, H, D]) => { window.__alvo = Object.assign({ kind: 'a', id, dir: 1, x0: -8, H }, D); }", [aid, H, D])
                await pg.wait_for_timeout(1700); await pg.screenshot(path=OUT + f'{PRE}_{sp}_{vista}.png')
        for r in FUNC:
            sid = await pg.evaluate("(r) => { const s = window.__game.state; const p = s.staff.find(p => p.role === r); p.x = -8; p.z = -17; p.task = null; for (const a of s.animals) { a.x = -16; a.z = -11; } return p.id; }", r)
            for vista, D in [('frente', dict(v=0, cx=0.9, cy=0.6, cz=1.3, rot=0.6)), ('rosto', dict(v=0, cx=0.3, cy=0.9, cz=0.55, rot=0.6, ly=1.55)), ('anda', dict(v=1.6, cx=0, cy=0.55, cz=1.9)), ('corre', dict(v=3.4, cx=0, cy=0.55, cz=1.9))]:
                if os.environ.get('VISTAS') and vista not in os.environ['VISTAS'].split(','): continue
                await pg.evaluate("([id, D]) => { window.__alvo = Object.assign({ kind: 's', id, dir: 1, x0: -8, H: 1.8 }, D); }", [sid, D])
                await pg.wait_for_timeout(1500); await pg.screenshot(path=OUT + f'{PRE}_{r}_{vista}.png')
            await pg.evaluate("(id) => { const p = window.__game.state.staff.find(p => p.id === id); p.x = -14; p.z = -24; window.__alvo = null; }", sid)
        print('erros', [e for e in errs if '404' not in e][:8]); await b.close()
asyncio.run(main())
