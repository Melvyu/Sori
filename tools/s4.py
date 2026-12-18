import asyncio, datetime
from playwright.async_api import async_playwright
OUT='/home/claude/korean/shots/'
FAKE="""window.claude={use:n=>Promise.resolve(n==='dictation'?(()=>{let p,f,s;return{onPartial:x=>p=x,onFinal:x=>f=x,onState:x=>s=x,start:()=>{s({state:'listening'});setTimeout(()=>{f({text:'집에 가요'});s({state:'idle'})},300);return Promise.resolve()},stop:()=>Promise.resolve()}})():null)};"""
async def run(name,w,h):
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':w,'height':h}); await ctx.add_init_script(FAKE)
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        y=(datetime.date.today()-datetime.timedelta(days=1)).isoformat()
        await pg.goto('http://localhost:8765/index.html')
        await pg.evaluate("s=>{localStorage.clear();localStorage.setItem('sori.v1',JSON.stringify({items:{},state:s}))}",{'dayDone':8,'wordDone':2,'lastDone':y,'setup':True,'minutes':10,'u':1})
        await pg.reload(); await pg.wait_for_selector('.screen.open',timeout=15000); await pg.wait_for_timeout(600)
        await pg.screenshot(path=OUT+name+'-y-open9.png'); await pg.click('[data-go="lesson"]'); seen=set(); n=0
        while n<40:
            n+=1; await pg.wait_for_timeout(300)
            if await pg.query_selector('.screen.done'): break
            step=(await pg.inner_text('.step-name')).replace(' ','')
            if step not in seen: seen.add(step); await pg.screenshot(path=OUT+name+'-y-'+step+'.png')
            ck=await pg.query_selector('.paper-foot [data-act="check"]')
            if ck:
                await ck.click(); await pg.wait_for_timeout(200)
                if 'rd' not in seen: seen.add('rd'); await pg.screenshot(path=OUT+name+'-y-readfb.png')
                await pg.click('[data-act="yes"]'); continue
            nx=await pg.query_selector('.paper-foot [data-act="next"]')
            if nx and await nx.is_enabled(): await nx.click()
        await pg.wait_for_timeout(600); await pg.screenshot(path=OUT+name+'-y-done9.png')
        # write card stroke order: go to day 1 write step directly
        await pg.evaluate("startSession(1,false)"); await pg.wait_for_timeout(300)
        await pg.evaluate("session.index=session.cards.findIndex(c=>c.step==='write');renderCard()"); await pg.wait_for_timeout(2600)
        await pg.screenshot(path=OUT+name+'-y-strokes.png')
        # recall with mic
        await pg.evaluate("session=buildWordSession(1);session.index=session.cards.findIndex(c=>c.step==='recall');renderCard()"); await pg.wait_for_timeout(400)
        m=await pg.query_selector('.mic')
        if m: await m.click(); await pg.wait_for_timeout(900)
        await pg.screenshot(path=OUT+name+'-y-mic.png')
        if w>760:
            await pg.evaluate("session=null;screenNotebook()"); await pg.wait_for_timeout(3500); await pg.screenshot(path=OUT+name+'-y-nb.png')
        print(name,'cards',n,sorted(seen),'mic shown',bool(m),'errors',errs[:3]); await b.close()
asyncio.run(run('pc',1440,900)); asyncio.run(run('ph',390,844))
