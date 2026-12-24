import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from 'playwright'
import {typography,contrast,labelTargets,livingPins} from './check-ui.mjs'

const viewports=[[1440,900],[390,844],[1920,1080],[375,812]]
// Independent expectations from the source catalog and the room brief.
const catalog=['W50','T12','S15','E27','E32','S19','S26','R28','P14','AB','STEP','Q1S']
const models=['W50','T12','R28','P14']
const scenes={
  living:['Living room',['W50','T12','P14'],['W50','P14'],'walk past'],
  corner:['Workout corner',['R28','P14'],['R28'],'8.7 sq ft'],
  apartment:['Apartment',['S15','Q1S'],['S15'],'5.7 sq ft'],
  bedroom:['Bedroom',['W50','P14'],['W50'],'7.7 sq ft']
}
const byMethod={'Under bed':['W50'],'Fold upright':['T12','S15','R28'],Corner:['E27','S19','S26'],'Fold compact':['P14','AB','STEP'],'Under desk':['E32']}
const byType={Walking:['W50','T12'],Cycling:['S15','E27','E32','S19','S26'],Rowing:['R28','Q1S'],Strength:['P14','AB','STEP']}

export async function checkBrowser(html,previewURL){
  const directory=previewURL?'/tmp/small-space-gym-v2/fixes':'/tmp/small-space-gym-v2/verify'
  const server=createServer((req,res)=>{
    if(req.url==='/favicon.ico')return res.writeHead(204).end()
    if(req.url!=='/')return res.writeHead(404).end()
    res.writeHead(200,{'content-type':'text/html; charset=utf-8'}).end(html)
  })
  let browser
  const report={started:new Date().toISOString(),runs:[],passed:false}
  await mkdir(directory,{recursive:true})
  try{
    if(previewURL){
      const response=await fetch(previewURL)
      assert.equal(response.status,200)
      assert(await response.text()===html,'Preview differs from the local build')
      report.preview=previewURL
    }else{
      server.listen(0,'127.0.0.1')
      await once(server,'listening')
    }
    const url=previewURL||'http://127.0.0.1:'+server.address().port+'/'
    browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
    report.browser='Chromium '+browser.version()
    for(const [width,height] of viewports){
      const run={width,height,flows:[],errors:[],screenshots:[],checks:0}
      report.runs.push(run)
      await verify(browser,url,run,directory)
      run.passed=true
      console.log(width+' × '+height+' passed ('+run.checks+' layout and interaction checkpoints)')
    }
    const offline=await browser.newPage({offline:true})
    const errors=[]
    offline.on('pageerror',e=>errors.push(e.message))
    await offline.goto(new URL('./MERACH-Small-Space-3D.html',import.meta.url).href)
    await offline.locator('[data-space=bedroom]').click()
    assert.equal(await offline.locator('.room-copy h3').innerText(),'Bedroom')
    assert.deepEqual(errors,[])
    report.offline=true
    await offline.close()
    report.passed=true
  }catch(error){
    report.failure=String(error.stack)
    throw error
  }finally{
    try{
      await browser?.close()
    }finally{
      if(server.listening){
        const closed=once(server,'close')
        server.close()
        server.closeAllConnections()
        await closed
      }
    }
    report.serverClosed=!server.listening
    report.finished=new Date().toISOString()
    await writeFile(join(directory,'report.json'),JSON.stringify(report,null,2)+'\n')
    console.log('Browser report:',join(directory,'report.json'))
  }
}

