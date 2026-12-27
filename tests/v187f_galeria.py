# 1.8.7f: galeria com os retratos das 10 espécies (macho e fêmea) e os 20 avatares da equipe. Uso: python3 tests/v187f_galeria.py URL saida.png [perfil]
import asyncio, sys
from playwright.async_api import async_playwright
URL, OUT, Q = sys.argv[1], sys.argv[2], (sys.argv[3] if len(sys.argv) > 3 else 'alto')
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); pg = await (await b.new_context(viewport={'width': 700, 'height': 900})).new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type in ('error', 'warning') and 'GPU' not in m.text and '404' not in m.text else None)
        await pg.goto(URL); await pg.wait_for_timeout(1500); await pg.click('text=Vamos lá!'); await pg.wait_for_timeout(300)
        await pg.evaluate("""async Q => { const g = window.__game, R = window.__retratos; g.state.settings.autoQualidade = false; g.setQuality(Q); g.frame = () => {}; const sps = ['leao','zebra','elefante','girafa','macaco','hipopotamo','rinoceronte','gorila','tartaruga','flamingo'];
          const box = document.createElement('div'); box.style.cssText = 'position:fixed;inset:0;z-index:99;background:#f7eed6;display:flex;flex-wrap:wrap;gap:8px;padding:12px;align-content:flex-start'; for (const sp of sps) for (const x of ['M', 'F']) R.url(g.state, sp, x);
          for (let i = 0; i < 90 && R.pendentes(); i++) await new Promise(r => setTimeout(r, 500)); for (const sp of sps) for (const x of ['M', 'F']) box.append(R.elemento(g.state, sp, x, 125));
          for (const r of ['tratador','veterinario','faxineiro','seguranca','subgerente']) ['Bruno', 'Bruno', 'Ana', 'Ana'].forEach((n, i) => box.append(R.avatarEl({ id: i % 2 ? 2 : 1, role: r, name: n, sat: [0.9, 0.6, 0.35, 0.9][i], energy: 0.8, xp: 0, nivel: i }, 125))); document.body.append(box); await new Promise(r => setTimeout(r, 800)); }""", Q)
        await pg.set_viewport_size({'width': 700, 'height': 1220}); await pg.screenshot(path=OUT); print('erros', errs[:8]); await b.close()
asyncio.run(main())
