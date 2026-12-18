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
        await pg.evaluate("localStorage.setItem('sori.v1',JSON.stringify({items:{},state:{dayDone:7,lastDone:'',hand:'right',sounds:true,slow:false,minutes:10,setup:true,u:1}}))")
        await pg.reload(); await pg.wait_for_selector('.screen.open',timeout=15000); await pg.wait_for_timeout(700)
        y1=await pg.evaluate("document.querySelector('.confetti i').getBoundingClientRect().top"); await pg.wait_for_timeout(1000)
        y2=await pg.evaluate("document.querySelector('.confetti i').getBoundingClientRect().top")
        await pg.screenshot(path=OUT+name+'-d8open.png'); await pg.click('[data-go="lesson"]'); seen=set(); n=0
        while n<60:
            n+=1; await pg.wait_for_timeout(400)
            if await pg.query_selector('.screen.done'): break
            step=await pg.inner_text('.step-name')
            if step not in seen: seen.add(step); await pg.screenshot(path=OUT+name+'-d8'+step.replace(' ','')+'.png')
            if await pg.query_selector('.tile') and not await pg.query_selector('.answers.locked'):
                ts=await pg.query_selector_all('.tile'); await ts[n%len(ts)].click(); await pg.wait_for_timeout(200)
                if 'fb' not in seen: seen.add('fb'); await pg.screenshot(path=OUT+name+'-d8fb.png')
                await pg.click('[data-act="next"]'); continue
            for act in ['check','yes','next']:
                el=await pg.query_selector(f'.paper-foot [data-act="{act}"]')
                if el and await el.is_enabled(): await el.click(); break
        await pg.wait_for_timeout(600); await pg.screenshot(path=OUT+name+'-d8done.png')
        print(name,'cards',n,sorted(seen),'confetti moved',round(y2-y1,1),'errors',errs[:3]); await b.close()
asyncio.run(run('pc',1440,900)); asyncio.run(run('ph',390,844))
