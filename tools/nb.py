import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':1440,'height':900}); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/index.html'); await pg.evaluate("localStorage.clear()"); await pg.reload()
        await pg.wait_for_selector('[data-act="start"]',timeout=15000); await pg.click('[data-act="start"]')
        await pg.click('[data-key="reads"][data-value="yes"]'); await pg.click('[data-act="go"]'); await pg.wait_for_timeout(500)
        st=await pg.evaluate("[store.state.dayDone, Object.keys(store.items).length, document.querySelector('.o-hero').textContent]")
        print('reads yes ->', st)
        await pg.evaluate("screenNotebook()"); await pg.wait_for_timeout(400)
        bx=await (await pg.query_selector_all('.n-cell canvas'))[1].bounding_box()
        await pg.mouse.move(bx['x']+20,bx['y']+20); await pg.mouse.down(); await pg.mouse.move(bx['x']+100,bx['y']+90,steps=5); await pg.mouse.up()
        await pg.reload(); await pg.wait_for_selector('.screen.open',timeout=15000); await pg.evaluate("screenNotebook()"); await pg.wait_for_timeout(400)
        print('notebook filled after reload:', await pg.inner_text('#nFilled'), 'errors', errs[:3])
        await b.close()
asyncio.run(main())
