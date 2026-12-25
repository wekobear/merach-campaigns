import {ArrowLeft,ArrowRight,ArrowUpRight,ChevronDown,Check,Box,Undo2,Redo2,RotateCw,Trash2,Plus,Minus,Maximize2,Scan,Map,ShoppingBag,Sofa,X,PackageOpen,Hand,Move,LayoutDashboard,ChevronLeft,ChevronRight,RefreshCw,Focus,Globe} from 'lucide'
import {makeSpace} from './Space.jsx'
import {createStudio} from './studio.js'
import {GEAR,FURN,LABELS,PLANS,initialItems,valid,findSpot,sizes,stowed,obj,snapUnderBed,underBed} from './plans.js'
import {drawPlan} from './DrawPlan.jsx'

export function makeApp(React,Button,asset,hosts,catalog){
 const {useState,useEffect,useLayoutEffect,useRef,useContext}=React
 const Context=React.createContext(null)
 const Original=makeSpace(React,Button,asset)
 const logo=asset('./assets/logo/logo-en.svg')
 const photo=type=>asset('./assets/small-space/'+type.toLowerCase()+'.jpg')
 const label=(type,zh)=>LABELS[type][zh?0:1]
 const roomName=(p,zh)=>p.name[zh?0:1]
 const dims=p=>p.size.join(' × ')+' ft'
 const area=p=>p.size[0]*p.size[1]+' ft²'
 const compact=(x,metric)=>metric?Math.round(x*100):+(x/.0254).toFixed(1)
 const desc=(it,metric)=>[it.w,it.d].map(x=>compact(x,metric)).join(' × ')+(metric?' cm':' in')
 const url=new URL(location.href)
 function read(){
  const q=url.searchParams
  const token=location.hash.match(/^#plan-([12])-(zh|en)(?:-(W50|P14|T12|R28)(?:-(studio|one|two|garage))?)?$/)
  const scheme=Number(token?.[1]||q.get('scheme')||2)===1?1:2
  const zh=(token?.[2]||q.get('lang'))!=='en'
  const sku=token?token[3]:q.get('sku')
  const planId=token?token[4]:q.get('layout')
  return {scheme,zh,sku:GEAR.includes(sku)?sku:null,planId:PLANS.find(p=>p.id===planId)?.id||null}
 }
 function Icon({i,size=18}){
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.75" fill="none" strokeLinecap="round" strokeLinejoin="round">{i[2].map(([tag,attrs],key)=>React.createElement(tag,{...attrs,key}))}</svg>
 }
 function Tool({icon,title,action,children,disabled,pressed,cls=''}){return <button type="button" className={'pl-tool '+cls} title={title} aria-label={title} aria-pressed={pressed} onClick={action} disabled={disabled}><Icon i={icon}/>{children}</button>}
 function Bar(){
   const {scheme,zh,go,t}=useContext(Context)
   return <div className="pl-bar"><div className="ss-wrap">
    <div className="pl-schemes" role="group" aria-label={t('切换方案','Design options')}>
      {[1,2].map(n=><button key={n} data-scheme={n} aria-pressed={scheme===n} onClick={()=>go({scheme:n},true)}><span>{t('方案 ','Option ')}{n}</span><span>{n===1?t('全屋体验','Home tour'):t('空间规划','Room planner')}</span></button>)}
    </div>
    <div className="pl-lang" role="group" aria-label={t('切换语言','Language')}><Icon i={Globe} size={15}/><button data-lang="zh" aria-pressed={zh} onClick={()=>go({zh:true},true)}>中文</button><b></b><button data-lang="en" aria-pressed={!zh} onClick={()=>go({zh:false},true)}>EN</button></div>
   </div></div>
 }
 function Grid({onShop}){
   const {t,zh,scheme,choose,shopRef}=useContext(Context)
   shopRef.current=onShop
   return <section id="rooms" className="ss-wrap pl-grid">
    <div className="pl-guide"><div><div className="pl-kicker"><i/>MERACH  /  {scheme===1?'HOME TOUR':'ROOM PLANNER'}</div>
    <h2>{t('选一件器材，看看怎么摆。','See how it fits at home.')}</h2></div>
    <div className="pl-process"><strong>{t('选器材','Equipment')}</strong><Icon i={ChevronRight} size={15}/>{scheme===2&&<>{t('选户型','Floor plan')}<Icon i={ChevronRight} size={15}/></>}{scheme===2?t('布置空间','Arrange'):t('查看空间','Explore')}</div></div>
    <div className="pl-products">{GEAR.map(id=><button className="pl-pick" key={id} data-pick={id} onClick={()=>choose(id)}>
     <div className="pl-photo"><img src={photo(id)} alt={id}/></div>
     <div className="pl-productname"><div><small>MERACH {id}</small><h3>{label(id,zh)}</h3></div><span><Icon i={ArrowRight} size={19}/></span></div>
     <div className="pl-action">{scheme===2?t('选择户型','Choose a floor plan'):t('在家中预览','Preview at home')}</div>
    </button>)}</div>
   </section>
 }
 function WizardHeader(){
   const {t,scheme,planId,go,close}=useContext(Context)
   const steps=scheme===2?[t('选择器材','Equipment'),t('选择户型','Floor plan'),t('布置空间','Arrange')]:[t('选择器材','Equipment'),t('体验空间','Home tour')]
   const current=scheme===2&&planId?2:1
   return <header className="pl-wiz"><button className="pl-brand" onClick={()=>close('rooms')} aria-label="MERACH"><img src={logo} alt="MERACH"/></button>
     <nav>{steps.map((text,i)=><React.Fragment key={i}>{i>0&&<span/>}<button disabled={i>=current} aria-current={i===current?'step':undefined} onClick={()=>i===0?close('rooms'):go({planId:null})}><i>{i<current?<Icon i={Check} size={14}/>:i+1}</i>{text}</button></React.Fragment>)}</nav>
     <Tool icon={X} title={t('返回活动页','Back to campaign')} action={()=>close('rooms')}/>
   </header>
 }
 function ChoosePlan(){
   const {t,zh,sku,go,close,empty,setEmpty}=useContext(Context)
   return <section className="pl-choose ss-wrap">
    <div className="pl-guide"><div><button className="pl-change" onClick={()=>close('rooms')}><Icon i={ArrowLeft} size={16}/><img src={photo(sku)} alt=""/>{sku} {label(sku,zh)}<span>{t('更换','Change')}</span></button>
     <h1>{t('哪种户型最像你家？','Which space feels like home?')}</h1>
     <p>{t('选择一个美式户型示例。进入后，可以自由调整器材和家具。','Start with a sample US floor plan, then move the equipment and furniture around.')}</p></div>
     <div className="pl-seg">{[false,true].map((v,i)=><button key={i} aria-pressed={v===empty} onClick={()=>setEmpty(v)}>{v?t('空房','Unfurnished'):t('带家具','Furnished')}</button>)}</div>
    </div>
    <div className="pl-houses">{PLANS.map(p=><button key={p.id} className="pl-house" data-layout={p.id} onClick={()=>go({planId:p.id})}>
      <div>{drawPlan(React,p,empty)}</div>
      <section><strong>{roomName(p,zh)}</strong><span>{dims(p)}<em>·</em>{area(p)}</span><i><Icon i={ArrowRight}/></i></section>
    </button>)}</div>
    <p className="pl-fine">{t('示例面积按外轮廓估算。户型与家具尺寸仅供试摆。','Illustrative layouts and furniture. Area is estimated from the outer footprint.')}</p>
   </section>
 }
 let count=0
 function Editor({p,cache,cacheKey}){
  const {t,zh,sku,go,empty}=useContext(Context)
  const initial=()=>cache[cacheKey]??{list:initialItems(p,sku,empty),sel:'primary',past:[],future:[]}
  const [doc,setDoc]=useState(initial)
  const {list,sel,past,future}=doc
  const picked=list.find(item=>item.id===sel)
  const [flat,setFlat]=useState(false),[mode,setMode]=useState('gear'),[metric,setMetric]=useState(false)
  const [icons,setIcons]=useState({}),[hint,setHint]=useState(''),[toast,setToast]=useState('')
  const [bad,setBad]=useState(false),[large,setLarge]=useState(false)
  const canvas=useRef(),engine=useRef(),api=useRef(),timer=useRef()
  const snapshot={list,sel}
  const padBed=underBed(list,picked)
  const canStore=picked?.type==='W50'&&list.some(o=>o.type==='bed')
  const txt={under:t('松开，收至床下','Release to store under the bed'),occupied:t('床下没有足够的空位','No free space under the bed'),drag:t('拖到房间内，再松开','Drag onto the floor'),drop:t('松开放置','Release to place'),conflict:t('这个位置放不下','This spot is blocked'),full:t('空间不足，试试移走一件家具。','No free space. Try removing an item.'),restore:t('超出边界或发生重叠，已保留原布局。','Outside the room or overlapping. Layout kept.')}
  function say(msg){clearTimeout(timer.current);setToast(msg);timer.current=setTimeout(()=>setToast(''),2700)}
  function commit(list,sel){setToast('');setDoc({list,sel,past:[...past.slice(-39),snapshot],future:[]})}
  function undo(){if(past.length){setToast('');setDoc({...past.at(-1),past:past.slice(0,-1),future:[snapshot,...future]})}}
  function redo(){if(future.length){setToast('');setDoc({...future[0],past:[...past,snapshot],future:future.slice(1)})}}
  function place(it){
   if(!valid(p,list,it)){say('restore');return}
   const before=list.find(v=>v.id===it.id)
   const exists=!!before
   if(it.type==='W50'){
    const hidden=underBed(list,it)
    if(hidden&&!underBed(list,before)&&before)it={...it,prior:{x:before.x,z:before.z,angle:before.angle}}
    if(!hidden&&it.prior)it={...it,prior:null}
   }
   commit(exists?list.map(v=>v.id===it.id?it:v):[...list,it],it.id)
  }
  function select(id){setDoc(v=>({...v,sel:id}))}
  function next(type){return obj(type,...p.start,0,'item'+ ++count)}
  function add(type){
   let item=next(type)
   const spot=findSpot(p,list,item)||findSpot(p,list,{...item,angle:Math.PI/2})
   if(spot){place(spot);engine.current?.reset()}else say('full')
  }
  function storePad(){
   if(padBed){
    const target={...picked,...(picked.prior||{x:p.start[0],z:p.start[1]})}
    const spot=findSpot(p,list,target)||findSpot(p,list,{...target,angle:target.angle+Math.PI/2})
    if(!spot)return say('full')
    place(spot)
   }else{
    const dist=b=>Math.hypot(b.x-picked.x,b.z-picked.z)
    const beds=list.filter(o=>o.type==='bed').sort((a,b)=>dist(a)-dist(b))
    const spot=beds.map(b=>({...picked,x:b.x,z:b.z})).find(o=>valid(p,list,o))
    if(!spot)return say('occupied')
    place(spot)
   }
   engine.current?.reset()
  }
  function rotate(){
   if(!picked)return
   const it={...picked,angle:(picked.angle+Math.PI/2)%(Math.PI*2)}
   if(padBed)return place(snapUnderBed(list,it))
   const dest=findSpot(p,list,it,.45)
   if(dest)place(dest);else say('restore')
  }
  function remove(){if(picked)commit(list.filter(o=>o!==picked),null)}
  function fold(){
   const [w,d]=picked.stored?sizes[picked.type]:stowed[picked.type]
   place({...picked,w,d,stored:!picked.stored})
  }
  function revert(){commit(initialItems(p,sku,empty),'primary');engine.current?.reset()}
  api.current={select,next,add,place,hint:setHint}
  useLayoutEffect(()=>{cache[cacheKey]=doc;engine.current?.update(list,sel,flat)},[doc,flat])
  useEffect(()=>{
   const frame=requestAnimationFrame(()=>{
    try{
     const invoke=k=>(...args)=>api.current[k](...args)
     engine.current=createStudio(canvas.current,p,Object.fromEntries(Object.keys(api.current).map(k=>[k,invoke(k)])))
     engine.current.update(cache[cacheKey].list,cache[cacheKey].sel,flat)
     if(mode==='furn')setIcons(engine.current.icons())
    }catch(error){console.error('Planner failed to start',error);setBad(true)}
   })
   return()=>{cancelAnimationFrame(frame);clearTimeout(timer.current);engine.current?.dispose();engine.current=null}
  },[])
  useEffect(()=>{if(mode==='furn'&&engine.current&&!icons.sofa)setIcons(engine.current.icons())},[mode])
  useEffect(()=>{
   function onKey(e){
    if(e.target.matches('input,textarea,select'))return
    const v={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key]
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo()}
    else if(e.key==='Escape'){if(large)setLarge(false);else select(null)}
    else if(picked){
     if(v){e.preventDefault();place({...picked,x:picked.x+v[0]*.05,z:picked.z+v[1]*.05})}
     else if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();remove()}
     else if(e.key.toLowerCase()==='r')rotate()
    }
   }
   window.addEventListener('keydown',onKey)
   return()=>window.removeEventListener('keydown',onKey)
  })
  const gear=[sku,...GEAR.filter(s=>s!==sku)]
  const selectedGear=picked&&GEAR.includes(picked.type)
  const product=selectedGear?catalog[zh?'zh':'en'].find(o=>o.id===picked.type):null
  const name=it=>(GEAR.includes(it.type)?it.type+' ':'')+label(it.type,zh)
  const sizeLine=it=>it.type==='P14'?t('尺寸示意','Illustration'):desc(it,metric)
  const canFold=picked&&stowed[picked.type]
  return <div className={'pl-editor'+(large?' pl-big':'')}>
   <div className="pl-tb">
    <button onClick={()=>go({planId:null})} className="pl-location"><Icon i={LayoutDashboard}/><strong>{roomName(p,zh)}</strong><span>{dims(p)} · {area(p)}</span><Icon i={ChevronDown} size={15}/></button>
    <div className="pl-seg">{[false,true].map((val,i)=><button key={i} data-view={val?'2d':'3d'} aria-pressed={flat===val} onClick={()=>setFlat(val)}><Icon i={val?Map:Box} size={16}/>{val?'2D':'3D'}</button>)}</div>
    <div className="pl-tbr"><Tool icon={Undo2} title={t('撤销','Undo')} disabled={!past.length} action={undo}/><Tool icon={Redo2} title={t('重做','Redo')} disabled={!future.length} action={redo}/><div/>
     <Tool icon={RefreshCw} title={t('恢复初始布置','Reset layout')} action={revert}/>
     <Tool icon={large?X:Maximize2} title={large?t('退出放大','Exit full screen'):t('放大编辑区','Expand workspace')} action={()=>setLarge(!large)}/>
    </div>
   </div>
   <div className="pl-desk">
    <section className="pl-stage">
     <canvas ref={canvas} aria-label={t('3D 家居布置，拖动物品调整，拖动空地旋转','3D room. Drag items to move them and the floor to orbit.')}/>
     {bad&&<div className="pl-error">{drawPlan(React,p,empty)}<p>{t('当前浏览器无法开启 3D，请开启 WebGL 2 后重试。','Enable WebGL 2 and reload to use the planner.')}</p></div>}
     {list.filter(it=>underBed(list,it)).map(it=><button key={it.id} className="pl-stashed" data-pad={it.id}
       aria-pressed={sel===it.id} aria-label={t('床下的 W50，拖动取出','W50 under bed, drag to retrieve')}
       onPointerDown={e=>engine.current?.start(e,null,it.id)} onClick={()=>select(it.id)}>
       <Icon i={Move} size={14}/>W50 · {t('床下','Under bed')}</button>)}
     <div className="pl-cursor" hidden><Icon i={Move}/></div>
     <div className="pl-zooms"><Tool icon={Plus} title={t('放大','Zoom in')} action={()=>engine.current?.zoom(1.2)}/><Tool icon={Minus} title={t('缩小','Zoom out')} action={()=>engine.current?.zoom(1/1.2)}/><Tool icon={Scan} title={t('查看全景','Fit view')} action={()=>engine.current?.reset()}/></div>
     <div role="status" className={'pl-hint '+(hint||toast||'')}>{hint||toast?txt[hint||toast]:<><Icon i={Hand} size={15}/>{flat?t('拖动空地平移，拖动物品摆放','Drag to pan or reposition items'):t('拖动空地旋转，拖动物品摆放','Drag the floor to orbit or items to move')}</>}</div>
     {!flat&&<div className="pl-orbit"><Tool icon={ChevronLeft} title={t('向左转','Orbit left')} action={()=>engine.current?.orbit(-.38)}/><Tool icon={ChevronRight} title={t('向右转','Orbit right')} action={()=>engine.current?.orbit(.38)}/></div>}
     <div className={'pl-selected'+(picked?'':' pl-none')}>
      {picked?<><div className="pl-selected-name"><strong>{name(picked)}</strong><span>{padBed?t('已收至床下','Stored under bed'):sizeLine(picked)}</span></div>
      <div className="pl-edit">
       <Tool icon={Focus} title={t('近景查看','Close-up')} action={()=>engine.current?.center(picked)}><span>{t('近景','Focus')}</span></Tool>
       <Tool icon={RotateCw} title={t('旋转 90°','Rotate 90°')} action={rotate}><span>90°</span></Tool>
       {canStore&&<button className="pl-tool pl-store" onClick={storePad}>{padBed?t('取出','Retrieve'):t('收至床下','Under bed')}</button>}
       {canFold&&<Tool icon={PackageOpen} title={picked.stored?t('展开','Unfold'):t('收起','Fold')} action={fold}>{picked.stored?t('展开','Unfold'):t('收起','Fold')}</Tool>}
       <Tool icon={Trash2} title={t('移除','Remove')} action={remove}/>
       {product&&<a href={product.url} target="_blank" rel="noreferrer" aria-label={t('查看商品','Shop product')}><span>{t('查看商品','Shop')}</span><Icon i={ArrowUpRight} size={16}/></a>}
      </div></>:<span>{t('选中物品即可旋转或移除。','Select an item to rotate or remove it.')}</span>}
     </div>
    </section>
    <aside className="pl-lib">
     <div className="pl-libtabs">{['gear','furn'].map((val,i)=><button key={val} data-tab={val} aria-pressed={mode===val} onClick={()=>{setMode(val);const el=canvas.current?.closest('.pl-editor')?.querySelector('.pl-shelf');if(el){el.scrollTop=el.scrollLeft=0}}}><Icon i={i?Sofa:ShoppingBag} size={17}/>{i?t('家具','Furniture'):t('健身器材','Equipment')}</button>)}<button className="pl-unit" onClick={()=>setMetric(!metric)}>{metric?'cm':'in'} ⇄</button></div>
     <p>{t('拖进房间，或点击添加。','Drag into the room or click to add.')}</p>
     <div className="pl-shelf">
      {(mode==='gear'?gear:FURN).map(type=>{
       const item=obj(type)
       return <button key={type} type="button" className="pl-card" data-add={type} disabled={bad} aria-label={t('添加 ','Add ')+name(item)} onPointerDown={e=>engine.current?.start(e,type)} onClick={e=>{if(e.detail===0)add(type)}}>
        <span className="pl-thumb">{(mode==='gear'||icons[type])&&<img draggable="false" src={mode==='gear'?photo(type):icons[type]} alt=""/>}<i><Icon i={Plus} size={14}/></i></span>
        <strong>{name(item)}</strong><small>{sizeLine(item)}</small>
       </button>
      })}
     </div>
     <div className="pl-bottom"><div><span>{t('房间内','In the room')} · {list.length}</span><button disabled={!list.length} onClick={()=>commit([],null)}>{t('清空物品','Clear items')}</button></div>
      <p>{t('仅模拟占地，请核对实物尺寸、活动净空和开门范围。','Footprints only. Check dimensions, exercise clearance and door swings.')}</p>
     </div>
    </aside>
   </div>
  </div>
 }
 function App(){
  const [route,setRoute]=useState(read)
  const {scheme,zh,sku,planId}=route
  const t=(cn,en)=>zh?cn:en
  const [empty,setEmpty]=useState(false)
  const shopRef=useRef(),cache=useRef({})
  const key=planId+'-'+sku+(empty?'-empty':'-full')
  function go(changes,replace=false,anchor){
    const next={...route,...changes}
    const hash='#plan-'+next.scheme+'-'+(next.zh?'zh':'en')+(next.sku?'-'+next.sku+(next.planId?'-'+next.planId:''):'')
    try{history[replace?'replaceState':'pushState'](null,'',hash)}catch{}
    setRoute(next)
    if(anchor)requestAnimationFrame(()=>document.getElementById(anchor)?.scrollIntoView({behavior:'instant'}))
    else if(!replace||changes.scheme&&next.sku)window.scrollTo({top:0,behavior:'instant'})
  }
  const choose=sku=>go({sku,planId:null})
  const close=id=>go({sku:null,planId:null},false,id)
  const shop=filter=>{shopRef.current?.(filter);close('shop')}
  useEffect(()=>{
   const open=e=>choose(e.detail)
   const back=()=>{if(!location.hash||location.hash.startsWith('#plan-'))setRoute(read());else if(sku)setRoute(v=>({...v,sku:null,planId:null}))}
   addEventListener('merach-plan',open);addEventListener('popstate',back)
   return()=>{removeEventListener('merach-plan',open);removeEventListener('popstate',back)}
  })
  useLayoutEffect(()=>{
    document.documentElement.lang=zh?'zh-CN':'en'
    document.title=sku?t('家庭健身空间规划','Room planner')+' | MERACH':t('小空间家庭健身器材','Home gym for small spaces')+' | MERACH'
  },[zh,sku])
  const Campaign=zh?hosts.zh:hosts.en
  return <Context.Provider value={{...route,t,go,choose,close,shopRef,empty,setEmpty}}>
   <div className={'pl-shell '+(sku?'has-studio':'on-site')}>
    <Bar/>
    <div hidden={Boolean(sku)} className="pl-campaign" onClick={e=>{
     const a=e.target.closest('a[href^="#"]')
     if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
     const node=document.getElementById(a.hash.slice(1))
     if(node){e.preventDefault();node.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}
    }}><Campaign/></div>
    {sku&&<main className="pl-full"><WizardHeader/>{scheme===1?
     <Original sku={sku} zh={zh} products={zh?catalog.zh:catalog.en} onShop={shop} onJump={close} onSkuChange={sku=>go({sku},true)}/>:
     planId?<Editor p={PLANS.find(v=>v.id===planId)} cache={cache.current} cacheKey={key} key={key}/>:<ChoosePlan/>}</main>}
   </div>
  </Context.Provider>
 }
 return {App,Grid}
}
