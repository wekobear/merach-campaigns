import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {chromium} from 'playwright'

const directory='/tmp/small-space-gym-intuitive/verify'
const viewports=[[1920,1080],[390,844],[375,812],[1440,900]]
const models=['W50','T12','R28','P14']
const catalog=[...models,'S15','E27','E32','AB','STEP','Q1S','S19','S26']
const facets={
  room:{bedroom:['W50','P14'],living:['W50','T12','P14'],corner:['R28','P14'],apartment:['S15','Q1S']},
  method:{'Under bed':['W50'],'Fold upright':['T12','R28','S15'],Corner:['E27','S19','S26'],'Fold compact':['P14','AB','STEP'],'Under desk':['E32']},
  type:{Walking:['W50','T12'],Cycling:['S15','E27','E32','S19','S26'],Rowing:['R28','Q1S'],Strength:['P14','AB','STEP']}
}
const sizes={
  W50:['50.2 × 22.2 × 6.1 in','50.2 × 22.2 × 6.1 in'],
  T12:['55.1 × 27.6 × 45.7 in','25.6 × 27.6 × 49.2 in'],
  R28:['72.6 × 17.3 × 28 in','20.9 × 17.3 × 37.6 in']
}
const merge=[
  ['首页大图与反复导购','① 3D Studio','标题后直接操作，无过渡页'],
  ['01 按房间选购','① 3D Studio','三个场景联动目录。公寓胶囊直达噪声问答'],
  ['02 全屋、收纳、摆放分屏','① 3D Studio','单画布、四机型、三视角，直接拖拽与一键收纳'],
  ['03 三步问答','② Shop equipment','即时筛选与 Quick match，共用原商品卡'],
  ['04 目录','② Shop equipment','12 款各一份，四张原图可返回同一画布'],
  ['05 静态表与搭配卡','② Shop equipment','2–3 款对比抽屉、重置与单行搭配提示'],
  ['06 公寓指南与 07 FAQ','③ Apartment & Space FAQ','两组按需展开，黑色页尾直接返回舞台或全目录']
]

export async function checkBrowser(html){
  const report={started:new Date().toISOString(),runs:[],merge,passed:false}
  const server=createServer((req,res)=>{
    if(req.url==='/favicon.ico')return res.writeHead(204).end()
    if(req.url!=='/')return res.writeHead(404).end()
    res.writeHead(200,{'content-type':'text/html; charset=utf-8'}).end(html)
  })
  let browser
  await mkdir(directory,{recursive:true})
  try{
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
    const url='http://127.0.0.1:'+server.address().port+'/'
    browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
    report.browser='Chromium '+browser.version()
    for(const [width,height] of viewports){
      const run={width,height,flows:[],errors:[],screenshots:[],checks:0,minContrast:Infinity,minTarget:Infinity}
      report.runs.push(run)
      await verify(browser,url,run)
      run.passed=true
      console.log(width+' × '+height+' passed ('+run.checks+' visual and interaction checks)')
    }
    report.comparison=await checkComparison(browser,url,html,directory)
    const offline=await browser.newPage({offline:true,reducedMotion:'reduce'})
    const errors=[]
    monitor(offline,errors)
    const file=new URL('MERACH-Small-Space-3D.html',import.meta.url).href
    await offline.goto(file)
    await offline.locator('canvas[data-visible=bedroom-W50]').waitFor()
    await offline.locator('[data-model=P14]').click()
    await offline.locator('canvas[data-visible=bedroom-P14]').waitFor()
    assert.match(await offline.locator('.measure').innerText(),/Verify P14 dimensions/)
    await offline.goto(file+'?scheme=2&sku=W50&layout=studio')
    await offline.locator('.pl-stage canvas[data-ready=true]').waitFor({timeout:8000})
    await offline.locator('.pl-store').click()
    await offline.locator('[data-pad=primary]').waitFor()
    await offline.locator('.pl-store').click()
    await offline.locator('[data-pad=primary]').waitFor({state:'detached'})
    await offline.locator('[data-scheme="1"]').click()
    await offline.locator('canvas[data-visible=bedroom-W50]').waitFor()
    assert.deepEqual(errors,[])
    report.offline=true
    await offline.close()
    report.passed=true
  }catch(error){
    report.failure=String(error.stack)
    throw error
  }finally{
    try{await browser?.close()}finally{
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
    const summary=[
      '# MERACH 小空间健身 · 极简版验收','',
      report.passed?'全部通过。':'未通过，见 report.json。','',
      report.browser+'，Playwright 临时回环服务'+(report.serverClosed?'已关闭。':'未确认关闭。')+(report.offline?'离线单文件与独立户型编辑器通过。':'离线检查未完成。'),'',
      '## 合并删减对照表：原 7 块 → 现 3 块','',
      '| 原区块 | 现区域 | 合并方式 |','|---|---|---|',...merge.map(row=>'| '+row.join(' | ')+' |'),'',
      '## 桌面与触控模拟','',
      '| 视口 | 检查点 | 最小热区边长 | 最低文本对比度 | W50 收纳中间帧 | 结果 |',
      '|---|---:|---:|---:|---:|---|',
      ...report.runs.map(r=>'| '+[r.width+' × '+r.height,r.checks,Math.round(r.minTarget)+' px',r.minContrast.toFixed(2)+':1',r.animation?.samples??0,r.passed?'通过':'未通过'].join(' | ')+' |'),
      '',...comparisonSummary(report.comparison),
      '', '通过条件包括零横向溢出、零坏图、零 console.error、零请求失败与 HTTP 错误、整数像素字号与行高、可见控件至少 44 × 44 px。逐状态检查文字与背景色，对桌面关键交互另测实际悬停色。','',
      '截图取实际 WebGL 画布，另查中心区域非单色像素。收纳中间帧统计基于渲染时记录的状态，不代表设备帧率或真实购买效果。手机用 Chromium 触控模拟。商品链接与离线源目录核对，未访问外站。','',
      '12 款中只有 W50、T12、R28、P14 带原图和美国参考价。P14 仅形态示意，规格待确认。占地按机身计算，实际通道、运动净空和收纳方向需另核实。','',
      ...report.runs.flatMap(r=>['### '+r.width+' px','',...r.flows.map(f=>'- '+f),'',...r.screenshots.map(n=>'['+n+']('+n+')'),''])
    ]
    await writeFile(join(directory,'report.md'),summary.join('\n'))
    console.log('Browser report:',join(directory,'report.md'))
  }
}

function monitor(page,errors){
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  page.on('requestfailed',r=>errors.push('Request failed '+r.url().slice(0,160)))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url().slice(0,160))})
}

