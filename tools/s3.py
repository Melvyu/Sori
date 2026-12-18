import asyncio, json
from playwright.async_api import async_playwright
OUT='/home/claude/korean/shots/'
TODAY=None
async def boot(b,w,h,state,items=None):
    pg=await b.new_page(viewport={'width':w,'height':h}); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto('http://localhost:8765/index.html')
    await pg.evaluate("([s,i])=>{localStorage.clear();localStorage.setItem('sori.v1',JSON.stringify({items:i||{},state:s}))}",[state,items or {}])
    await pg.reload(); await pg.wait_for_selector('#app:not([hidden]) .screen',timeout=15000); await pg.wait_for_timeout(500)
    return pg,errs
def dk(off=0):
    import datetime; d=datetime.date.today()+datetime.timedelta(days=off); return d.isoformat()
async def run(name,w,h):
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        base={'dayDone':9,'wordDone':30,'lastDone':dk(-1),'hand':'right','sounds':True,'slow':False,'minutes':15,'setup':True,'u':1}
        items={'s-1-0':{'ch':'s-1-0','step':2,'due':dk(0),'seen':True,'miss':[]},'l-3131':{'ch':'ㄱ','step':1,'due':dk(0),'seen':True,'miss':[dk(-5),dk(-3),dk(-1)]}}
        pg,errs=await boot(b,w,h,base,items)
        await pg.screenshot(path=OUT+name+'-x-open.png')
        await pg.click('[data-go="scenes"]:visible'); await pg.wait_for_timeout(400); await pg.screenshot(path=OUT+name+'-x-scenes.png')
        await pg.click('.sc-card >> nth=0'); await pg.wait_for_timeout(400)
        await pg.click('.tok >> nth=0'); await pg.wait_for_timeout(300); await pg.screenshot(path=OUT+name+'-x-scene.png')
        add=await pg.query_selector('.tok-panel [data-act="add"]')
        if add: await add.click()
        await pg.click('[data-act="next"]'); await pg.wait_for_timeout(300); await pg.click('[data-act="next"]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path=OUT+name+'-x-scene3.png')
        await pg.click('.close'); await pg.wait_for_timeout(300); await pg.click('[data-act="lines"]'); await pg.wait_for_timeout(300)
        await pg.fill('#mlText','진짜 괜찮아요?'); await pg.click('[data-act="go"]'); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=OUT+name+'-x-lines.png')
        await pg.click('.close'); await pg.wait_for_timeout(300); await pg.click('[data-act="home"]'); await pg.wait_for_timeout(300)
        await pg.click('[data-go="wordsroom"]:visible'); await pg.wait_for_timeout(400); await pg.screenshot(path=OUT+name+'-x-words.png', full_page=False)
        await pg.click('[data-act="review"]'); await pg.wait_for_timeout(500); await pg.screenshot(path=OUT+name+'-x-rescue.png')
        print(name,'rooms errors',errs[:3])
        # path + check
        pg2,e2=await boot(b,w,h,base,{})
        await pg2.click('[data-go="path"]:visible'); await pg2.wait_for_timeout(300); await pg2.screenshot(path=OUT+name+'-x-path.png')
        await pg2.click('[data-act="check"]'); n=0
        while n<90:
            n+=1; await pg2.wait_for_timeout(300)
            if await pg2.query_selector('.screen.done'): break
            if await pg2.query_selector('.tile') and not await pg2.query_selector('.answers.locked'):
                ts=await pg2.query_selector_all('.tile'); await ts[0].click(); await pg2.click('[data-act="next"]'); continue
            for act in ['check','yes','next']:
                el=await pg2.query_selector(f'.paper-foot [data-act="{act}"]')
                if el and await el.is_enabled(): await el.click(); break
        await pg2.wait_for_timeout(500); await pg2.screenshot(path=OUT+name+'-x-checkdone.png'); print(name,'check cards',n,'errors',e2[:3])
        # early end: day 1, always wrong
        pg3,e3=await boot(b,w,h,{**base,'dayDone':0,'wordDone':0,'lastDone':''},{})
        await pg3.click('[data-go="lesson"]'); n=0
        while n<60:
            n+=1; await pg3.wait_for_timeout(250)
            if await pg3.query_selector('.screen.done'): break
            if await pg3.query_selector('.tile') and not await pg3.query_selector('.answers.locked'):
                ts=await pg3.query_selector_all('.tile:not([data-ch])') or []
                wrong=await pg3.evaluate("(()=>{const c=[...document.querySelectorAll('.tile')];return c.length})()")
                await pg3.evaluate("(()=>{const t=[...document.querySelectorAll('.tile')];t[t.length-1].click()})()")
                await pg3.click('[data-act="next"]'); continue
            for act in ['check','no','next']:
                el=await pg3.query_selector(f'.paper-foot [data-act="{act}"]')
                if el and await el.is_enabled(): await el.click(); break
        await pg3.wait_for_timeout(500); await pg3.screenshot(path=OUT+name+'-x-early.png'); print(name,'early cards',n,'errors',e3[:3])
        # welcome back after a break + words empty + error screen
        pg4,e4=await boot(b,w,h,{**base,'dayDone':3,'wordDone':0,'lastDone':dk(-10)},{'l-3131':{'ch':'ㄱ','step':2,'due':dk(-3),'seen':True,'miss':[]}})
        await pg4.screenshot(path=OUT+name+'-x-back.png')
        await pg4.evaluate("screenWords()"); await pg4.wait_for_timeout(300); await pg4.screenshot(path=OUT+name+'-x-wempty.png')
        await pg4.evaluate("screenError()"); await pg4.wait_for_timeout(300); await pg4.screenshot(path=OUT+name+'-x-error.png')
        await pg4.evaluate("screenOffline()"); await pg4.wait_for_timeout(300); await pg4.screenshot(path=OUT+name+'-x-offline.png')
        print(name,'misc errors',e4[:3])
        await b.close()
asyncio.run(run('pc',1440,900)); asyncio.run(run('ph',390,844))