async function verify(browser,url,run,directory){
  const {width,height,errors,flows,screenshots}=run
  const mobile=width<768
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile})
  page.setDefaultTimeout(15000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  page.on('requestfailed',r=>errors.push('Request failed '+r.url().slice(0,160)))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url().slice(0,160))})
  const locate=selector=>page.locator(selector)
  const activate=locator=>mobile?locator.tap():locator.click()
  const click=selector=>activate(locate(selector))
  const press=(selector,name)=>activate(locate(selector).getByRole('button',{name,exact:true}))
  const text=selector=>locate(selector).innerText()
  const ids=()=>locate('#shop [data-product]').evaluateAll(items=>items.map(i=>i.dataset.product))
  const checkRows=async count=>assert.equal(await locate('#compare tbody tr').count(),count)
  const jump=async selector=>{
    await locate(selector).evaluate(el=>el.scrollIntoView({behavior:'instant'}))
  }
  const landed=async selector=>{
    await page.waitForFunction(sel=>{
      const el=document.querySelector(sel)
      if(!el || el!==document.activeElement)return false
      const top=el.getBoundingClientRect().top
      return top>=document.querySelector('.mv3-store-header').offsetHeight-1 && top<100
    },selector)
  }
  const audit=async (part,save=false)=>{
    await page.evaluate(async()=>{await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))})
    const issues=await page.evaluate(()=>{
      const bad=[]
      if(document.documentElement.scrollWidth>innerWidth)bad.push('document width '+document.documentElement.scrollWidth)
      for(const el of document.images)if(!el.complete||!el.naturalWidth)bad.push('image '+el.alt)
      for(const el of document.querySelectorAll('.pl-shell *')){
        if(![...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())||!el.getClientRects().length)continue
        const lh=getComputedStyle(el).lineHeight
        if(!/^\d+px$/.test(lh))bad.push(el.textContent.slice(0,24)+' line height '+lh)
      }
      for(const el of document.querySelectorAll('button,a,label,select,input[type=range]')){
        const rect=el.getBoundingClientRect()
        if(!rect.width||!rect.height||getComputedStyle(el).visibility==='hidden')continue
        const hint=el.textContent.trim().slice(0,30)||el.title||el.className
        if(rect.width<43.99||rect.height<43.99)bad.push(hint+' target '+rect.width+' x '+rect.height)
        if(!el.closest('.comparison-table,.pl-shelf')&&(rect.left<-.5||rect.right>innerWidth+.5))bad.push(hint+' outside viewport '+rect.left+'..'+rect.right)
      }
      return bad
    })
    assert.deepEqual(issues,[],width+' '+part+' layout: '+issues.join(', '))
    assert.deepEqual(errors,[],width+' '+part+': '+errors.join(', '))
    run.checks++
    if(save){
      const name=width+'-'+part+'.png'
      await page.screenshot({path:join(directory,name)})
      screenshots.push(name)
    }
  }
  const filter=async (key,value)=>{
    if(mobile)await locate('[data-select="'+key+'"]').selectOption(value)
    else await press('[data-filter="'+key+'"]',value)
  }
  const tour=async (id,room,from='#shop')=>{
    await click(from+' [data-try="'+id+'"]')
    if(room==='apartment'){
      assert.match(await text('.choose-position h1'),new RegExp('apartment.*'+id))
      assert.equal(await locate('[data-position]').count(),3)
      assert.equal(await locate('canvas').count(),0)
      await audit('apartment-choice',true)
      room='living'
      await click('[data-position=living]')
    }
    const preview=locate('#space-experience[data-location="'+room+'"][data-model-id="'+id+'"]')
    await preview.locator('canvas[data-ready=true][data-visible~="'+room+'-'+id+'"]').waitFor()
    assert.equal(await preview.locator('.sp-current small').innerText(),'MERACH '+id)
    assert.equal(await preview.locator('[data-room][aria-pressed=true]').innerText(),room==='corner'?'Gym corner':scenes[room][0])
    assert.equal(await preview.locator('[data-pin="'+id+'"].is-current').isVisible(),true)
    assert.match(await text('.sp-foot'),/door widths, under-bed obstacles, exercise clearance/)
    await audit('tour-'+room+'-'+id,true)
    if(id==='P14' && room==='bedroom'){
      await click('[data-room=all]')
      await locate('.is-all canvas[data-visible~="bedroom-P14"][data-visible*="living-"][data-visible*="corner-"]').waitFor()
      run.overviewPins=await labelTargets(page)
      await audit('whole-home',true)
      await click('[data-pin=bedroom]')
      await preview.locator('canvas[data-visible="bedroom-P14"]').waitFor()
      await click('[data-room=corner]')
      await locate('[data-location=corner] canvas[data-visible="corner-P14"]').waitFor()
      await audit('tour-corner-P14',true)
      await click('[data-room=bedroom]')
      await preview.locator('canvas[data-visible="bedroom-P14"]').waitFor()
    }
  }
  const close=async (dest)=>{
    await press('.pl-wiz','Back to campaign')
    await landed(dest)
  }
  try{
    // Inspect the actual View product target without leaving the test origin.
    await page.addInitScript(()=>{ window.open=(href)=>{ window.lastDestination=href } })
    await page.goto(url)
    await locate('.gym-hero').waitFor()
    assert.equal(await text('h1'),'A full home gym in a small space.')
    assert.equal(await text('.gym-copy p'),'Pick a room, explore equipment, and see how it fits before you buy.')
    assert.deepEqual(await ids(),catalog)
    assert.deepEqual(await locate('#shop [data-try]').evaluateAll(items=>items.map(i=>i.dataset.try)),models)
    const urls=await locate('#shop [data-product]').evaluateAll(items=>Object.fromEntries(items.map(i=>[i.dataset.product,i.querySelector('a').href])))
    assert.equal(new Set(Object.values(urls)).size,12)
    for(const link of Object.values(urls))assert.match(link,/^https:\/\/merach(fit|sport)\.com\/products\//)
    assert.equal(await locate('#shop [data-product] strong').count(),4)
    run.layout=await page.evaluate(()=>{
      const gaps=[...document.querySelectorAll('.gym-page main>section')].slice(1).map(el=>[el.id||'end',Math.round(el.getBoundingClientRect().top-el.previousElementSibling.getBoundingClientRect().bottom)])
      const steps=['s','m','l','xl'].map(k=>parseInt(getComputedStyle(document.querySelector('.gym-page')).getPropertyValue('--gap-'+k)))
      const cols=new Set([...document.querySelectorAll('[data-space]')].map(b=>b.offsetLeft)).size
      return {steps,gaps,cols}
    })
    assert.equal(run.layout.cols,mobile?2:4)
    const steps=mobile?[16,32,48,100]:width===1920?[40,64,96,160]:[32,48,80,120]
    assert.deepEqual(run.layout.steps,steps)
    assert.deepEqual(run.layout.gaps.map(([id])=>id),['rooms','fit','shop','compare','sets','apartment','faq','end'])
    assert.deepEqual(run.layout.gaps.map(([,size])=>size),[1,3,3,3,2,3,2,2].map(i=>steps[i]))
    run.typography=await typography(page)
    await audit('hero',true)
    const buttons=locate('.gym-hero button')
    assert.equal(await buttons.count(),2)
    for(const i of [0,1]){
      const b=buttons.nth(i)
      const colors=()=>b.evaluate(el=>{const s=getComputedStyle(el);return [s.backgroundColor,s.color,s.borderRadius]})
      assert.deepEqual(await colors(),[i?'rgb(255, 255, 255)':'rgb(0, 0, 0)',i?'rgb(17, 17, 17)':'rgb(255, 255, 255)','6px'])
      if(!mobile){
        await b.hover()
        await page.waitForTimeout(220)
        assert.deepEqual(await colors(),[i?'rgb(0, 0, 0)':'rgb(20, 195, 255)',i?'rgb(255, 255, 255)':'rgb(0, 0, 0)','6px'])
      }
    }
    await press('.gym-hero','Shop compact equipment')
    await landed('#shop')
    await audit('all-products',true)
    await jump('.gym-hero')
    await press('.gym-hero','Explore by Room')
    await landed('#rooms')
    assert.equal(await locate('.room-tiles button').count(),4)
    await audit('room-cards',true)
    if(mobile){
      await click('.mv3-store-menu')
      await click('.mv3-store-results a[href="#fit"]')
      await landed('#fit')
    }
    flows.push('Hero routing with motion enabled, room cards, source catalog and reference prices')
    // Exercise the reduced-motion path on all subsequent jumps.
    await page.emulateMedia({reducedMotion:'reduce'})
    for(const [room,[name,picks,pins,example]] of Object.entries(scenes)){
      await jump('#rooms')
      await click('[data-space='+room+']')
      await landed(mobile?'#room-detail':'#rooms')
      assert.equal(await text('.room-copy h3'),name)
      assert((await text('.room-copy')).includes(example))
      assert.equal(await text('.room-picks strong'),picks.join(' · '))
      assert.equal(await locate('#room-detail .gym-button').count(),1)
      assert.equal(await locate('#rooms [data-try]').count(),0)
      assert.equal(await locate('[data-hotspot]').count(),pins.length)
      await audit('room-'+room,true)
      for(const pin of pins){
        await click('[data-hotspot='+pin+']')
        await landed('#product-'+pin)
        assert.deepEqual(await ids(),picks)
        await jump('#room-detail')
      }
      await press('#rooms','Shop This Room')
      await landed('#shop')
      assert.deepEqual(await ids(),picks)
      assert.equal(await text('[data-filter-room]'),name)
      await audit('shop-'+room,true)
      if(room==='living'){
        await tour('W50',room)
        run.livingPins=await livingPins(page,mobile,audit)
        await close('#product-W50')
      }
      if(room==='living'||room==='corner'){
        const model=room==='living'?'T12':'R28'
        await tour(model,room)
        await close('#product-'+model)
      }
      if(room==='bedroom'){
        await tour('P14',room)
        assert.match(await text('.sp-info'),/P14 dimensions/)
        assert.equal(await locate('.sp-info dd').count(),0)
        await press('.sp-cta','View product')
        assert.equal(await page.evaluate(()=>window.lastDestination),urls.P14)
        await close('#product-P14')
        await tour('W50',room)
        const dims='50.2 × 22.2 × 6.1 in'
        assert.deepEqual(await locate('.sp-info dd').allInnerTexts(),[dims,dims])
        assert.match(await text('.sp-method'),/without folding/)
        await click('[data-mode="1"]')
        assert.equal(await text('.sp-info [data-current=true] dd'),dims)
        await click('.sp-unit')
        assert.deepEqual(await locate('.sp-info dd').allInnerTexts(),['127.5 × 56.4 × 15.5 cm','127.5 × 56.4 × 15.5 cm'])
        await click('.sp-unit')
        await click('[data-mode="0"]')
        const pin=locate('[data-pin=W50]')
        const before=await pin.getAttribute('style')
        const box=await locate('.sp-canvas canvas').boundingBox()
        await page.mouse.move(box.x+box.width*.28,box.y+box.height*.56)
        await page.mouse.down()
        await page.mouse.move(box.x+box.width*.7,box.y+box.height*.56,{steps:4})
        await page.mouse.up()
        await page.waitForFunction(s=>document.querySelector('[data-pin=W50]').getAttribute('style')!==s,before)
        await click('[data-view=storage]')
        if(!mobile){
          await locate('.sp-play').hover()
          await page.waitForTimeout(220)
          run.storageHover=await contrast(locate('.sp-play'))
          await audit('storage-hover',true)
        }
        await press('.sp-slider','Stored')
        await locate('.sp-slider input').evaluate(el=>{if(el.value!=='100')throw Error('Storage state')})
        await audit('storage',true)
        await click('[data-view=place]')
        await click('.sp-place')
        await press('.sp-editor','Rotate 90°')
        assert.equal(await locate('.sp-editor [aria-label=Undo]').isEnabled(),true)
        await press('.sp-editor','Undo')
        await audit('placement',true)
        await press('.sp-editor','Done')
        await click('[data-view=tour]')
        await click('[data-scheme="2"]')
        run.finePrint=await contrast(locate('.pl-fine'))
        run.disabledStep=await contrast(locate('.pl-wiz nav button:disabled:not([aria-current])'))
        await locate('.pl-fine').scrollIntoViewIfNeeded()
        await audit('floor-plans',true)
        run.plans={}
        for(const layout of mobile?['two','garage','one','studio']:['studio']){
          await click('[data-layout='+layout+']')
          await locate('.pl-stage canvas[data-ready=true]').waitFor()
          const names=await locate('.pl-location strong, .pl-selected-name strong').evaluateAll(items=>items.map(el=>({
            name:el.textContent,available:el.clientWidth,needed:el.scrollWidth,height:el.clientHeight
          })))
          assert.deepEqual(names.map(n=>n.name),[{two:'2 bedrooms',garage:'2-car garage',one:'1 bedroom',studio:'Studio'}[layout],'W50 NovaWalk TrekPad'])
          assert(names.every(n=>n.needed<=n.available&&n.height>0&&n.height<=20),JSON.stringify(names))
          run.plans[layout]=names
          await audit(layout,true)
          if(layout!=='studio')await click('.pl-location')
        }
        await click('[data-view="2d"]')
        await press('.pl-edit','Under bed')
        await locate('.pl-stashed').waitFor()
        run.underBed=await labelTargets(page,true)
        await audit('stashed-2d',true)
        await click('.pl-stashed')
        await press('.pl-edit','Retrieve')
        await locate('.pl-stashed').waitFor({state:'detached'})
        await click('[data-scheme="1"]')
        await locate('[data-location=bedroom] canvas[data-visible="bedroom-W50"]').waitFor()
        flows.push('Embedded Inter, integer line heights, pin hit targets before and after dragging, contrast, planner labels and W50 under-bed retrieval')
        await press('.sp-cta','Compare')
        await landed('#compare')
        await checkRows(1)
        assert.equal(await text('#compare tbody th'),'W50')
        await press('#compare','Reset')
        await jump('#shop')
      }
      await press('#shop','View all')
      await landed('#shop')
      assert.deepEqual(await ids(),catalog)
      assert.equal(await text('[data-space][aria-pressed=true]'),name)
      if(room==='apartment'){
        await jump('#fit')
        await press('#fit','Continue')
        await press('#fit','Continue')
        await landed('#fit')
        assert.equal(await locate('#fit input:checked').inputValue(),'apartment')
        await audit('finder-apartment',true)
        await press('#fit','Back')
        await press('#fit','Back')
        await tour('P14',room)
        await close('#product-P14')
      }
      flows.push(name+' · hotspots '+pins.join('/')+', Shop This Room '+picks.join('/')+', View all and room recall')
    }
    flows.push('WebGL visible meshes, model and room handoff, all rooms, View product target (no network), apartment prompt, W50 sizes/units, drag, storage, placement, rotate, undo and compare')
    for(const [key,values] of [['method',byMethod],['type',byType]]){
      for(const [value,matches] of Object.entries(values)){
        await filter(key,value)
        assert.deepEqual(await ids(),matches)
        await audit(key+'-'+value)
      }
      await filter(key,'All')
      assert.deepEqual(await ids(),catalog)
    }
    await filter('method','Under bed')
    await filter('type','Strength')
    assert.equal(await locate('.empty-selection').isVisible(),true)
    await press('#shop','View all')
    assert.deepEqual(await ids(),catalog)
    flows.push('Five storage and four activity filters, intersection, empty and clear states')
    await jump('#fit')
    await press('#fit','Skip to equipment')
    await landed('#shop')
    await jump('#fit')
    await click('#fit [value=Walking]')
    await press('#fit','Continue')
    await click('#fit [value="Under bed"]')
    await press('#fit','Continue')
    await landed('#fit')
    assert.equal(await locate('#fit input:checked').inputValue(),'bedroom')
    await audit('finder-room',true)
    await click('#fit [value=corner]')
    assert.equal(await locate('#fit input:checked').inputValue(),'corner')
    await click('#fit [value=bedroom]')
    await press('#fit','See my recommendations')
    await landed('#fit')
    assert.deepEqual(await locate('[data-result]>b').allInnerTexts(),['Your pick','Another option','Matching set'])
    assert.deepEqual(await locate('[data-result]').evaluateAll(els=>els.map(el=>el.dataset.result)),['W50','T12','pair'])
    assert.equal(await text('[data-result=pair] h3'),'W50 + P14')
    assert.match(await text('#fit'),/Measure the actual opening/)
    await audit('finder-results',true)
    await tour('T12','bedroom','#fit')
    await close('#fit')
    await press('[data-result=T12]','Compare')
    await landed('#compare')
    await checkRows(2)
    await press('#compare','Reset')
    flows.push('Finder skip, Apartment and editable Bedroom preselection, W50 / T12 / W50 + P14 results, T12 in bedroom and compare')
    await checkRows(12)
    assert.equal(await locate('#compare thead th').count(),8)
    assert.deepEqual((await locate('#compare tr').filter({hasText:'P14'}).locator('td').allInnerTexts()).slice(0,2),['Check product guide','Check product guide'])
    for(const id of ['W50','P14','R28'])await click('#compare [value='+id+']')
    await checkRows(3)
    assert.equal(await locate('#compare input:disabled').count(),9)
    run.disabledComparison=await contrast(locate('.comparison-select label:has(:disabled)').first())
    await audit('three-models',true)
    if(mobile){
      const table=locate('.comparison-table')
      await table.evaluate(el=>{el.scrollLeft=el.scrollWidth})
      assert(await table.evaluate(el=>el.scrollLeft>0 && el.querySelector('td:last-child').getBoundingClientRect().right<=innerWidth))
      await table.evaluate(el=>{el.scrollLeft=0})
    }
    await press('#compare','Reset')
    await checkRows(12)
    assert.equal(await locate('#compare input:checked').count(),0)
    await jump('#sets')
    assert.deepEqual(await locate('.gym-sets article').evaluateAll(cards=>cards.map(c=>[...c.querySelectorAll('a')].map(a=>a.href))),[['W50','P14'],['S15','P14'],['R28','AB'],['P14','STEP']].map(pair=>pair.map(id=>urls[id])))
    await audit('sets',true)
    flows.push('Compare 12 → 3 and nine locked → Reset 12, P14 unverified, four two-item sets')
    for(const [section,n] of [['apartment',6],['faq',5]]){
      await jump('#'+section)
      if(section==='apartment')assert.match(await text('#apartment'),/no verified decibel comparison.*No model is guaranteed silent/)
      const items=locate('#'+section+' .gym-questions button')
      assert.equal(await items.count(),n)
      await audit(section,true)
      for(const item of await items.all()){
        await activate(item)
        assert.equal(await item.getAttribute('aria-expanded'),'true')
        assert.equal(await locate('#'+section+' [aria-expanded=true]').count(),1)
      }
    }
    await jump('.gym-end')
    assert.equal(await locate('.gym-end').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(0, 0, 0)')
    await audit('end',true)
    await press('.gym-end','Start the finder')
    await landed('#fit')
    assert.equal(await locate('#fit [value=Walking]').isVisible(),true)
    await click('#room-detail .gym-button')
    await landed('#shop')
    assert.deepEqual(await ids(),['W50','P14'])
    await jump('.gym-end')
    await press('.gym-end','Shop all compact equipment')
    await landed('#shop')
    assert.deepEqual(await ids(),catalog)
    flows.push('Six apartment questions, five FAQs, both closing actions including clear room filter')
    await click('header [aria-label="Switch to Chinese"]')
    await jump('#rooms')
    assert.equal(await text('.room-copy h3'),'卧室')
    await audit('zh',true)
    flows.push('Language switch keeps selected room')
  }catch(error){
    await page.screenshot({path:join(directory,width+'-failure.png')}).catch(()=>{})
    run.failure=String(error.stack)
    throw error
  }finally{
    await page.close()
  }
}