// Executed in Chromium, using computed colors rather than design-token values.
function inspect(){
  const issues=[],root=document.documentElement
  let minContrast=Infinity,minTarget=Infinity
  const rgb=s=>s.match(/[.\d]+/g).map(Number)
  const luminance=values=>values.slice(0,3).map(v=>v/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4)
    .reduce((sum,n,i)=>sum+[.2126,.7152,.0722][i]*n,0)
  if(root.scrollWidth>innerWidth)issues.push('Page width '+root.scrollWidth)
  if(!document.fonts.check('16px "Merach Inter"'))issues.push('Embedded font did not load')
  for(const img of document.images)if(!img.complete||!img.naturalWidth)issues.push('Broken '+img.alt)
  const targets=[]
  for(const el of document.querySelectorAll('.gym *')){
    const r=el.getBoundingClientRect()
    if(!r.width||!r.height||el.closest('[inert]')||el instanceof SVGElement)continue
    const s=getComputedStyle(el),hint=el.textContent.trim().slice(0,36)||el.title||el.className
    if(s.visibility==='hidden')continue
    if(el.matches('a,button,select')){
      minTarget=Math.min(minTarget,r.width,r.height)
      if(r.width<44||r.height<44)issues.push(hint+' target '+r.width+' x '+r.height)
      if(r.left<-.5||r.right>innerWidth+.5)issues.push(hint+' offscreen')
      if(el.scrollWidth>el.clientWidth+1)issues.push(hint+' clipped')
      if(el.closest('#studio')||el.closest('.compare-bar'))targets.push([el,r])
    }
    if(![...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&!el.matches('select'))continue
    if(!s.fontFamily.startsWith('"Merach Inter"'))issues.push(hint+' fallback '+s.fontFamily)
    if(![s.fontSize,s.lineHeight].every(v=>/^\d+px$/.test(v)))issues.push(hint+' typography '+s.fontSize+' '+s.lineHeight)
    let bg=[255,255,255]
    for(let at=el;at;at=at.parentElement){
      const style=getComputedStyle(at),color=rgb(style.backgroundColor)
      if(color.length===3||color[3]===1){bg=color;break}
      if(at.classList.contains('theatre')){bg=[239,238,234];break}
    }
    const a=luminance(rgb(s.color)),b=luminance(bg)
    const ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05)
    minContrast=Math.min(minContrast,ratio)
    if(ratio<4.5)issues.push(hint+' contrast '+ratio.toFixed(2))
  }
  for(const [i,[el,a]] of targets.entries()){
    for(const [other,b] of targets.slice(i+1)){
      if(Math.min(a.right,b.right)-Math.max(a.x,b.x)>.1&&Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y)>.1)
        issues.push('Overlap '+el.outerHTML.slice(0,50)+' / '+other.outerHTML.slice(0,50))
    }
    const x=a.x+a.width/2,y=a.y+a.height/2
    if(y>=0&&y<innerHeight&&!document.querySelector('dialog[open]')&&!el.disabled&&!el.contains(document.elementFromPoint(x,y)))
      issues.push('Blocked '+el.outerHTML.slice(0,60))
  }
  const stage=document.querySelector('.stage').getBoundingClientRect()
  for(const pin of document.querySelectorAll('[data-pin]')){
    const r=pin.getBoundingClientRect()
    if(getComputedStyle(pin).visibility!=='visible'||r.x<stage.x||r.y<stage.y||r.bottom>stage.bottom||r.right>stage.right)issues.push('Pin out of bounds')
  }
  return {minContrast,minTarget,issues}
}

