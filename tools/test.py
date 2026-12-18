import asyncio, sys
from playwright.async_api import async_playwright
OUT='/home/claude/korean/shots/'
async def run(name, w, h):
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':w,'height':h})
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.goto('http://localhost:8765/index.html')
        await pg.wait_for_timeout(700); await pg.screenshot(path=OUT+name+'-0boot.png')
        await pg.wait_for_selector('.screen.open', timeout=15000)
        await pg.wait_for_timeout(600); await pg.screenshot(path=OUT+name+'-0welcome.png')
        await pg.click('[data-act="start"]'); await pg.wait_for_timeout(400); await pg.click('[data-key="minutes"][data-value="10"]'); await pg.screenshot(path=OUT+name+'-0setup.png')
        await pg.click('[data-act="go"]')
        await pg.wait_for_timeout(600); await pg.screenshot(path=OUT+name+'-1open.png')
        await pg.click('[data-go="lesson"]')
        seen=set(); n=0
        while n<80:
            n+=1
            await pg.wait_for_timeout(450)
            if await pg.query_selector('.screen.done'): break
            step=await pg.inner_text('.step-name')
            if step not in seen:
                seen.add(step); await pg.screenshot(path=OUT+name+'-2'+step.replace(' ','')+'.png')
            if await pg.query_selector('.tile') and not await pg.query_selector('.answers.locked'):
                tiles=await pg.query_selector_all('.tile')
                await tiles[n%len(tiles)].click(); await pg.wait_for_timeout(200)
                if 'ear-fb' not in seen:
                    seen.add('ear-fb'); await pg.screenshot(path=OUT+name+'-3earfeedback.png')
                await pg.click('[data-act="next"]'); continue
            for act in ['check','yes','next']:
                el=await pg.query_selector(f'.paper-foot [data-act="{act}"]')
                if el and await el.is_enabled():
                    if act=='check' and step=='WRITE IT':
                        box=await (await pg.query_selector('canvas')).bounding_box()
                        await pg.mouse.move(box['x']+40,box['y']+40); await pg.mouse.down(); await pg.mouse.move(box['x']+box['width']-40,box['y']+60,steps=5); await pg.mouse.move(box['x']+box['width']-50,box['y']+box['height']-40,steps=5); await pg.mouse.up()
                        await el.click(); await pg.wait_for_timeout(200); await pg.screenshot(path=OUT+name+'-4writecheck.png'); break
                    await el.click(); break
        await pg.wait_for_timeout(700); await pg.screenshot(path=OUT+name+'-5done.png')
        await pg.click('[data-act="home"]'); await pg.wait_for_timeout(500); await pg.screenshot(path=OUT+name+'-6openafter.png')
        await pg.click('[data-go="map"]:visible'); await pg.wait_for_timeout(400); await pg.screenshot(path=OUT+name+'-7map.png')
        await pg.click('[data-act="home"]'); await pg.wait_for_timeout(300); await pg.click('[data-go="path"]:visible'); await pg.wait_for_timeout(400); await pg.screenshot(path=OUT+name+'-8path.png')
        if w>760:
            await pg.click('[data-act="home"]'); await pg.wait_for_timeout(300); await pg.click('[data-go="notebook"]'); await pg.wait_for_timeout(500)
            cs=await pg.query_selector_all('.n-cell canvas')
            for i in [0,2,5,6]:
                bx=await cs[i].bounding_box()
                await pg.mouse.move(bx['x']+15,bx['y']+15); await pg.mouse.down(); await pg.mouse.move(bx['x']+bx['width']-15,bx['y']+20,steps=4); await pg.mouse.move(bx['x']+bx['width']-18,bx['y']+bx['height']-15,steps=4); await pg.mouse.up()
            await pg.screenshot(path=OUT+name+'-9notebook.png')
            await pg.click('[data-act="undo"]'); await pg.click('[data-act="next"]'); await pg.wait_for_timeout(300); await pg.screenshot(path=OUT+name+'-9notebook2.png')
        # overflow check
        ov=await pg.evaluate("document.documentElement.scrollWidth>innerWidth")
        print(name,'cards',n,'steps',sorted(seen),'hOverflow',ov,'errors',errs[:5])
        await b.close()
asyncio.run(run('pc',1440,900)); asyncio.run(run('ph',390,844))
