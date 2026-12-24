import {BedDouble, Sofa, Dumbbell, Building2, Box, Package, Scan, Plus, Minus, RotateCcw, Move, Footprints, Archive, ArrowLeftRight, Info} from 'lucide'
import {GEAR} from './plans.js'
import {stations,canPlace} from './layout.js'
import {rooms,dimension,area,price} from './guidance.js'
import {createScene} from './scene.js'

export function makeSpace(React,Store,Icon,photo,ProductLink,CompareButton) {
  const {useContext,useRef,useState,useLayoutEffect,useEffect}=React
  return function Space({browse}){
    const {t,zh,sku,room,product,selectRoom,selectModel,tips,cm,setCm,previewKey,checked}=useContext(Store)
    const [view,setView]=useState('room')
    const [stored,setStored]=useState(false)
    const [fallback,setFallback]=useState(false)
    const [poses,setPoses]=useState({})
    const host=useRef(null),engine=useRef(null),live=useRef({})
    const key=room+sku
    const pose=poses[key]||stations[room][sku]
    const item=product(sku)
    const dims=stored?item.store:item.open
    const place=next=>{
      if(stored||!canPlace(room,sku,next))return
      setPoses(prev=>({...prev,[key]:next}))
    }
    function reset(){
      setPoses(prev=>({...prev,[key]:stations[room][sku]}))
      engine.current?.reset()
    }
    function camera(v){
      if(view===v)engine.current?.reset()
      setView(v)
    }
    // A product jump always starts in use. The two toggles remain independent
    // while orbiting, so changing perspective never folds a machine.
    useLayoutEffect(()=>{setStored(false);setView('room')},[key,previewKey])
    live.current={room,product:sku,view,stored,pose,place,previewKey}
    useLayoutEffect(()=>{engine.current?.update(live.current)},[room,sku,view,stored,pose,previewKey,zh])
    useEffect(()=>{
      const el=host.current
      let alive=true
      const failed=()=>{if(alive)setFallback(true)}
      const frame=requestAnimationFrame(()=>{
        if(!el.querySelector('canvas').getContext('webgl2',{antialias:true,alpha:true,powerPreference:'low-power'}))return failed()
        try{
          engine.current=createScene(el,{move:p=>live.current.place(p),failed})
          engine.current.update(live.current)
        }catch(error){console.error('Could not load the studio',error);failed()}
      })
      return ()=>{alive=false;cancelAnimationFrame(frame);engine.current?.dispose();engine.current=null}
    },[])
    function nudge(e){
      const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
      if(!delta||stored)return
      e.preventDefault()
      place([pose[0]+delta[0]*.05,pose[1]+delta[1]*.05,pose[2]])
    }
    const hidePad=stored&&sku==='W50'&&room!=='corner'
    const spot=room==='bedroom'?t('床下','Under bed'):t('沙发下','Under sofa')
    const scenes={bedroom:BedDouble,living:Sofa,corner:Dumbbell}
    const views=[
      ['room',Box,t('房间','Room')],['storage',Package,t('收纳视角','Storage')],['top',Scan,t('俯视','Top-down')]
    ]
    useLayoutEffect(()=>{
      if(checked.length!==2)return
      const el=host.current.closest('#studio')
      const rect=el.getBoundingClientRect()
      if(rect.top>0&&rect.top<innerHeight*.5&&rect.bottom>innerHeight-88)el.scrollIntoView({behavior:'instant',block:'start'})
    },[checked.length])
    const workout=t('展开','Workout'),storage=t('收纳','Stored')
    const tip=sku==='W50'&&room!=='corner'?
      t('整机不折叠，确认'+(room==='bedroom'?'床':'沙发')+'下开口和通道净空。','Non-folding. Check '+(room==='bedroom'?'under-bed':'under-sofa')+' and aisle clearance.'):
      t(...rooms[room].tip)
    return <section className="wrap studio-section">
      <div className="intro">
        <h1>{t('小空间，也能自在运动。','A full home gym in a small space.')}</h1>
        <p>{t('拖动器材试摆，看看运动后如何收纳。','Drag the equipment into place. See how it stores.')}</p>
      </div>
      <div id="studio" data-location={room} data-model-id={sku} data-state={stored?'stored':'workout'} tabIndex={-1}>
        <div className="theatre">
          <div className="room-strip" data-obstacle="">
            <div className="segment" role="group" aria-label={t('选择房间','Choose a space')}>
              {Object.entries(scenes).map(([k,icon])=>
                <button key={k} data-room={k} aria-pressed={k===room} onClick={()=>selectRoom(k)}><Icon i={icon}/>{t(...rooms[k].label)}</button>)}
            </div>
            <button className="apt" onClick={tips} aria-label={t('公寓贴士','Apartment tips')}><Icon i={Building2}/>{t(...rooms.apartment.label)}<Icon i={Info} size={14}/></button>
          </div>
          <div ref={host} className="stage">
            <canvas hidden={fallback} aria-label={t('拖动空白区域旋转，拖动器材移动','Drag the room to orbit, or drag equipment to move it')}/>
            {!fallback?<><div className="pin-line" aria-hidden="true"/>
              <button data-pin={sku} className="pin" onKeyDown={nudge}
                title={stored?t('点击展开','Return to workout'):t('拖动或用方向键移动，点击查看近景','Drag or use arrow keys to move. Tap for a closer look.')}
                onClick={()=>{if(stored)setStored(false);else camera(view==='storage'?'room':'storage')}}>
                <Icon i={stored?Archive:Move} size={16}/>{sku}{hidePad?' · '+spot:''}
              </button></>:<div className="fallback"><img src={photo(item)} alt={item.name}/>{t('图片预览，3D 暂不可用','Photo preview · 3D unavailable')}</div>}
          </div>
          <div className="mode-strip" data-obstacle="">
            <div className="segment" role="group" aria-label={t('器材状态','Equipment status')}>
              {[workout,storage].map((v,i)=><button key={i} data-mode={i} aria-pressed={Boolean(i)===stored} onClick={()=>setStored(Boolean(i))}><Icon i={i?Archive:Footprints} size={16}/>{v}</button>)}
            </div>
          </div>
          {!fallback&&<div className="zoom-stack" data-obstacle="">
            <button aria-label={t('放大','Zoom in')} onClick={()=>engine.current?.zoom(1.16)}><Icon i={Plus} size={20}/></button>
            <button aria-label={t('缩小','Zoom out')} onClick={()=>engine.current?.zoom(1/1.16)}><Icon i={Minus} size={20}/></button>
            <button aria-label={t('复位视角与摆放','Reset view and placement')} onClick={reset}><Icon i={RotateCcw}/></button>
          </div>}
          {!fallback&&<div className="view-strip segment" data-obstacle="" role="group" aria-label={t('切换视角','Camera view')}>
            {views.map(([id,icon,name])=><button key={id} data-view={id} aria-pressed={view===id} onClick={()=>camera(id)}><Icon i={icon} size={16}/>{name}</button>)}
          </div>}
          <div className="model-strip" data-obstacle="" role="group" aria-label={t('选择器材','Choose equipment')}>
            {GEAR.map(id=><button key={id} aria-pressed={sku===id} data-model={id} onClick={()=>selectModel(id)}><img draggable="false" src={photo(product(id))} alt=""/>{id}</button>)}
          </div>
        </div>
        <div className="dock">
          <div className="identity">
            <h2>{item.name}</h2><strong>{price(item)}</strong>
          </div>
          <div className="measure" aria-live="polite">
            {dims?<><div><span>{stored?storage:workout} · {area(dims,cm)}</span><b>{dimension(dims,cm)}</b></div>
              <button className="unit" aria-label={t('切换单位','Switch units')} onClick={()=>setCm(v=>!v)}>{cm?'cm':'in'} <Icon i={ArrowLeftRight} size={14}/> {cm?'in':'cm'}</button></>:
              <p>{t('P14 仅作示意，请到商品页核实尺寸。','Illustration only. Verify P14 dimensions on the product page.')}</p>}
          </div>
          <p className="space-tip"><Icon i={Info} size={16}/>{tip}</p>
          <div className="buy">
            <CompareButton studio id={sku}/><ProductLink item={item}/>
          </div>
        </div>
        {checked.length===1&&checked[0]===sku&&<button className="one-more" onClick={browse}>{t('再选一款即可对比','Choose one more model to compare')} ↓</button>}
      </div>
    </section>
  }
}