async function verify(browser,url,run){
  const {width,height,errors,flows,screenshots}=run
  const mobile=width<768
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile})
  page.setDefaultTimeout(8500)
  monitor(page,errors)
  const loc=selector=>page.locator(selector)
  const click=async selector=>{
    const target=loc(selector)
    await target.evaluate(el=>{
      const r=el.getBoundingClientRect()
      const bar=document.querySelector('.compare-bar[data-floating]')
      const limit=bar&&!el.closest('.compare-bar,dialog')?bar.getBoundingClientRect().top:innerHeight
      if(r.top<0||r.bottom>limit)el.scrollIntoView({block:'nearest',behavior:'instant'})
    })
    await (mobile?target.tap():target.click())
  }
  const text=sel=>loc(sel).innerText()
  const ids=()=>loc('[data-product]').evaluateAll(items=>items.map(i=>i.dataset.product))
  const select=(key,value)=>loc('[data-select='+key+']').selectOption(value)
  const wait=async(room,sku,stored=0)=>{
    await loc('canvas[data-ready=true][data-motion=idle][data-visible="'+room+'-'+sku+'"][data-stored="'+stored+'"]').waitFor()
    assert.equal(await loc('[data-pin='+sku+']').count(),1)
    assert.equal(await loc('[data-model][aria-pressed=true]').getAttribute('data-model'),sku)
    assert.equal(await loc('[data-room][aria-pressed=true]').getAttribute('data-room'),room)
    assert.equal(await loc('[data-mode][aria-pressed=true]').getAttribute('data-mode'),String(stored))
  }
  const audit=async(part,save=false)=>{
    const {issues,minContrast,minTarget}=await page.evaluate(inspect)
    run.minContrast=Math.min(run.minContrast,minContrast)
    run.minTarget=Math.min(run.minTarget,minTarget)
    assert.deepEqual(issues,[],width+' '+part+' '+issues.join(', '))
    assert.deepEqual(errors,[],width+' '+part+': '+errors.join(', '))
    run.checks++
    if(save){
      const name=width+'-'+part+'.png'
      await page.screenshot({path:join(directory,name)})
      screenshots.push(name)
    }
  }
  const arrive=async selector=>{
    await page.waitForFunction(sel=>{
      const target=document.querySelector(sel)
      const r=target.getBoundingClientRect()
      return document.activeElement===target&&r.y>=-48&&(r.y<64||r.y<innerHeight/2&&scrollY+innerHeight>=document.documentElement.scrollHeight-1)
    },selector)
    await page.waitForTimeout(100)
  }
  const drag=async(selector,dx,dy,at=.5)=>{
    const rect=await loc(selector).boundingBox()
    const x=rect.x+rect.width*at,y=rect.y+rect.height*.5
    if(mobile){
      const session=await page.context().newCDPSession(page)
      const dispatch=(type,points)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:points})
      await dispatch('touchStart',[{x,y}])
      for(let i=1;i<=5;i++){
        await dispatch('touchMove',[{x:x+dx*i/5,y:y+dy*i/5}])
        await page.waitForTimeout(32)
      }
      await dispatch('touchEnd',[])
      await session.detach()
    }else{
      await page.mouse.move(x,y)
      await page.mouse.down()
      await page.mouse.move(x+dx,y+dy,{steps:5})
      await page.mouse.up()
    }
    await page.waitForTimeout(120)
  }
  try{
    await page.goto(url)
    await wait('bedroom','W50')
    await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(img=>img.decode()))})
    assert.equal(await text('h1'),'A full home gym in a small space.')
    assert.equal(await loc('main>section').count(),3)
    assert.equal(await loc('canvas').count(),1)
    assert.deepEqual(await ids(),catalog)
    assert.deepEqual(await loc('#shop [data-try]').evaluateAll(items=>items.map(i=>i.dataset.try)),models)
    assert.deepEqual(await loc('.product-actions strong').allTextContents(),['$299.99','$399.99','$259.99','$189.99'])
    const urls=await loc('[data-product]').evaluateAll(list=>Object.fromEntries(list.map(el=>[el.dataset.product,el.querySelector('a').href])))
    assert.equal(new Set(Object.values(urls)).size,12)
    for(const u of Object.values(urls))assert.match(u,/^https:\/\/merach(fit|sport)\.com\/products\//)
    const buy=await loc('.buy').boundingBox()
    assert(buy.y+buy.height<=height,'Purchase controls above fold')
    assert.equal(await loc('.questions [aria-expanded=true]').count(),0)
    assert.equal(await loc('.questions button').count(),6)
    assert.equal(await loc('[data-pin]').evaluate(el=>getComputedStyle(el).touchAction),'none')
    assert.equal(await loc('canvas').evaluate(el=>getComputedStyle(el).touchAction),'pan-y')
    const tip=await loc('.space-tip').boundingBox()
    assert(tip.y+tip.height<=height,'Space tip above fold')
    await audit('studio',true)
    const png=await loc('.stage').screenshot()
    run.pixelColors=await page.evaluate(async src=>{
      const image=new Image()
      image.src='data:image/png;base64,'+src
      await image.decode()
      const canvas=document.createElement('canvas')
      canvas.width=160;canvas.height=100
      const ctx=canvas.getContext('2d')
      ctx.drawImage(image,image.width*.28,image.height*.26,image.width*.44,image.height*.58,0,0,160,100)
      return new Set(new Uint32Array(ctx.getImageData(0,0,160,100).data.buffer)).size
    },png.toString('base64'))
    assert(run.pixelColors>500,'Empty WebGL viewport')
    assert(await loc('canvas').evaluate(c=>!c.getContext('webgl2').isContextLost()))
    flows.push('首屏渲染、单画布、12 款链接、4 张原图及参考价、字体和热区')
    if(!mobile){
      const checkHover=async(sel,bg,color)=>{
        await loc(sel).hover()
        await page.waitForTimeout(240)
        const result=await loc(sel).evaluate(el=>{
          const s=getComputedStyle(el)
          return [s.backgroundColor,s.color,s.borderRadius]
        })
        assert.deepEqual(result,[bg,color,'6px'],sel+' hover')
        await audit('hover '+sel)
      }
      await checkHover('.buy .solid','rgb(20, 195, 255)','rgb(0, 0, 0)')
      await checkHover('.buy .stroked','rgb(0, 0, 0)','rgb(255, 255, 255)')
      for(const s of ['.apt','.unit','[data-view=storage]','[data-mode="1"]','[data-model=T12]']){
        await loc(s).hover()
        await audit('hover '+s)
      }
      await page.mouse.move(0,0)
    }
    assert.equal(await text('.measure b'),sizes.W50[0])
    await page.evaluate(()=>{
      const c=document.querySelector('canvas'),timeline=[]
      window.monitorSlide=new Promise(resolve=>{
        const observer=new MutationObserver(()=>{
          const mode=Number(c.dataset.stored)
          if(mode>0)timeline.push([Math.round(performance.now()),mode])
          if(mode===1){
            observer.disconnect()
            resolve({samples:timeline.length-1,elapsed:timeline.at(-1)[0]-timeline[0][0],
              maxGap:Math.max(...timeline.slice(1).map(([t],i)=>t-timeline[i][0])),
              monotone:timeline.slice(1).every(([,v],i)=>v>=timeline[i][1])})
          }
        })
        observer.observe(c,{attributes:true,attributeFilter:['data-stored']})
      })
    })
    await click('[data-mode="1"]')
    await wait('bedroom','W50',1)
    run.animation=await page.evaluate(()=>window.monitorSlide)
    assert(run.animation.monotone&&run.animation.samples>=2,JSON.stringify(run.animation))
    assert.equal(await text('.measure b'),sizes.W50[1])
    assert.match(await text('[data-pin]'),/Under bed/)
    assert.equal(await loc('canvas').getAttribute('data-pose'),'0.240,0.005,-0.370')
    await audit('under-bed',true)
    await click('.unit')
    assert.equal(await text('.measure b'),'127.5 × 56.4 × 15.5 cm')
    await click('[data-mode="0"]')
    await wait('bedroom','W50')
    assert.equal(await text('.measure b'),'127.5 × 56.4 × 15.5 cm')
    await click('.unit')
    const before=await loc('canvas').getAttribute('data-pose')
    await drag('[data-pin]',mobile?12:24,mobile?6:12)
    assert.notEqual(await loc('canvas').getAttribute('data-pose'),before,'Drag did not move the model')
    assert.equal(await loc('[data-view=room]').getAttribute('aria-pressed'),'true','Drag must not click the pin')
    assert.equal(await page.evaluate(()=>window.scrollY),0)
    const pin=await loc('[data-pin]').boundingBox()
    await drag('canvas',mobile?-93:-190,4,.74)
    assert(Math.abs(pin.x-(await loc('[data-pin]').boundingBox()).x)>2,'Camera did not orbit')
    await audit('orbited',true)
    await click('[aria-label="Zoom in"]')
    await loc('canvas[data-motion=running]').waitFor()
    await wait('bedroom','W50')
    await audit('zoom-in')
    await click('[aria-label="Zoom out"]')
    await click('[aria-label="Reset view and placement"]')
    await wait('bedroom','W50')
    assert.equal(await loc('canvas').getAttribute('data-pose'),before)
    flows.push('W50 真实收纳中间帧、床下位置、双单位、器材拖拽、视角旋转、缩放和复位')
    await page.emulateMedia({reducedMotion:'reduce'})
    for(const room of ['living','corner','bedroom']){
      await click('[data-room='+room+']')
      assert.equal(await loc('[data-select=room]').inputValue(),room)
      assert.deepEqual(await ids(),facets.room[room])
      for(const sku of models){
        await click('[data-model='+sku+']')
        await wait(room,sku)
        assert.equal(await loc('.buy a').getAttribute('href'),urls[sku])
        if(sku==='P14')assert.match(await text('.measure'),/Verify P14 dimensions/)
        else assert.equal(await text('.measure b'),sizes[sku][0])
        await audit(room+'-'+sku,room==='corner'&&sku==='R28'||room==='living'&&sku==='T12')
        await click('[data-mode="1"]')
        await wait(room,sku,1)
        if(sku==='P14')assert.match(await text('.measure'),/Verify P14 dimensions/)
        else assert.equal(await text('.measure b'),sizes[sku][1])
        if(room==='living'&&sku==='W50')assert.match(await text('[data-pin]'),/Under sofa/)
        await audit(room+'-'+sku+'-stored',room==='corner'&&sku==='R28')
        await click('[data-mode="0"]')
        await wait(room,sku)
      }
    }
    for(const view of ['storage','top','room']){
      await click('[data-view='+view+']')
      await wait('bedroom','P14')
      assert.equal(await loc('[data-view='+view+']').getAttribute('aria-pressed'),'true')
      await audit('camera-'+view,view==='top')
    }
    flows.push('减少动态效果、三个视角、12 种房间与机型组合及全部展开和收纳尺寸')
    await click('.apt')
    await arrive('#faq')
    assert.match(await text('.questions [id$="-panel"]:not([inert])'),/decibel.*No model is guaranteed silent/s)
    await audit('noise',true)
    await click('.questions button[aria-expanded=true]')
    assert.equal(await loc('.questions [aria-expanded=true]').count(),0)
    await click('[data-topic="1"]')
    assert.equal(await loc('.questions button').count(),5)
    await click('.questions>div:first-child button')
    await click('.questions>div:nth-child(2) button')
    assert.equal(await loc('.questions [aria-expanded=true]').count(),1)
    await audit('sizing')
    await click('footer .inverse')
    await arrive('#shop')
    assert.deepEqual(await ids(),catalog)
    await audit('catalog',true)
    flows.push('公寓捷径、噪声声明、六条公寓问题、五条核心 FAQ、独占展开与页尾全目录')
    for(const [key,options] of Object.entries(facets)){
      for(const [value,expected] of Object.entries(options)){
        await select(key,value)
        assert.deepEqual(await ids(),expected,key+' '+value)
        await audit(key+'-'+value)
      }
      await select(key,'All')
    }
    await select('room','bedroom')
    await select('type','Walking')
    await select('method','Under bed')
    assert.deepEqual(await ids(),['W50'])
    await select('type','Rowing')
    assert.deepEqual(await ids(),[])
    assert(await loc('.empty').isVisible())
    await click('[data-clear]')
    assert.deepEqual(await ids(),catalog)
    await click('[data-model=W50]')
    await click('.mast nav button:first-child')
    await arrive('#shop')
    await click('[data-match]')
    assert.equal(await loc('[data-badge=pick]').innerText(),'Top Pick')
    assert.equal(await loc('[data-badge=pair]').innerText(),'Pair With')
    assert.deepEqual((await ids()).slice(0,2),['W50','P14'])
    assert.equal(new Set(await ids()).size,12)
    await audit('quick-match',true)
    for(const [key,value,id,pair] of [['room','apartment','S15','P14'],['type','Rowing','R28','AB'],['type','Strength','P14','STEP']]){
      await select(key,value)
      assert.equal((await ids())[0],id)
      assert.equal(await loc('.pair-link').getAttribute('href'),urls[pair])
      assert.match(await text('.suggestion'),/no bundle or discount/)
      if((await ids()).includes(pair))assert.equal(await text('[data-product='+pair+'] [data-badge=pair]'),'Pair With')
      else assert.match(await text('.suggestion'),/Pair With.*outside filters/s)
      await audit('pair-'+id)
      await select(key,'All')
    }
    await click('[data-match]')
    flows.push('三类筛选、交集与空结果、快速推荐及四组原始搭配，筛选外推荐有单独标明')
    for(const sku of models){
      await click('[data-try='+sku+']')
      await arrive('#studio')
      const room=await loc('#studio').getAttribute('data-location')
      await wait(room,sku)
      await audit('preview-'+sku)
    }
    await click('.buy [data-compare]')
    assert.equal(await loc('#shop [data-compare=P14]').getAttribute('aria-pressed'),'true')
    assert.equal(await loc('.compare-bar').count(),0)
    await click('.one-more')
    await arrive('#shop')
    assert.deepEqual(await ids(),catalog)
    assert.equal(await loc('#shop [data-compare=P14]').getAttribute('aria-pressed'),'true')
    await page.emulateMedia({reducedMotion:'no-preference'})
    await click('[data-try=W50]')
    await arrive('#studio')
    await wait('bedroom','W50')
    await page.emulateMedia({reducedMotion:'reduce'})
    await click('.buy [data-compare]')
    await audit('two-selected',true)
    await click('.compare-bar .solid')
    assert.equal(await loc('#compare .spec-id').count(),2)
    assert.equal(await loc('#compare dt').count(),7)
    assert.match(await text('#compare'),/Verify P14 dimensions/)
    await audit('compare-two')
    await click('#compare [aria-label=Close]')
    await click('#shop [data-compare=T12]')
    assert(await loc('#shop [data-compare=R28]').isDisabled())
    await click('.compare-bar .solid')
    assert.equal(await loc('#compare .spec-id').count(),3)
    assert.equal(await loc('#compare dd').count(),21)
    assert((await text('#compare')).includes(sizes.T12[1]))
    await audit('compare-three',true)
    await page.keyboard.press('Escape')
    await click('.compare-bar [aria-label="Remove W50"]')
    assert(await loc('#shop [data-compare=R28]').isEnabled())
    await click('.compare-bar .solid')
    await click('#compare .text-action')
    assert.equal(await loc('.compare-bar,dialog[open],[data-compare][aria-pressed=true]').count(),0)
    flows.push('四个 3D 预览回跳、跨区域共享的选择、两款和三款对比、上限、移除、Esc 与 Reset')
    await click('footer .light')
    await arrive('#studio')
    await click('[data-lang]')
    assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN')
    await audit('chinese')
    if(mobile){
      await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
      await page.waitForTimeout(180)
      await drag('canvas',0,-152,.8)
      await page.waitForFunction(()=>scrollY>30)
      flows.push('真实触控事件检查画布纵向手势可滚动页面')
    }
    assert.deepEqual(errors,[])
  }finally{await page.close()}
}

