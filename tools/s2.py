import asyncio
from playwright.async_api import async_playwright
OUT='/home/claude/korean/shots/'
async def run(name,w,h):
    errs=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':w,'height':h})
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/index.html')
        await pg.evaluate("localStorage.setItem('sori.v1',JSON.stringify({items:{},state:{dayDone:9,wordDone:0,lastDone:'',hand:'right',sounds:true,slow:false,minutes:15,setup:true,u:1}}))")
        await pg.reload(); await pg.wait_for_selector('.screen.open',timeout=15000); await pg.wait_for_timeout(700)
        await pg.screenshot(path=OUT+name+'-s2open.png'); await pg.click('[data-go="words"]'); seen=set(); n=0
        while n<70:
            n+=1; await pg.wait_for_timeout(450)
            if await pg.query_selector('.screen.done'): break
            step=(await pg.inner_text('.step-name')).replace(' ','')
            if step not in seen: seen.add(step); await pg.screenshot(path=OUT+name+'-s2'+step+'.png')
            if await pg.query_selector('.piece:not(.used)'):
                for k in range(1,6):
                    el=await pg.query_selector(f'.piece[data-k="{k}"]:not(.used)')
                    if el: await el.click(); await pg.wait_for_timeout(120)
                await pg.wait_for_timeout(200)
                if 'bfb' not in seen: seen.add('bfb'); await pg.screenshot(path=OUT+name+'-s2buildfb.png')
            el=await pg.query_selector('.option:not(.right):not(.wrong)')
            if el and not await pg.query_selector('.option.right'):
                await el.click(); await pg.wait_for_timeout(200)
                if 'sfb' not in seen: seen.add('sfb'); await pg.screenshot(path=OUT+name+'-s2stylefb.png')
            ck=await pg.query_selector('.paper-foot [data-act="check"]')
            if ck:
                await ck.click(); await pg.wait_for_timeout(250)
                if 'rfb' not in seen: seen.add('rfb'); await pg.screenshot(path=OUT+name+'-s2recallfb.png')
                await pg.click('[data-level="2"]'); continue
            nx=await pg.query_selector('.paper-foot [data-act="next"]')
            if nx and await nx.is_enabled(): await nx.click()
        await pg.wait_for_timeout(700); await pg.screenshot(path=OUT+name+'-s2done.png')
        ov=await pg.evaluate("document.documentElement.scrollWidth>innerWidth")
        print(name,'cards',n,sorted(seen),'overflow',ov,'errors',errs[:3]); await b.close()
asyncio.run(run('pc',1440,900)); asyncio.run(run('ph',390,844))
