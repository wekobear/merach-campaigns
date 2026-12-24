import * as T from 'three'
import {placeLabels} from './labels.js'
import {architecture,softShadow,plans} from './house.js'
import {furnish} from './furnish.js'
import {createEquipment} from './equipment.js'
import {createT12} from './treadmill.js'
import {folded,widths,canPlace} from './layout.js'

const vec=(...args)=>new T.Vector3(...args)
const clamp=(v,min,max)=>Math.max(min,Math.min(v,max))
const lerp=T.MathUtils.lerp
const smooth=x=>x*x*(3-2*x)
export function createScene(host,handlers){
 const canvas=host.querySelector('canvas')
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'})
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2))
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,100)
 const sun=new T.DirectionalLight(0xfff2df,2.12)
 sun.position.set(-5,9,4)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-6,right:6,top:5.5,bottom:-5.5,near:.2,far:24})
 sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0003;sun.shadow.normalBias=.017
 const fill=new T.DirectionalLight(0xf4f8ff,.64);fill.position.set(5,4,1)
 scene.add(new T.HemisphereLight(0xfffbf7,0xffe4cd,1.64),sun,fill)
 const rooms={},models={}
 for(const [key,pl] of Object.entries(plans)){
   const root=new T.Group()
   root.position.set(pl.x,0,pl.z)
   root.add(architecture(key),furnish(key))
   const ground=softShadow(pl.w*1.68,pl.d*1.68,.25)
   ground.position.set(.05,-.23,-.07)
   root.add(ground)
   scene.add(root);rooms[key]=root
 }
 function ensureModel(key,id){
   if(models[key+id])return
   const model=id==='T12'?createT12():createEquipment(id),[w,d]=widths[id],shadow=softShadow(w*1.42,d*1.64,.53)
   rooms[key].add(model.group,shadow)
   models[key+id]={...model,shadow,id,key}
 }
 const floor=new T.Mesh(new T.PlaneGeometry(50,50),new T.ShadowMaterial({color:0x563b27,opacity:.105}))
 floor.rotation.x=-Math.PI/2;floor.position.y=-.226;floor.receiveShadow=true;scene.add(floor)
 const outline=new T.LineLoop(new T.BufferGeometry().setFromPoints([vec(-.5,0,-.5),vec(.5,0,-.5),vec(.5,0,.5),vec(-.5,0,.5)]),new T.LineBasicMaterial({color:0x0089bb}))
 const mat=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0x14c3ff,transparent:true,opacity:.19,depthWrite:false}))
 mat.rotation.x=-Math.PI/2;outline.add(mat);scene.add(outline)
 const maskCanvas=document.createElement('canvas')
 maskCanvas.width=320;maskCanvas.height=320
 const maskTexture=new T.CanvasTexture(maskCanvas)
 const mask=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:maskTexture,transparent:true,depthWrite:false}))
 mask.rotation.x=-Math.PI/2;scene.add(mask)
 function prepareMask(key,id,layout){
  const {x,z,w,d}=plans[key]
  const dir=layout[key][id][2]
  mask.position.set(x,.025,z);mask.scale.set(w,d,1)
  const c=maskCanvas.getContext('2d');c.clearRect(0,0,320,320)
  c.fillStyle='rgba(0,147,255,.28)'
  const n=80
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    if(canPlace(key,id,[((i+.5)/n-.5)*w,((j+.5)/n-.5)*d,dir],layout[key]))
      c.fillRect(i*4,j*4,4,4)
  }
  maskTexture.needsUpdate=true
 }
 const grid=new T.GridHelper(12,60,0x6d6254,0x6d6254);grid.material.transparent=true;grid.material.opacity=.12;grid.position.set(0,.023,0);scene.add(grid)
 const rc=new T.Raycaster(),plane=new T.Plane(vec(0,1,0),0)
 let settings,old,frame,disposed=false,drag,view,width=1,height=1,zoom=1,spin=0,tilt=0
 let transition,mode=0,modeTween
 const low=window.matchMedia('(prefers-reduced-motion: reduce)')
 function target(){
   const {room,top,edit,variant}=settings
   const all=room==='all'
   const pl=plans[room]||{x:0,z:0,w:8.4,d:5.2}
   const yaw=top?0:spin+(all?.46:room==='bedroom'?-.42:room==='living'?.49:.52)
   const pitch=top?Math.PI/2-.00001:clamp((all?.65:variant==='storage'?.49:.61)+tilt,.29,1.28)
   const sy=Math.abs(Math.sin(yaw)),cy=Math.abs(Math.cos(yaw))
   const aspect=width/height
   const h=room==='corner'?(top?0:1.04):2.4
   const w=pl.w*cy+pl.d*sy
   const d=(pl.d*cy+pl.w*sy)*Math.sin(pitch)+h*Math.cos(pitch)
   const gap=all?(width<560?.92:.9):.88
   const worldSize=Math.max(w/aspect/gap,d/(top?.83:all?.84:room==="bedroom"?.77:.84))/(top?1:zoom)
   return {x:pl.x,y:top?0:all?.73:room==='corner'?.43:.85,z:pl.z-(top?0:room==='living'?.42:all?.23:.13),yaw,pitch,size:worldSize}
 }
 function fly(snap=false){
   const dst=target()
   if(snap||!view||low.matches){transition=null;view=dst}
   else transition={from:view,to:dst,t0:performance.now(),duration:settings.variant==='storage'?580:690}
   request()
 }
 function request(){if(!frame&&!disposed)frame=requestAnimationFrame(render)}
 function positionItems(){
  for(const {key,id,group,setStored,shadow} of Object.values(models)){
   const active=key===settings.room
   const visible=(active||settings.room==='all')&&Object.hasOwn(settings.layout[key],id)
   group.visible=shadow.visible=visible
   if(!visible)continue
   const start=settings.layout[key][id],end=folded[key][id]
   const t=settings.variant==='storage' && settings.product!==id?0:mode
   const move=id==='W50'?t:smooth(clamp((t-.34)/.66,0,1))
   const p=group.position
   p.set(lerp(start[0],end[0],move),key==='living'?.013:key==='bedroom'?.005:.017,lerp(start[1],end[1],move))
   group.rotation.y=lerp(start[2],end[2],move)
   setStored(id==='P14'?Math.min(t*1.58,1):t)
   shadow.position.set(p.x,p.y+.001,p.z)
   shadow.rotation.order='YXZ';shadow.rotation.y=group.rotation.y
   if(id==='R28')shadow.scale.x=1-.69*t
   if(id==='T12')shadow.scale.x=lerp(1,.65024/widths.T12[0],t)
   if(settings.edit&&active&&settings.product===id){
    outline.position.set(p.x+plans[key].x,.027,p.z+plans[key].z);outline.rotation.y=group.rotation.y
    outline.scale.set(widths[id][0]+.15,1,widths[id][1]+.15)
   }
  }
  outline.visible=grid.visible=mask.visible=settings.edit
 }
 function movePins(){
   const {room}=settings,projected=[]
   host.querySelectorAll('[data-pin]').forEach(el=>{
     const key=el.dataset.pin
     const isRoom=key in plans
     const model=models[isRoom?key+settings.anchors[key]:room+key]
     if(!model?.group.visible||!rooms[model.key].visible){el.style.visibility='hidden';return}
     const {group,key:zone,id}=model
     const point=group.getWorldPosition(vec())
     const t=settings.variant==='storage'&&settings.product!==id?0:mode
     point.y+=lerp(id==='T12'?.93:id==='R28'?.43:id==='P14'?.67:.16,id==='T12'?1.1:id==='R28'?.9:.23,t)
     if(id==='W50' && zone!=='corner' && (settings.variant!=='storage'||settings.product===id)){
       // Move the caption to the lip of the opening as the pad disappears.
       const hide=smooth(clamp((mode-.6)/.4,0,1))
       point.y=lerp(point.y,.12,hide)
       if(zone==='bedroom')point.x=lerp(point.x,plans[zone].x-.72,hide)
       else point.z=lerp(point.z,-1.4,hide)
     }
     point.project(cam)
     projected.push({el,x:(point.x+1)*width/2,y:(1-point.y)*height/2})
   })
   placeLabels(canvas,projected,host.parentNode.querySelectorAll('.sp-float > *, .sp-zoom, .sp-slider, .sp-hint'))
 }
 function render(now){
   frame=0
   if(!settings||disposed)return
   if(transition){
    const v=clamp((now-transition.t0)/transition.duration,0,1)
    const next={}
    for(const k in transition.to)next[k]=lerp(transition.from[k],transition.to[k],smooth(v))
    view=next
    if(v>=1)transition=null
   }
   if(modeTween){
    const v=clamp((now-modeTween.t0)/900,0,1)
    mode=lerp(modeTween.from,modeTween.to,smooth(v))
    if(v>=1)modeTween=null
   }
   for(const [key,g] of Object.entries(rooms)){
    g.visible=settings.room==='all'||key===settings.room
   }
   positionItems()
   const {x,y,z,pitch,yaw,size}=view
   const radius=22*Math.cos(pitch)
   cam.position.set(x+radius*Math.sin(yaw),y+22*Math.sin(pitch),z+radius*Math.cos(yaw))
   cam.lookAt(x,y,z)
   cam.top=size/2;cam.bottom=-size/2;cam.right=size*width/height/2;cam.left=-cam.right
   cam.updateProjectionMatrix();cam.updateMatrixWorld()
   renderer.render(scene,cam)
   movePins()
   canvas.dataset.ready='true'
   canvas.dataset.visible=Object.values(models).filter(m=>m.group.visible).map(m=>m.key+'-'+m.id).join(' ')
   canvas.dataset.motion=transition||modeTween?'running':'idle'
   if(transition||modeTween)request()
 }
 function resize(){
  const rect=host.getBoundingClientRect()
  if(rect.width<5||rect.height<5)return
  width=rect.width;height=rect.height
  renderer.setSize(width,height,false)
  if(settings){if(transition)transition.to=target();else fly(true)}
 }
 function cast(ev){
   const r=host.getBoundingClientRect()
   rc.setFromCamera({x:2*(ev.clientX-r.left)/width-1,y:1-2*(ev.clientY-r.top)/height},cam)
   return rc.ray.intersectPlane(plane,vec())
 }
 function hovered(ev){
   cast(ev)
   const hits=rc.intersectObjects(Object.values(rooms).filter(g=>g.visible),true)
   for(const hit of hits){
    let node=hit.object
    if(node.material?.transparent&&node.material.opacity<.7)continue
    while(node&&node!==scene){
     if(!node.visible)break
     if(node.parent===scene){
      const key=Object.keys(rooms).find(k=>rooms[k]===node)
      if(key)return key
     }
     if(Object.hasOwn(widths,node.name))return node.name
     node=node.parent
    }
   }
   return null
 }
 function down(e){
  if(e.button!==0||drag)return
  const p=cast(e)
  if(settings.edit){
   const {product,room,layout}=settings
   const pose=layout[room][product]
   drag={pointer:e.pointerId,edit:true,x:p.x,z:p.z,pose}
   handlers.begin()
  }else drag={pointer:e.pointerId,x:e.clientX,y:e.clientY,spin,tilt}
  canvas.setPointerCapture(e.pointerId)
 }
 function move(e){
  if(!drag||e.pointerId!==drag.pointer)return
  if(drag.edit){
   const p=cast(e)
   const [x,z,a]=drag.pose
   const dx=p.x-drag.x,dz=p.z-drag.z
   if(Math.abs(dx)+Math.abs(dz)>.03)drag.moved=true
   if(drag.moved)handlers.move([Math.round((x+dx)*20)/20,Math.round((z+dz)*20)/20,a])
   return
  }
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(!drag.moved&&Math.hypot(dx,dy)<5)return
  drag.moved=true
  if(settings.top)return
  spin=clamp(drag.spin+dx*.007,-1.78,1.78)
  tilt=clamp(drag.tilt+dy*.004,-.46,.9)
  fly(true)
 }
 function up(e){
  if(!drag||e.pointerId!==drag.pointer)return
  if(drag.edit){
   if(!drag.moved&&e.type==='pointerup'&&settings.edit){
    const plan=plans[settings.room]
    const x=drag.x-plan.x,z=drag.z-plan.z
    if(Math.hypot(x-drag.pose[0],z-drag.pose[1])>.03)handlers.move([x,z,drag.pose[2]])
   }
   handlers.end()
  }
  else if(!drag.moved&&e.type==='pointerup'){
   const key=hovered(e)
   if(key)handlers.pick(key)
  }
  drag=null
 }
 const events={pointerdown:down,pointermove:move,pointerup:up,pointercancel:up,lostpointercapture:up,webglcontextlost:e=>{e.preventDefault();handlers.failed()}}
 Object.entries(events).forEach(([name,fn])=>canvas.addEventListener(name,fn))
 document.fonts.ready.then(request)
 const observer=new ResizeObserver(resize);observer.observe(host);resize()
 return {
   update(next){
     old=settings;settings=next
     for(const key of next.room==='all'?Object.keys(rooms):[next.room]){
       for(const id of Object.keys(next.layout[key]))ensureModel(key,id)
     }
     if(next.edit&&(!old?.edit||old.room!==next.room||old.product!==next.product||Object.keys(next.layout[next.room]).some(id=>{
      const before=old.layout[next.room][id],after=next.layout[next.room][id]
      return id===next.product?before[2]!==after[2]:before!==after
     })))prepareMask(next.room,next.product,next.layout)
     const changed=!old||old.room!==next.room||old.variant!==next.variant
     const refocus=changed||old.product!==next.product
     if(changed){spin=tilt=0;zoom=1}
     if(changed||old.top!==next.top||old.edit!==next.edit){
       // Jump across isolated rooms at a readable scale instead of flying over empty space.
       const swap=old&&old.room!==next.room&&old.room!=='all'&&next.room!=='all'
       if(swap){view={...target(),size:target().size*1.13,yaw:target().yaw-.12}}
       fly(!old||old.variant!==next.variant||next.edit)
     }
     if(refocus||old.amount!==next.amount||next.scrub||next.edit){
       if(refocus||low.matches||next.scrub||next.edit){mode=next.amount;modeTween=null}
       else modeTween={from:mode,to:next.amount,t0:performance.now()}
     }
     request()
   },
   reset(){spin=tilt=0;zoom=1;fly()},
   zoom(by){zoom=clamp(zoom*by,.8,1.65);fly()},
   dispose(){
    disposed=true;observer.disconnect();cancelAnimationFrame(frame)
    Object.entries(events).forEach(([name,fn])=>canvas.removeEventListener(name,fn))
    scene.traverse(obj=>{obj.geometry?.dispose();obj.material?.map?.dispose();obj.material?.dispose()})
    sun.shadow.dispose();renderer.dispose()
   }
 }
}