// This regression deliberately avoids locator.click/tap/hover, scrollIntoView
// and the general-purpose click helper. Test the actual viewport coordinates.
async function checkComparison(browser,url,html,folder){
  await mkdir(folder,{recursive:true})
  const results=[]
  for(const [width,height] of [...viewports,[375,667]]){
    const mobile=width<768
    const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'})
    const errors=[]
    monitor(page,errors)
    page.setDefaultTimeout(8000)
    try{
      const response=await page.goto(url)
      assert.equal(response.status(),200)
      assert.equal((await response.text())===html,true,'Served page must match the freshly built file')
      await page.locator('canvas[data-ready=true]').waitFor()
      await page.evaluate(async()=>{
        await document.fonts.ready
        document.querySelector('.buy a').addEventListener('click',event=>{
          event.preventDefault()
          window.lastProduct=event.currentTarget.href
        })
      })
      const settle=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
      const scroll=async top=>{
        await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),top)
        await settle()
      }
      const center=async selector=>{
        const rect=await page.locator(selector).boundingBox()
        assert(rect&&rect.y>=0&&rect.y+rect.height<=height,selector+' must already be visible')
        return [rect.x+rect.width/2,rect.y+rect.height/2]
      }
      const press=async selector=>{
        const [x,y]=await center(selector)
        if(mobile)await page.touchscreen.tap(x,y)
        else await page.mouse.click(x,y)
        await settle()
      }
      const selected=()=>page.locator('#shop [data-compare][aria-pressed=true]').evaluateAll(nodes=>nodes.map(n=>n.dataset.compare))
      const manualTop=async()=>{
        // Begin away from the top. On phones swipe down in the outer gutter.
        await scroll(104)
        assert(await page.evaluate(()=>scrollY>0),'Must start below page top')
        if(mobile){
          const session=await page.context().newCDPSession(page)
          try{
            const touch=(type,y)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{x:5,y}]:[]})
            await touch('touchStart',120)
            for(let y=152;y<=408;y+=32){
              await touch('touchMove',y)
              await page.waitForTimeout(24)
            }
            await touch('touchEnd')
          }finally{await session.detach()}
        }else await page.mouse.wheel(0,-480)
        await page.waitForFunction(()=>scrollY===0)
        await settle()
      }
      const hover=async()=>{
        const [x,y]=await center('.compare-bar .solid')
        await page.mouse.move(x,y)
        await page.waitForTimeout(240)
        const style=await page.locator('.compare-bar .solid').evaluate(el=>{
          const s=getComputedStyle(el)
          return [el.matches(':hover'),s.backgroundColor,s.color,s.opacity]
        })
        assert.deepEqual(style,[true,'rgb(20, 195, 255)','rgb(0, 0, 0)','1'])
        return style
      }
      // Short screens need a normal downward scroll to make the initial
      // purchase row visible, before the first two selections are in flow.
      if(height===667)await scroll(144)
      await press('.buy [data-compare=W50]')
      for(const sku of ['T12','R28']){
        await press('[data-model='+sku+']')
        const count=models.indexOf(sku)+1
        await press('.buy [data-compare='+sku+']')
        assert.deepEqual(await selected(),models.slice(0,count))
        const name='bar-'+width+'x'+height+'-'+count
        const shot=part=>page.screenshot({path:join(folder,name+'-'+part+'.png')})
        const row={width,height,count,name}
        const errorsAtSelection=await page.evaluate(inspect)
        assert.deepEqual(errorsAtSelection.issues,[],name+' after adding')
        await manualTop()
        row.top=await page.evaluate(checkBarHits,'top')
        assert.deepEqual(row.top.issues,[],name+' at scrollY=0 '+JSON.stringify(row.top))
        assert.equal(row.top.centers,9+count+1)
        await shot('top')
        if(!mobile)row.inlineHover=await hover()
        await press('.buy a')
        assert.equal(await page.evaluate(()=>window.lastProduct),await page.locator('[data-product='+sku+'] .see-product').getAttribute('href'))
        assert.equal(await page.locator('dialog[open]').count(),0)
        await press('.unit')
        assert.match(await page.locator('.measure b').innerText(),/ cm$/)
        await press('.unit')
        await press('.compare-bar .solid')
        assert.equal(await page.locator('dialog[open] .spec-id').count(),count)
        await press('#compare [aria-label=Close]')
        // Check both sides of the true scene boundary and its reverse crossing.
        const edge=await page.evaluate(()=>Math.ceil(document.querySelector('#studio').getBoundingClientRect().bottom+scrollY))
        for(const offset of [-1,1,-1]){
          await scroll(edge+offset)
          const [bottom,position]=await page.evaluate(()=>[document.querySelector('#studio').getBoundingClientRect().bottom,getComputedStyle(document.querySelector('.compare-bar')).position])
          assert.equal(position,offset<0?'static':'fixed',name+' on boundary '+bottom)
          assert.equal(bottom>0,offset<0)
        }
        await scroll(edge+156)
        row.catalog=await page.evaluate(checkBarHits,'catalog')
        assert.deepEqual(row.catalog.issues,[],name+' in catalog '+JSON.stringify(row.catalog))
        if(!mobile)row.floatingHover=await hover()
        await shot('catalog')
        await press('.compare-bar .solid')
        assert.equal(await page.locator('dialog[open] .spec-id').count(),count)
        await press('#compare [aria-label=Close]')
        await scroll(await page.evaluate(()=>document.documentElement.scrollHeight))
        row.footer=await page.evaluate(checkBarHits,'footer')
        assert.deepEqual(row.footer.issues,[],name+' at footer '+JSON.stringify(row.footer))
        await shot('footer')
        await manualTop()
        assert.deepEqual((await page.evaluate(checkBarHits,'top')).issues,[])
        results.push(row)
      }
      // At the exact point that previously removed W50, only R28 should leave.
      await press('.buy [data-compare=R28]')
      assert.deepEqual(await selected(),['W50','T12'])
      await press('.compare-bar [aria-label="Remove T12"]')
      assert.deepEqual(await selected(),['W50'])
      assert.equal(await page.locator('.compare-bar').count(),0)
      assert.deepEqual(errors,[])
      console.log(width+' × '+height+' compare bar: 2/3 selections, manual top, catalog, footer'+(mobile?'':' and hover')+' passed')
    }finally{await page.close()}
  }
  return results
}

