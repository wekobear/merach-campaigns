import * as T from 'three'
import {architecture,softShadow,plans} from './house.js'
import {furnish} from './furnish.js'
import {createEquipment} from './equipment.js'
import {createT12} from './treadmill.js'
import {folded,widths,canPlace} from './layout.js'
import {fitPin} from './pins.js'

const vec=(...args)=>new T.Vector3(...args)
const {clamp,lerp}=T.MathUtils
const smooth=x=>x*x*(3-2*x)
const eye={bedroom:-.56,living:.49,corner:.48}
const focusHeight={W50:.16,T12:.94,R28:.48,P14:.62}

export function createScene(host,handlers){
  const canvas=host.querySelector('canvas')
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'})
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2))
  renderer.shadowMap.enabled=true
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,100)
  const sun=new T.DirectionalLight(0xfff1dc,2.02)
  sun.position.set(-4,7,3)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-3.8,right:3.8,top:4,bottom:-4,near:.2,far:20})
  sun.shadow.mapSize.set(1536,1536)
  sun.shadow.bias=-.00025
  sun.shadow.normalBias=.012
  const fill=new T.DirectionalLight(0xe5f0ff,.58)
  fill.position.set(5,4,1)
  scene.add(new T.HemisphereLight(0xfffdf8,0xffe7cc,1.39),sun,fill)
  const floor=new T.Mesh(new T.PlaneGeometry(50,50),new T.ShadowMaterial({color:0x553920,opacity:.09}))
  floor.rotation.x=-Math.PI/2
  floor.position.y=-.226
  floor.receiveShadow=true
  scene.add(floor)
  const rooms={},models={}
  let model,settings,frame,drag,view,transition,modeTween,mode=0
  let width=1,height=1,zoom=1,spin=0,tilt=0,disposed=false,suppressClick=false
  const low=matchMedia('(prefers-reduced-motion: reduce)')
  const plane=new T.Plane(vec(0,1,0),0),ray=new T.Raycaster()
  const leader=host.querySelector('.pin-line')
  const obstacles=[...host.parentElement.querySelectorAll('[data-obstacle]')]
  const highlight=new T.Group()
  const edge=new T.MeshBasicMaterial({color:0x0088ba,transparent:true,depthWrite:false})
  const tint=new T.MeshBasicMaterial({color:0x17c4ff,transparent:true,opacity:.14,depthWrite:false})
  highlight.add(new T.Mesh(new T.BoxGeometry(1,.003,1),tint))
  for(const i of [-1,1])for(const horizontal of [true,false]){
    const line=new T.Mesh(new T.BoxGeometry(horizontal?1:.012,.006,horizontal?.018:1),edge)
    line.position.set(horizontal?0:i/2,.004,horizontal?i/2:0)
    line.renderOrder=12
    highlight.add(line)
  }
  scene.add(highlight)

  // Keep a single instance of each machine, reusing it across rooms.
  function load(room,id){
    if(!rooms[room]){
      const {w,d}=plans[room]
      const shell=architecture(room,request),ground=softShadow(w*1.65,d*1.65,.3)
      ground.position.set(.05,-.23,-.07)
      const interior=furnish(room)
      shell.add(interior,ground)
      shell.userData.reveal=interior.userData.reveal
      scene.add(shell)
      rooms[room]=shell
    }
    if(!models[id]){
      const equipment=id==='T12'?createT12():createEquipment(id)
      const [w,d]=widths[id],shadow=softShadow(w*1.48,d*1.75,.47)
      scene.add(equipment.group,shadow)
      models[id]={...equipment,shadow}
    }
    for(const [key,g] of Object.entries(rooms))g.visible=key===room
    for(const [key,m] of Object.entries(models))m.group.visible=m.shadow.visible=key===id
    model=models[id]
    renderer.shadowMap.needsUpdate=true
  }

  function target(){
    const {view,room,product,stored,pose}=settings
    const top=view==='top',close=view==='storage'
    const {w,d}=plans[room]
    const base=eye[room]+({W50:0,T12:.14,P14:-.1,R28:.09})[product]
    const yaw=top?0:base+spin
    const pitch=top?Math.PI/2-.00001:clamp((close?.42:.61)+tilt,.28,1.26)
    const sy=Math.abs(Math.sin(yaw)),cy=Math.abs(Math.cos(yaw))
    const aspect=width/height
    if(close){
      const pos=stored?folded[room][product]:pose
      const size=Math.max(product==='T12'?2.75:2.35,3.24/aspect)/zoom
      return {x:pos[0],y:focusHeight[product]*.52,z:pos[1],yaw,pitch,size}
    }
    const h=top?0:room==='corner'?1.28:2.4
    const horizontal=(w*cy+d*sy)/aspect
    const vertical=(d*cy+w*sy)*Math.sin(pitch)+h*Math.cos(pitch)
    // Leave clear space for the view dock. The room stays close to edge-to-edge
    // on a phone, where the other controls live in their own rows.
    const compact=width<900
    const size=Math.max(horizontal/(compact?.956:.83),vertical/(compact?.94:.88))/zoom
    return {x:0,y:top?0:room==='corner'?.49:1,z:room==='living'&&!top?-.28:0,yaw,pitch,size}
  }
  function fly(snap=false){
    const to=target()
    if(snap||!view||low.matches){transition=null;view=to}
    else transition={from:view,to,t0:performance.now(),duration:540}
    request()
  }
  function request(){if(!frame&&!disposed)frame=requestAnimationFrame(render)}

  function position(){
    const {room,product:id,pose:start}=settings
    const end=folded[room][id],{group,shadow,setStored}=model
    const p=group.position
    const u=id==='W50'?mode:smooth(clamp((mode-.36)/.64,0,1))
    // Align a moved pad with the opening before sliding between furniture legs.
    const align=id==='W50'&&room!=='corner'
    const ux=align&&room==='living'?Math.min(1,3*u):u
    const uz=align&&room==='bedroom'?Math.min(1,3*u):u
    p.set(lerp(start[0],end[0],ux),room==='living'?.013:room==='bedroom'?.005:.017,lerp(start[1],end[1],uz))
    group.rotation.y=lerp(start[2],end[2],u)
    setStored(id==='P14'?Math.min(mode*1.58,1):mode)
    shadow.position.set(p.x,p.y+.001,p.z)
    shadow.rotation.order='YXZ'
    shadow.rotation.y=group.rotation.y
    const scale=id==='R28'?1-.71*mode:id==='T12'?lerp(1,.65024/widths.T12[0],mode):1
    shadow.scale.x=scale
    const hidden=id==='W50'&&room!=='corner'&&mode>.45
    highlight.position.set(p.x,p.y+.009,p.z)
    highlight.rotation.y=group.rotation.y
    highlight.scale.set(widths[id][0]*scale+.075,1,widths[id][1]+.075)
    rooms[room].userData.reveal(id==='W50'?smooth(clamp((mode-.37)/.55,0,1)):0)
    tint.opacity=drag?.edit?.25:.10
    edge.opacity=hidden||drag?.edit?1:.76
    highlight.children[0].renderOrder=11
    canvas.dataset.pose=p.toArray().map(n=>n.toFixed(3)).join(',')
    canvas.dataset.stored=String(mode)
  }

  function movePins(){
    const bounds=host.getBoundingClientRect()
    const occupied=obstacles.map(node=>{
      const b=node.getBoundingClientRect()
      return {x:b.x-bounds.x,y:b.y-bounds.y,w:b.width,h:b.height}
    })
    for(const el of host.querySelectorAll('[data-pin]')){
      const id=el.dataset.pin,point=model.group.position.clone()
      point.y+=lerp(focusHeight[id],id==='T12'?1.12:id==='R28'?.91:.2,mode)
      point.project(cam)
      const x=clamp((point.x+1)*width/2,4,width-4),y=clamp((1-point.y)*height/2,4,height-4)
      // Project the equipment as well as its anchor. Avoid hiding a tall
      // folded rail or a bench viewed from above, even near the top edge.
      const box=new T.Box3().setFromObject(model.group)
      const screen=new T.Box2()
      for(const a of [box.min.x,box.max.x])for(const b of [box.min.y,box.max.y])for(const c of [box.min.z,box.max.z]){
        const q=vec(a,b,c).project(cam)
        screen.expandByPoint(new T.Vector2((q.x+1)*width/2,(1-q.y)*height/2))
      }
      const machine={x:screen.min.x,y:screen.min.y,w:screen.max.x-screen.min.x,h:screen.max.y-screen.min.y}
      const fit=zones=>fitPin({x,y},el.offsetWidth,el.offsetHeight,width,height,zones)
      const slot=fit([...occupied,machine])||fit(occupied)
      if(!slot){el.style.visibility=leader.style.visibility='hidden';continue}
      // Snap projected controls to CSS pixels. Sub-pixel transforms can round
      // a 44px DOMRect down on one edge and blur text during orbiting.
      slot.x=Math.round(slot.x)
      slot.y=Math.round(slot.y)
      occupied.push(slot)
      el.style.transform='translate3d('+slot.x+'px,'+slot.y+'px,0)'
      const dx=slot.x+slot.w/2-x,dy=slot.y+slot.h/2-y
      leader.style.width=Math.hypot(dx,dy)+'px'
      leader.style.transform='translate3d('+x+'px,'+y+'px,0) rotate('+Math.atan2(dy,dx)+'rad)'
      el.style.visibility=leader.style.visibility='visible'
    }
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
      const v=clamp((now-modeTween.t0)/840,0,1)
      mode=lerp(modeTween.from,modeTween.to,smooth(v))
      if(v>=1)modeTween=null
    }
    position()
    const {x,y,z,pitch,yaw,size}=view
    const radius=22*Math.cos(pitch)
    cam.position.set(x+radius*Math.sin(yaw),y+22*Math.sin(pitch),z+radius*Math.cos(yaw))
    cam.lookAt(x,y,z)
    cam.top=size/2
    cam.bottom=-size/2
    cam.right=size*width/height/2
    cam.left=-cam.right
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    if(!modeTween&&!drag)renderer.shadowMap.needsUpdate=true
    renderer.render(scene,cam)
    movePins()
    canvas.dataset.ready='true'
    canvas.dataset.visible=settings.room+'-'+settings.product
    canvas.dataset.motion=transition||modeTween?'running':'idle'
    if(transition||modeTween)request()
  }
  function resize(){
    const rect=host.getBoundingClientRect()
    if(rect.width<5||rect.height<5)return
    width=rect.width;height=rect.height
    renderer.setSize(width,height,false)
    if(settings)fly(true)
  }
  function cast(ev){
    const r=host.getBoundingClientRect()
    ray.setFromCamera({x:2*(ev.clientX-r.left)/width-1,y:1-2*(ev.clientY-r.top)/height},cam)
    return ray.ray.intersectPlane(plane,vec())
  }
  function down(e){
    if(e.button!==0||drag||!settings||!view)return
    const p=cast(e),pin=e.target.closest('[data-pin]')
    const edit=!settings.stored&&(pin||ray.intersectObject(model.group,true).length>0)
    suppressClick=false
    drag={pointer:e.pointerId,edit,x:e.clientX,y:e.clientY,spin,tilt,p,pose:settings.pose}
    ;(pin||canvas).setPointerCapture(e.pointerId)
  }
  function move(e){
    if(!drag||e.pointerId!==drag.pointer)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!drag.moved&&Math.hypot(dx,dy)<4)return
    if(e.pointerType==='touch'&&!drag.edit&&Math.abs(dy)>Math.abs(dx))return
    drag.moved=true
    if(drag.edit){
      const p=cast(e)
      const [x,z,a]=drag.pose
      const dest=[x+p.x-drag.p.x,z+p.z-drag.p.z,a]
      // Slide along a blocked axis rather than dropping the entire drag.
      const [ox,oz]=settings.pose
      const valid=[dest,[dest[0],oz,a],[ox,dest[1],a]].find(v=>canPlace(settings.room,settings.product,v))
      if(valid)handlers.move(valid)
      request()
    }else if(settings.view!=='top'){
      spin=clamp(drag.spin+dx*.007,-1.17-eye[settings.room],1.17-eye[settings.room])
      tilt=clamp(drag.tilt+dy*.004,-.28,.67)
      fly(true)
    }
  }
  function up(e){
    if(!drag||e.pointerId!==drag.pointer)return
    suppressClick=drag.moved
    const refocus=drag.edit&&settings.view==='storage'
    drag=null
    if(refocus)fly()
    else request()
  }
  function click(e){
    if(e.detail&&suppressClick){e.stopPropagation();suppressClick=false}
  }
  const events={pointerdown:down,pointermove:move,pointerup:up,pointercancel:up,lostpointercapture:up,click}
  const lost=e=>{e.preventDefault();handlers.failed()}
  canvas.addEventListener('webglcontextlost',lost)
  Object.entries(events).forEach(([name,fn])=>host.addEventListener(name,fn))
  const observer=new ResizeObserver(resize)
  observer.observe(host)
  resize()
  document.fonts.ready.then(request)
  return {
    update(next){
      const prev=settings
      settings=next
      const changed=!prev||prev.room!==next.room||prev.product!==next.product||prev.previewKey!==next.previewKey
      if(changed){
        drag=null
        load(next.room,next.product)
        mode=Number(next.stored)
        modeTween=null
      }else if(prev.stored!==next.stored){
        if(low.matches){mode=Number(next.stored);modeTween=null}
        else modeTween={from:mode,to:Number(next.stored),t0:performance.now()}
      }
      if(changed||prev.view!==next.view){
        spin=tilt=0;zoom=1
        if(prev&&prev.room!==next.room){
          const dst=target()
          view={...dst,size:dst.size*1.12,yaw:dst.yaw-.18}
        }
        fly(!prev)
      }else if(next.view==='storage'&&prev.stored!==next.stored)fly()
      request()
    },
    reset(){spin=tilt=0;zoom=1;fly()},
    zoom(by){zoom=clamp(zoom*by,.78,1.68);fly()},
    dispose(){
      disposed=true
      observer.disconnect()
      cancelAnimationFrame(frame)
      canvas.removeEventListener('webglcontextlost',lost)
      Object.entries(events).forEach(([name,fn])=>host.removeEventListener(name,fn))
      scene.traverse(obj=>{obj.geometry?.dispose();obj.material?.map?.dispose();obj.material?.dispose()})
      sun.shadow.dispose()
      renderer.dispose()
    }
  }
}
