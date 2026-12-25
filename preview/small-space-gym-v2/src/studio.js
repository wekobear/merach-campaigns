import * as T from 'three'
import {placeLabels} from './labels.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {building,shade} from './building.js'
import {makeInterior} from './interiors.js'
import {createEquipment} from './equipment.js'
import {createT12} from './treadmill.js'
import {GEAR,FURN,obj,valid,snapUnderBed,underBed} from './plans.js'
const vec=(...args)=>new T.Vector3(...args)
function dispose(root){
 root.traverse(n=>{
   n.geometry?.dispose()
   for(const m of [n.material].flat())if(m){m.map?.dispose();m.bumpMap?.dispose();m.dispose()}
 })
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
function make(type){
 if(!GEAR.includes(type))return {group:makeInterior(type)}
 const product=type==='T12'?createT12():createEquipment(type)
 const [w,d]=[obj(type).w,obj(type).d]
 const shadow=shade(w*1.6,d*1.8,.47)
 shadow.position.y=.006
 const group=new T.Group()
 group.add(product.group,shadow)
 return {group,setStored(t){shadow.scale.x=t&&type==='R28'?.3:t&&type==='T12'?.5:1;product.setStored(t)}}
}
function lights(scene,w,d,shadows){
 const sun=new T.DirectionalLight(0xfff2df,2.02)
 sun.position.set(w/2+4,7,d/2+3.6);sun.target.position.set(w/2,0,d/2)
 if(shadows){
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.3,far:24})
  sun.shadow.bias=-.00027;sun.shadow.normalBias=.012;sun.shadow.radius=3
 }
 const sky=new T.HemisphereLight(0xfffcf5,0xcfbfae,1.13)
 scene.add(sky,sun,sun.target)
}
const thumbs={}
export function createStudio(canvas,p,api){
 const scene=new T.Scene(),planCam=new T.OrthographicCamera(-1,1,1,-1,.08,95)
 const closeCam=new T.PerspectiveCamera(49,1,.06,90)
 let camera=planCam
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,canvas,powerPreference:'high-performance'})
 renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1))
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const env=new RoomEnvironment(),baker=new T.PMREMGenerator(renderer)
 const lighting=baker.fromScene(env,.04);env.dispose();baker.dispose()
 scene.environment=lighting.texture;scene.environmentIntensity=.31
 const {w,d}=p
 lights(scene,w,d,true)
 let width=1,height=1,flat=false,items=[],sel,frame,dead,drag,ghost
 let yaw=-.41,pitch=.76,zoom=1,focus
 const models=new Map()
 const shell=building(p,request);scene.add(shell.root)
 const base=new T.Mesh(new T.PlaneGeometry(80,80),new T.ShadowMaterial({color:0x382c22,opacity:.045}))
 base.rotation.x=-Math.PI/2;base.position.y=-.237;base.receiveShadow=true;scene.add(base)
 const penumbra=shade(w*1.8,d*1.82,.28);penumbra.position.set(w/2,-.232,d/2);scene.add(penumbra)
 const ring=new T.Group(),edge=new T.MeshBasicMaterial({color:0x007caa,depthTest:false,transparent:true,opacity:.98})
 const tint=new T.MeshBasicMaterial({color:0x00b7ed,transparent:true,opacity:.18,depthWrite:false})
 const cover=new T.Mesh(new T.BoxGeometry(1,.006,1),tint);ring.add(cover)
 for(let a of [-1,1]){
  for(let axis of [true,false]){
   const m=new T.Mesh(new T.BoxGeometry(axis?1:.014,.008,axis?.019:1),edge)
   m.position.set(axis?0:a*.5,.003,axis?a*.5:0);m.renderOrder=10;ring.add(m)
  }
 }
 scene.add(ring)
 const ray=new T.Raycaster(),plane=new T.Plane(vec(0,1,0),0)
 function request(){if(!dead&&!frame)frame=requestAnimationFrame(paint)}
 function paint(){
  frame=0
  if(dead||width<=0)return
  const az=flat?0:yaw,el=flat?Math.PI/2-.00001:pitch
  const cx=focus?.x??w/2,cz=focus?.z??d/2,cy=flat?0:focus?.y??.84
  const a=Math.abs(Math.sin(az)),b=Math.abs(Math.cos(az)),aspect=width/height
  const extentH=(a*w+b*d)*Math.sin(el)+(flat?0:2.58*Math.cos(el))
  const sideW=b*w+a*d
  const size=Math.max((extentH+.38)/.87,(sideW+.38)/(.89*aspect))/zoom
  const close=focus?.close&&!flat
  camera=close?closeCam:planCam
  const distance=close?Math.max(2.15,3.05/aspect)/zoom:24
  camera.position.set(cx+distance*Math.sin(az)*Math.cos(el),cy+distance*Math.sin(el),cz+distance*Math.cos(az)*Math.cos(el))
  camera.lookAt(cx,cy,cz)
  camera.aspect=aspect;Object.assign(camera,{left:-size*aspect/2,right:size*aspect/2,top:size/2,bottom:-size/2})
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  shell.setAngle(az,flat)
  ring.visible=!close&&!!(ghost||items.some(it=>it.id===sel))
  // Keep a grab handle on the bed even when it completely occludes the pad.
  const projected=[]
  for(const el of canvas.parentNode.querySelectorAll('[data-pad]')){
   const item=items.find(it=>it.id===el.dataset.pad)
   if(!item)continue
   const at=vec(item.x,.70,item.z).project(camera)
   if(ghost?.id===item.id||Math.abs(at.z)>1){el.style.visibility='hidden';continue}
   projected.push({el,x:(1+at.x)*width/2,y:(1-at.y)*height/2})
  }
  if(projected.length)placeLabels(canvas,projected,canvas.parentNode.querySelectorAll('.pl-zooms, .pl-orbit, .pl-hint, .pl-selected'))
  renderer.render(scene,camera)
  canvas.dataset.ready='true'
 }
 function resize(){
  width=canvas.clientWidth;height=canvas.clientHeight
  if(width&&height){renderer.setSize(width,height,false);request()}
 }
 function cast(x,y){
  const r=canvas.getBoundingClientRect()
  ray.setFromCamera({x:(x-r.left)*2/r.width-1,y:1-(y-r.top)*2/r.height},camera)
  return ray.ray.intersectPlane(plane,vec())
 }
 function hit(){
  for(const h of ray.intersectObjects([...models.values()].map(o=>o.group),true)){
   if(h.object.material?.transparent&&h.object.material.opacity<.6)continue
   let target=h.object
   while(target.parent&&target.parent!==scene)target=target.parent
   if(target.userData.uid)return items.find(it=>it.id===target.userData.uid)
  }
 }
 function sync(){
  const show=ghost?[...items.filter(o=>o.id!==ghost.id),ghost]:items
  for(const [id,node] of models)if(!show.some(it=>it.id===id)){
    scene.remove(node.group);dispose(node.group);models.delete(id)
  }
  ring.visible=false
  for(const it of show){
   let node=models.get(it.id)
   if(node&&node.type!==it.type){scene.remove(node.group);dispose(node.group);node=null}
   if(!node){
     node=make(it.type);node.type=it.type;node.group.userData.uid=it.id
     models.set(it.id,node);scene.add(node.group)
   }
   node.group.position.set(it.x,.008,it.z)
   node.group.rotation.y=it.angle
   if(node.stored!==!!it.stored){node.setStored?.(it.stored?1:0);node.stored=!!it.stored}
   if((ghost?.id??sel)===it.id){
     const ok=!ghost||valid(p,items,it)
     ring.visible=true;ring.position.set(it.x,.019,it.z)
     ring.scale.set(it.w+.076,1,it.d+.076);ring.rotation.y=it.angle
     edge.color.set(ok?0x008abe:0xd43e24);tint.color.set(ok?0x00b3f1:0xff4837)
   }
  }
  request()
 }
 function start(e,type,storedId){
   if(e.button!==0||drag||!e.isPrimary)return
   const {clientX:x,clientY:y,pointerId:pid}=e
   const ground=cast(x,y)
   const picked=storedId?items.find(it=>it.id===storedId):type?api.next(type):hit()
   drag={x,y,pid,ground,picked,type,storedId,yaw,pitch,focus,pan:e.shiftKey||flat}
   if(!type&&picked)api.select(picked.id)
   if(type)e.preventDefault()
   e.currentTarget?.setPointerCapture?.(pid)
 }
 function move(e){
  if(!drag||drag.pid!==e.pointerId)return
  const x=e.clientX,y=e.clientY,dx=x-drag.x,dy=y-drag.y
  if(!drag.moved&&Math.hypot(dx,dy)<5)return
  drag.moved=true
  const {picked,type,ground}=drag
  if(picked&&ground){
    const b=canvas.getBoundingClientRect()
    const over=x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom
    const aim=cast(x,y)
    const centered=type||drag.storedId
    const raw=over&&aim?{...picked,x:+(aim.x+(centered?0:picked.x-ground.x)).toFixed(2),z:+(aim.z+(centered?0:picked.z-ground.z)).toFixed(2)}:null
    ghost=raw?snapUnderBed(items,raw):null
    api.hint(!ghost?'drag':!valid(p,items,ghost)?'conflict':underBed(items,ghost)?'under':'drop')
    if(type){const marker=canvas.parentNode.querySelector('.pl-cursor');marker.hidden=over;marker.style.transform='translate3d('+x+'px,'+y+'px,0)'}
    sync()
  }else{
    if(drag.pan){
      const unit=(camera.top-camera.bottom)/height
      focus={x:(drag.focus?.x??w/2)-dx*unit,y:drag.focus?.y??.84,z:(drag.focus?.z??d/2)-dy*unit}
    }else{
      yaw=drag.yaw-dx*.007;pitch=clamp(drag.pitch+dy*.005,.25,1.45)
    }
    request()
  }
 }
 function end(e){
  if(!drag||drag.pid!==e.pointerId)return
  const data=drag,final=ghost
  drag=ghost=null;api.hint('')
  canvas.parentNode.querySelector('.pl-cursor').hidden=true
  if(e.type==='pointerup'){
    if(data.moved&&data.picked&&final)api.place(final)
    if(!data.moved&&data.type)api.add(data.type)
    if(!data.moved&&!data.picked)api.select(null)
  }
  sync()
 }
 const down=e=>start(e)
 canvas.addEventListener('pointerdown',down)
 window.addEventListener('pointermove',move)
 window.addEventListener('pointerup',end)
 window.addEventListener('pointercancel',end)
 document.fonts.ready.then(request)
 const observer=new ResizeObserver(resize);observer.observe(canvas);resize()
 function reset(){zoom=1;yaw=-.41;pitch=.76;focus=null;sync()}
 function icons(){
  if(!thumbs.sofa){
   const studio=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,25)
   studio.environment=scene.environment;studio.environmentIntensity=.38
   lights(studio,0,0,false)
   renderer.setSize(168,126,false)
   for(const type of FURN){
    const group=makeInterior(type);studio.add(group)
    const bounds=new T.Box3().setFromObject(group),mid=bounds.getCenter(vec()),s=bounds.getSize(vec())
    const half=Math.max(s.x*.49+s.z*.26,(s.y*.46+s.z*.20+s.x*.09)) * 1.09
    cam.position.set(3,3.1,5.8).add(mid);cam.lookAt(mid)
    Object.assign(cam,{left:-half*4/3,right:half*4/3,top:half,bottom:-half})
    cam.updateProjectionMatrix()
    renderer.render(studio,cam);thumbs[type]=canvas.toDataURL('image/png')
    studio.remove(group);dispose(group)
   }
   resize();paint()
  }
  return thumbs
 }
 return {
  update(list,active,top){items=list;sel=active;if(focus?.close&&focus.id!==active)reset();if(top!==flat){flat=top;reset()}sync()},
  start,icons,reset,
  zoom(n){zoom=clamp(zoom*n,.75,3);request()},
  orbit(n){yaw+=n;request()},
  center(it){
    if(focus?.close&&focus.id===it.id){reset();return}
    focus={x:it.x,y:.40,z:it.z,close:true,id:it.id};zoom=flat?2:1;pitch=.43
    yaw=it.z<d*.35?-.44:it.x>w*.8?-.93:-.58
    request()
  },
  dispose(){dead=true;observer.disconnect();cancelAnimationFrame(frame)
   canvas.removeEventListener('pointerdown',down);window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end)
   window.removeEventListener('pointercancel',end)
   dispose(scene);lighting.dispose();renderer.dispose()
  }
 }
}