// Count every expected target. Offscreen centers must fail, not be skipped.
function checkBarHits(phase){
  const studio=document.querySelector('#studio').getBoundingClientRect()
  const bar=document.querySelector('.compare-bar')
  const box=bar.getBoundingClientRect(),position=getComputedStyle(bar).position
  const issues=[]
  const top=phase==='top'
  if(top&&(scrollY!==0||position!=='static'||box.top<studio.bottom))issues.push('Not in flow below studio')
  if(!top&&(studio.bottom>0||position!=='fixed'||box.bottom<innerHeight-48))issues.push('Not docked')
  if(box.bottom>innerHeight||box.top<0||document.documentElement.scrollWidth>innerWidth)issues.push('Clipped')
  const selector=top?'[data-model],.measure span,.measure b,.unit,.buy>*':phase==='footer'?'footer button':null
  const targets=[...bar.querySelectorAll('button')]
  if(selector)targets.push(...document.querySelectorAll(selector))
  let centers=0
  for(const el of targets){
    const r=el.getBoundingClientRect(),name=el.getAttribute('aria-label')||el.textContent
    if(r.x<0||r.y<0||r.right>innerWidth||r.bottom>innerHeight)issues.push(name+' outside viewport')
    if(el.matches('button,a')&&(r.width<44||r.height<44))issues.push(name+' small')
    if(!bar.contains(el)&&r.bottom>box.top)issues.push(name+' covered by bar')
    const hit=(x,y)=>el.contains(document.elementFromPoint(x,y))
    if(hit(r.x+r.width/2,r.y+r.height/2))centers++
    else issues.push(name+' center blocked')
    for(const x of [r.x+5,r.right-5])for(const y of [r.y+5,r.bottom-5]){
      if(!hit(x,y))issues.push(name+' corner blocked')
    }
  }
  return {scrollY,position,stageEnd:studio.bottom,bar:[box.top,box.bottom],centers,total:targets.length,issues}
}

