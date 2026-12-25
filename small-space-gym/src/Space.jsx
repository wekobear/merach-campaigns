import {createScene} from './scene.js'
import {available,homeFor,canPlace,turn} from './layout.js'
import {GEAR,LABELS} from './plans.js'

export function makeSpace(React,Button,asset){
 const {useState,useEffect,useLayoutEffect,useRef}=React
 const symbols={
  back:'M19 12H5m7-7-7 7 7 7',arrow:'M5 12h14m-7-7 7 7-7 7',up:'M12 20V4m-6 6 6-6 6 6',down:'M12 4v16m-6-6 6 6 6-6',
  reset:'M3 10a9 9 0 1 1 2 8M3 4v6h6',undo:'M4 10h11a5 5 0 0 1 0 10H8M9 5l-5 5 5 5',
  plan:'M3 3h18v18H3zM11 3v8M11 16v5M11 13h4m3 0h3',cube:'m12 2 10 5-10 5L2 7zM2 7v10l10 5 10-5V7M12 12v10',
  rotate:'M2 10a10 5 0 1 1 8 7M3 6l-1 5 5-1M12 8v12',
  minus:'M5 12h14',plus:'M5 12h14M12 5v14',chev:'m9 6 6 6-6 6',expand:'M9 4H4v5m11-5h5v5M9 20H4v-5m11 5h5v-5',close:'M6 6l12 12M6 18 18 6',done:'m4 12 5 5L20 6',move:'M2 12h20M12 2v20M5 9l-3 3 3 3m14-6 3 3-3 3M9 5l3-3 3 3m-6 14 3 3 3-3',play:'m7 4 12 8-12 8z'
 }
 function I({i,size=18}){
   return <svg width={size} height={size} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={symbols[i]}/></svg>
 }
 function Tool({icon,label,onClick,active,disabled,children}){
  return <button type="button" className="sp-tool" disabled={disabled} title={label} aria-label={label} aria-pressed={active} onClick={onClick}><I i={icon}/>{children}</button>
 }
 const defaults={living:'P14',bedroom:'W50',corner:'R28'}
 const roomOf={P14:'living',T12:'living',W50:'bedroom',R28:'corner'}
 return function Space({zh,products,onShop,sku='W50',onJump,onSkuChange}){
  const tr=(cn,en)=>zh?cn:en
  const names={all:tr('全屋','All rooms'),living:tr('客厅','Living room'),bedroom:tr('卧室','Bedroom'),corner:tr('训练角','Gym corner')}
  const variants={tour:tr('全屋漫游','Home tour'),storage:tr('收纳演示','Storage'),place:tr('自由摆放','Placement')}
  const [variant,setVariant]=useState('tour')
  const [focus,setFocus]=useState(roomOf[sku]),[all,setAll]=useState(false)
  const [product,setProduct]=useState(sku)
  const [runner,setRunner]=useState(sku==='T12'?'T12':'W50')
  const [top,setTop]=useState(false),[edit,setEdit]=useState(false),[amount,setAmount]=useState(0),[scrub,setScrub]=useState(false)
  const [layouts,setLayouts]=useState(()=>({...homeFor('W50'),alternate:homeFor('T12').living}))
  const [historyStack,setHistory]=useState([])
  const [cm,setCm]=useState(zh),[warn,setWarn]=useState(''),[fallback,setFallback]=useState(false),[big,setBig]=useState(false)
  const host=useRef(null),engine=useRef(null),actions=useRef({}),session=useRef(null),warning=useRef()
  const tour=variant==='tour',storage=variant==='storage',placement=variant==='place'
  const room=all?'all':focus
  const anchors={...defaults,living:runner==='T12'&&product==='T12'?'T12':'P14'}
  const home=homeFor(runner)
  const livingKey=runner==='T12'?'alternate':'living'
  const editKey=room==='living'?livingKey:room
  const layout=placement?{living:layouts[livingKey],bedroom:layouts.bedroom,corner:layouts.corner}:home
  const setRoomLayout=value=>setLayouts(prev=>({...prev,[editKey]:value}))
  const current=products.find(x=>x.id===product)
  const closeToStored=amount>=.99
  const storageTitle={
   P14:tr('沙发旁，练一会儿。','Make room by the sofa.'),
   T12:tr('竖起跑台，靠墙收纳。','Fold the deck up by the wall.'),
   W50:room==='living'?tr('沙发下，藏起走步机。','Tuck it under the sofa.'):tr('在床边走，床下收。','Walk beside it. Store beneath it.'),
   R28:tr('划完船，折起导轨。','Fold the rail after rowing.')
  }
  const methods={
   T12:tr('抬起跑台，折叠后移到客厅墙边。','Raise the deck, then roll the treadmill towards the wall.'),
   W50:room==='living'?tr('整机平移至沙发下，先量最窄开口。','Slide the pad under the sofa. Check its lowest opening.'):tr('整机平移至床下，机身不折叠。','Slides under the bed without folding.'),
   P14:tr('收平靠背和支架，移到边柜旁。','Fold the backrest and supports, then move the bench aside.'),
   R28:tr('折起导轨，靠墙收纳。','Fold the rail and store by the wall.')
  }
  function notify(t){clearTimeout(warning.current);setWarn(t);warning.current=setTimeout(()=>setWarn(''),2800)}
  function resetTransient(){setEdit(false);setTop(false);setScrub(false);setAmount(0);setWarn('');setHistory([]);session.current=null}
  useLayoutEffect(()=>{
    if(sku===product)return
    resetTransient()
    setAll(false);setFocus(roomOf[sku]);setProduct(sku);setRunner(sku==='T12'?'T12':'W50')
  },[sku])
  function changeView(v){
   if(v===variant)return
   resetTransient();setAll(false);setVariant(v)
  }
  function open(r,id){
   if(r==='all'){
    if(all){engine.current?.reset();return}
    resetTransient();setAll(true);return
   }
   const next=id||(r===focus?product:placement&&product==='W50'&&r==='living'?'W50':anchors[r])
   if(r===room&&next===product){engine.current?.reset();return}
   setEdit(false);setHistory([]);session.current=null;setWarn('')
   if(storage){setScrub(false);setAmount(0)}
   if(r==='living'&&next!=='P14')setRunner(next)
   setAll(false);setFocus(r);setProduct(next);if(next!==product)onSkuChange?.(next)
  }
  function choose(id){
   if(id in names)return open(id)
   if(!roomOf[id])return
   const target=id==='W50'&&room==='living'?'living':roomOf[id]
   open(target,id)
  }
  function mode(v){setEdit(false);setScrub(false);setAmount(v);setWarn('')}
  function shop(){
   setBig(false)
   onShop({title:all?tr('小空间','Small space'):names[room],ids:all?GEAR:available[room]})
  }
  function apartmentShop(){
   setBig(false)
   onShop({title:tr('公寓','Apartment'),ids:['S15','Q1S']})
  }
  function jump(section){setBig(false);onJump(section)}
  function remember(v){setHistory(h=>[...h.slice(-19),v])}
  function place(pose,record=true){
   if(!edit)return false
   if(!canPlace(room,product,pose,layout[room])){
    notify(tr('这里放不下，已保留上一个位置。','No room here. The previous position is kept.'));return false
   }
   if(record)remember(layout[room])
   setWarn('');setRoomLayout({...layout[room],[product]:pose});return true
  }
  function step(x,z,a=0){
    if(a){
      const dest=turn(room,product,layout[room])
      if(!dest)return notify(tr('请先移到更宽敞的位置。','Move to an open area first.'))
      return place(dest)
    }
    const [i,j,k]=layout[room][product]
    place([i+x*.1,j+z*.1,k])
  }
  function undo(){if(historyStack.length){setRoomLayout(historyStack.at(-1));setHistory(h=>h.slice(0,-1));setWarn('')}}
  function startEdit(){setAmount(0);setScrub(false);setTop(true);setEdit(true);setWarn('')}
  function endEdit(){setEdit(false);setTop(false);setWarn('')}
  actions.current={pick:choose,failed:()=>{setFallback(true);endEdit()},begin(){session.current={start:layout[room],moved:false}},move(v){if(session.current&&place(v,false))session.current.moved=true},end(){if(session.current?.moved)remember(session.current.start);session.current=null}}
  useEffect(()=>{
    let alive=true
    // Schedule once after the host's StrictMode mount check.
    const raf=requestAnimationFrame(()=>{
     if(!alive)return
     try{
       const call=(key)=>(...arg)=>actions.current[key](...arg)
       engine.current=createScene(host.current,{pick:call('pick'),move:call('move'),begin:call('begin'),end:call('end'),failed:call('failed')})
       engine.current.update(live.current)
     }catch(e){console.error('3D preview unavailable',e);setFallback(true)}
    })
    return ()=>{alive=false;cancelAnimationFrame(raf);clearTimeout(warning.current);engine.current?.dispose();engine.current=null}
  },[])
  const live=useRef()
  live.current={variant,room,product,amount,top,edit,layout,anchors,scrub}
  useLayoutEffect(()=>{engine.current?.update(live.current)})
  useLayoutEffect(()=>{
   const world=host.current?.parentElement
   if(!world||!matchMedia('(max-width:850px)').matches||!engine.current)return
   const y=world.getBoundingClientRect().top
   if(y<(big?0:110))world.scrollIntoView({block:'start',behavior:'instant'})
  },[edit,room,product])
  useEffect(()=>{
   const onKey=e=>{if(e.key==='Escape'){if(edit)endEdit();else if(big)setBig(false);else if(tour&&!all)open('all')}}
   window.addEventListener('keydown',onKey)
   return()=>window.removeEventListener('keydown',onKey)
  })
  useEffect(()=>{
   if(!big)return
   const before=document.body.style.overflow;document.body.style.overflow='hidden'
   return()=>{document.body.style.overflow=before}
  },[big])
  const inUse=tr('运动','Workout'),stored=tr('收纳','Stored')
  const dimension=v=>v?.map(n=>String(+(n*(cm?2.54:1)).toFixed(1))).join(' × ')+' '+(cm?'cm':'in')
  const photo=id=>asset('./assets/small-space/'+id.toLowerCase()+'.jpg')
  const modelName=id=>LABELS[id][zh?0:1]
  const roomTabs=<div className="sp-rooms" role="group" aria-label={tr('选择位置','Choose a space')}>{Object.keys(names).filter(r=>tour||r!=='all').map(r=><button type="button" key={r} data-room={r} onClick={()=>open(r)} aria-pressed={r===room}>{r==='all'&&<I i="cube" size={16}/>}{names[r]}</button>)}</div>
  const switcher=<div className="sp-switch" role="group" aria-label={tr('器材状态','Equipment status')}>{[inUse,stored].map((s,i)=><button key={i} data-mode={i} aria-pressed={i===Math.round(amount)} onClick={()=>mode(i)}>{s}</button>)}</div>
  const pids=placement?GEAR:all?[]:available[room]
  const productsRow=pids.length>1&&<div className="sp-options" role="group" aria-label={tr('选择器材','Choose equipment')}>
   {pids.map(id=><button key={id} data-model={id} aria-pressed={id===product} onClick={()=>choose(id)}><img src={photo(id)} alt=""/><span>{id}</span></button>)}
  </div>
  const info=!all&&<div className="sp-info">
    <div className="sp-current"><img src={photo(product)} alt={current.name}/><div><small>MERACH {product}</small><h4>{modelName(product)}</h4></div>
    {current.open&&<button onClick={()=>setCm(x=>!x)} className="sp-unit" title={tr('切换单位','Switch units')}>{cm?'cm':'in'} ⇄</button>}</div>
    {current.open?<dl>{[current.open,current.store].map((dim,i)=><div key={i} data-current={i===Math.round(amount)}><dt>{i?tr('收纳尺寸','Stored'):tr('使用尺寸','In use')}</dt><dd>{dimension(dim)}</dd></div>)}</dl>:<p className="sp-fine">{tr('P14 尺寸请以商品页为准，模型仅作示意。','See the product page for P14 dimensions. Illustration only.')}</p>}
    <p className="sp-method">{methods[product]}</p>
    <div className="sp-cta"><Button size="md" variant="primary" onClick={()=>window.open(current.url,'_blank','noopener,noreferrer')}>{tr('查看商品','View product')}<I i="arrow" size={16}/></Button>
    <Button size="md" variant="outline" onClick={()=>jump('compare')}>{tr('对比参数','Compare')}</Button></div>
  </div>
  const editor=<div className="sp-editor">
   <h3>{tr('调整','Place')} {product}</h3><p>{tr('点蓝色区域放置器材中心，也可拖动。方向键每次微调 10 cm。','Tap the blue area to place the centre, or drag. Each arrow moves it 10 cm.')}</p>
   <div className="sp-dpad">{[['up',0,-1],['back',-1,0],['down',0,1],['arrow',1,0]].map(([icon,x,z],i)=><Tool key={icon} icon={icon} label={tr(['前移','左移','后移','右移'][i],['Forward','Left','Back','Right'][i])} onClick={()=>step(x,z)}/>)}</div>
   <div className="sp-edittools"><Tool icon="rotate" label={tr('旋转 90°','Rotate 90°')} onClick={()=>step(0,0,1)}>90°</Tool>
   <Tool icon="undo" disabled={!historyStack.length} label={tr('撤销','Undo')} onClick={undo}>{tr('撤销','Undo')}</Tool>
   <Tool icon="reset" label={tr('恢复推荐位置','Reset layout')} onClick={()=>{remember(layout[room]);setRoomLayout(home[room]);setWarn('')}}>{tr('复位','Reset')}</Tool></div>
   <Button block variant="primary" onClick={endEdit}>{tr('完成摆放','Done')}<I i="done"/></Button>
  </div>
  const title= tour?tr('你准备在哪里运动？','Where will you work out?'):storage?tr('运动结束，把空间还给生活。','Give the floor back to your home.'):tr('试试器材怎么摆。','Find a spot for your equipment.')
  const pins=all?Object.keys(defaults):Object.keys(layout[room])
  const renderPin=k=><button type="button" key={k} data-pin={k} className={'sp-pin '+(all?'is-zone':'')+(k===product?' is-current':'')} onClick={()=>choose(k)}><span>{all?names[k]:k==='W50'&&amount>.65&&(!storage||product===k)?(room==='bedroom'?tr('床下 · W50','Under bed · W50'):tr('沙发下 · W50','Under sofa · W50')):k}{all&&<I i="chev" size={14}/>}</span><i/></button>
  const fallbackImages={living:'scene-walk-strength.png',bedroom:closeToStored?'room-living.png':'home-v3/moment-bedroom-1.webp',corner:'home-v3/v3/room-rowing.webp'}
  return <section id="space-experience" className={'ss-wrap room-lab view-'+variant+(all?' is-all':' is-focused')+(big?' expanded':'')+(edit?' is-edit':'')}>
   <div className="sp-head">
    <div className="sp-variants" role="group" aria-label={tr('体验模式','Explore modes')}>{Object.entries(variants).map(([code,label])=><button key={code} data-view={code} aria-pressed={code===variant} onClick={()=>changeView(code)}>{label}</button>)}</div>
    <div className="sp-meta"><button onClick={shop} aria-label={all?tr('选购全部','Shop all'):tr('选购本区','Shop room')}><span>{all?tr('选购全部','Shop all'):tr('选购本区','Shop room')}</span><I i="arrow" size={15}/></button></div>
   </div>
   <div className="sp-main">
    <div className="sp-heading"><h2>{title}</h2>{roomTabs}</div>
    <div className="sp-layout">
      <div className="sp-world">
        <div className="sp-canvas" ref={host}>
         <canvas aria-label={tr('3D 户型，左右拖动旋转。也可使用房间按钮。','3D home. Drag to orbit or use the room buttons.')} hidden={fallback}/>
         {!fallback&&!edit&&pins.map(renderPin)}
         {fallback&&<div className="sp-fallback">{(all?Object.keys(defaults):[room]).map(k=><button key={k} onClick={()=>open(k)}><img className={k==='living'&&product==='T12'?'sp-fallback-product':''} src={k==='living'&&product==='T12'?photo(product):asset('./assets/'+fallbackImages[k])} alt=""/><span>{names[k]}</span></button>)}</div>}
        </div>
        <div className="sp-float">
         {tour&&!all?<button className="sp-back" onClick={()=>open('all')}><I i="back" size={16}/>{tr('返回全屋','All rooms')}</button>:!storage&&!edit&&switcher}
         {storage&&<span className="sp-number">{names[room]}　/　{product}</span>}
         {edit&&<span className="sp-number">{tr('平面摆放','Plan view')} · {product}</span>}
         {!fallback&&<div className="sp-tools">{!edit&&<Tool active={top} icon={top?'cube':'plan'} label={top?tr('切回 3D','Back to 3D'):tr('俯视平面图','Floor plan')} onClick={()=>setTop(x=>!x)}>{top?'3D':tr('平面','Plan')}</Tool>}
         {!edit&&<Tool icon="reset" label={tr('视角复位','Reset view')} onClick={()=>{setTop(false);engine.current?.reset()}}/>}
         <Tool icon={big?'close':'expand'} label={big?tr('退出放大','Close'):tr('放大空间','Expand')} onClick={()=>setBig(x=>!x)}/></div>}
        </div>
        {!fallback&&!top&&!edit&&<div className="sp-zoom"><Tool label={tr('拉近','Zoom in')} icon="plus" onClick={()=>engine.current?.zoom(1.16)}/><Tool label={tr('拉远','Zoom out')} icon="minus" onClick={()=>engine.current?.zoom(1/1.16)}/></div>}
        {storage?<div className="sp-slider"><button onClick={()=>mode(0)}>{inUse}</button><input aria-label={tr('收纳进度','Storage progress')} type="range" min="0" max="100" step="1" value={Math.round(amount*100)} style={{'--percentage':amount*100+'%'}} onChange={e=>{setScrub(true);setAmount(+e.target.value/100)}}/><button onClick={()=>mode(1)}>{stored}</button></div>:
        <div className="sp-hint" role="status">{warn|| (fallback?tr('图片预览 · 3D 不可用','Image preview · 3D unavailable'):edit?tr('点蓝色区域或拖动','Tap blue or drag'):all?tr('拖动旋转，点位置进入','Drag to rotate · Choose a room'):top?tr('俯视图','Floor plan'):tr('左右拖动旋转视角','Drag to rotate'))}</div>}
      </div>
      {!all&&<aside className="sp-panel">
       {edit?editor:<>
         {storage?<><h3>{storageTitle[product]}</h3>
          <p>{tr('拖动下方滑杆，或一键播放收纳过程。','Drag the slider or play the storage transition.')}</p>
          <button className="sp-play" onClick={()=>mode(amount>.5?0:1)}><I i="play" size={15}/>{amount>.5?tr('重新展开','Set up again'):tr('演示收纳','Show storage')}</button></>:
          placement?<><h3>{tr('选一件器材','Choose equipment')}</h3><p>{tr('点型号定位，或在平面图里试摆。','Pick a model, then adjust its position on the plan.')}</p></>:
          <div className="sp-panel-top"><h3>{names[room]}</h3>{switcher}</div>}
         {productsRow}
         {placement&&product==='W50'&&<div className="sp-where">{['living','bedroom'].map(r=><button key={r} aria-pressed={r===room} onClick={()=>open(r,'W50')}>{names[r]}</button>)}</div>}
         {placement&&!fallback&&<button className="sp-place" onClick={startEdit}><I i="move"/>{tr('移动或旋转器材','Move or rotate')}</button>}
         {info}
       </>}
      </aside>}
    </div>
   </div>
   <div className="sp-foot"><span>{tr('3D 布局及收纳动作仅作示意。请按产品说明核对尺寸、活动净空与收纳方向。','Illustration only. Check dimensions, clearance and storage instructions for each model.')}</span>
    <div className="sp-extra"><button onClick={apartmentShop}>{tr('公寓器材','Shop')} S15 / Q1S <I i="chev" size={15}/></button><button onClick={()=>jump('apartment')}>{tr('公寓运动指南','Apartment guide')} <I i="chev" size={15}/></button></div></div>
  </section>
 }
}
