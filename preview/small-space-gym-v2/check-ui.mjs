import assert from 'node:assert/strict'

// Computed font-family alone cannot detect a missing or misnamed webfont.
export async function typography(page){
  await page.evaluate(()=>document.fonts.ready)
  const client=await page.context().newCDPSession(page)
  const result={}
  try{
    await client.send('DOM.enable')
    await client.send('CSS.enable')
    const {root}=await client.send('DOM.getDocument')
    for(const selector of ['.gym-hero h1','.gym-copy p','.gym-hero button:first-child','.gym-hero button:last-child','#rooms h2','#fit label','.equipment-name h4','footer nav a']){
      const {nodeId}=await client.send('DOM.querySelector',{nodeId:root.nodeId,selector})
      const {fonts}=await client.send('CSS.getPlatformFontsForNode',{nodeId})
      assert(fonts.length&&fonts.every(f=>f.familyName==='Inter'&&f.isCustomFont),selector+' '+JSON.stringify(fonts))
      const lineHeight=await page.locator(selector).first().evaluate(el=>getComputedStyle(el).lineHeight)
      assert.match(lineHeight,/^\d+px$/,selector)
      result[selector]={font:fonts[0].familyName,lineHeight}
    }
    const buttons=await page.locator('.gym-hero button').evaluateAll(items=>items.map(el=>{
      const range=document.createRange()
      range.selectNodeContents(el)
      return {top:el.offsetTop,lines:range.getClientRects().length}
    }))
    assert.equal(buttons[0].top,buttons[1].top)
    assert(buttons.every(b=>b.lines===1),'Wrapped Hero button')
  }finally{await client.detach()}
  return result
}

export async function contrast(locator){
  const sample=await locator.evaluate(el=>{
    const fg=getComputedStyle(el).color
    let bg=getComputedStyle(el).backgroundColor
    while(bg==='rgba(0, 0, 0, 0)'&&el.parentElement){
      el=el.parentElement
      bg=getComputedStyle(el).backgroundColor
    }
    function luminance(rgb){
      const [r,g,b]=rgb.match(/\d+/g).map(n=>n/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4)
      return .2126*r+.7152*g+.0722*b
    }
    const a=luminance(fg),b=luminance(bg)
    return {fg,bg,ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)}
  })
  assert(sample.ratio>=4.5,JSON.stringify(sample))
  return sample
}

// Check real hit-testing, including the white label, blue dot and a 44×44
// square inside the button. A large bounding box alone can mask occlusion.
export async function labelTargets(page,planner=false){
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  const targets=await page.evaluate(planner=>{
    const canvas=document.querySelector(planner?'.pl-stage canvas':'.sp-canvas canvas').getBoundingClientRect()
    const items=[...document.querySelectorAll(planner?'[data-pad]':'[data-pin]')]
    const blockers=planner?[document.querySelector('.pl-zooms')]:items
    return items.map(el=>{
      const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
      const center=node=>{
        const t=node.getBoundingClientRect()
        return [t.x+t.width/2,t.y+t.height/2]
      }
      const label=center(el.querySelector('span')||el)
      const points=[label,...Array.from(el.querySelectorAll('i'),center)]
      for(const dx of [-21.5,0,21.5])for(const dy of [-21.5,0,21.5])points.push([x+dx,y+dy])
      const covered=points.filter(([a,b])=>!el.contains(document.elementFromPoint(a,b)))
      const overlap=blockers.some(other=>{
        const b=other.getBoundingClientRect()
        return other!==el&&r.left<b.right&&r.right>b.left&&r.top<b.bottom&&r.bottom>b.top
      })
      const inside=r.left>=canvas.left&&r.right<=canvas.right&&r.top>=canvas.top&&r.bottom<=canvas.bottom
      return {id:el.dataset.pin||el.dataset.pad,label,width:r.width,height:r.height,covered,overlap,inside}
    })
  },planner)
  assert(targets.length)
  for(const t of targets)assert(t.width>=44&&t.height>=44&&t.inside&&!t.overlap&&!t.covered.length,JSON.stringify(t))
  return targets
}

export async function livingPins(page,mobile,audit){
  const views=[]
  const tap=async (targets,id)=>{
    const [x,y]=targets.find(t=>t.id===id).label
    if(mobile)await page.touchscreen.tap(x,y)
    else await page.mouse.click(x,y)
    await page.locator('#space-experience[data-model-id="'+id+'"] .sp-current small').waitFor()
    assert.equal(await page.locator('.sp-current small').innerText(),'MERACH '+id)
  }
  for(const pose of ['default','left40']){
    if(pose==='left40'){
      const before=await page.locator('[data-pin=P14]').getAttribute('style')
      const box=await page.locator('.sp-canvas canvas').boundingBox()
      const [x,y]=mobile?[245,540]:[box.x+box.width*.75,box.y+box.height*.65]
      if(mobile){
        const client=await page.context().newCDPSession(page)
        try{
          const touch=(type,dx)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x-dx,y}]})
          await touch('touchStart',0)
          for(const dx of [10,20,30,40])await touch('touchMove',dx)
          await touch('touchEnd')
        }finally{await client.detach()}
      }else{
        await page.mouse.move(x,y)
        await page.mouse.down()
        await page.mouse.move(x-40,y,{steps:4})
        await page.mouse.up()
      }
      await page.waitForFunction(prev=>document.querySelector('[data-pin=P14]').getAttribute('style')!==prev,before)
    }
    const targets=await labelTargets(page)
    assert.deepEqual(targets.map(t=>t.id).sort(),['P14','W50'])
    await audit('pins-'+pose,true)
    await tap(targets,'P14')
    await audit('picked-P14-'+pose,true)
    await tap(await labelTargets(page),'W50')
    views.push({pose,targets,selected:['P14','W50']})
  }
  return views
}