function comparisonSummary(results=[]){
  return ['## 对比条回归','',
    '用触摸滑动或鼠标滚轮回到 scrollY = 0。直接检测可见控件的中心和四角内缩 5px 处，再实点商品、单位、对比和移除操作。另测舞台边界前后 1px、目录吸附及页尾按钮。','',
    '| 视口 | 款数 | 页顶中心命中 | 目录中心命中 | 页尾中心命中 | 悬停 |','|---|---:|---:|---:|---:|---|',
    ...results.map(r=>'| '+[r.width+' × '+r.height,r.count,...['top','catalog','footer'].map(k=>'['+r[k].centers+'/'+r[k].total+']('+r.name+'-'+k+'.png)'),r.floatingHover?'两态 #14C3FF / 黑字 / opacity 1':'触控'].join(' | ')+' |'),'']
}

// Explicit preview run only. Never manage the existing server or start a replacement.
if(process.argv[1]===fileURLToPath(import.meta.url)&&process.argv[2]==='--preview'){
  const url='http://127.0.0.1:5195/MERACH-Small-Space-3D.html'
  const folder=join(directory,'preview-5195')
  const html=await readFile(new URL('./MERACH-Small-Space-3D.html',import.meta.url),'utf8')
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
  try{
    const results=await checkComparison(browser,url,html,folder)
    await writeFile(join(folder,'report.json'),JSON.stringify({url,verifiedAt:new Date(),results},null,2)+'\n')
    await writeFile(join(folder,'report.md'),['# 5195 常驻预览复测','',url,'','五个视口均与本地构建逐字节一致，P1、P2 通过。','',...comparisonSummary(results)].join('\n'))
  }finally{await browser.close()}
}
