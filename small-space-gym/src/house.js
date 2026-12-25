import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export const plans={
  living:{x:-2.25,z:0,w:3.9,d:5.2},
  bedroom:{x:1.95,z:-1.12,w:4.5,d:2.96},
  corner:{x:1.95,z:1.48,w:4.5,d:2.24}
}

function texture(w,h,draw){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;
 draw(cv.getContext('2d'),w,h)
 const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
function parquet(w,d,corner){
 const nx=Math.ceil(w*198),rows=Math.round(d/.17)
 return texture(nx,rows*34,(c,width,height)=>{
   let seed=127
   function random(){seed=seed*16807%2147483647;return seed/2147483647}
   c.fillStyle='#bf9876';c.fillRect(0,0,width,height)
   for(let row=0;row<rows;row++){
    const y=row*34
    for(let x=-Math.floor(random()*275);x<width;x+=275){
      c.fillStyle=corner?['#deb184','#e0b58b','#e8bf94','#e5b98d'][Math.floor(random()*4)]:['#e7c298','#ebc9a6','#eac79e','#efcdac','#e5c39d'][Math.floor(random()*5)]
      c.fillRect(x+.5,y+.5,274.45,33.5)
      for(let i=0;i<28;i++){
       c.fillStyle=random()>.5?'rgba(255,249,210,0.17)':'rgba(130,69,29,.065)'
       c.fillRect(x+random()*60,y+random()*34,60+random()*155,.4+random()*1.75)
      }
    }
   }
   for(const side of [0,1]){
    const g=c.createLinearGradient(0,0,side?0:80,side?60:0)
    g.addColorStop(0,'#50342142');g.addColorStop(1,'#55352200');c.fillStyle=g;c.fillRect(0,0,width,height)
   }
 })
}
function art(second){
 return texture(320,410,(c,w,h)=>{
  c.fillStyle='#fff8e9';c.fillRect(0,0,w,h)
  c.fillStyle=second?'#b37648':'#dc7845';c.beginPath();c.arc(second?120:208,116,59,0,Math.PI*2);c.fill()
  const cols=second?['#ded0b8','#939987','#495f5b']:['#eac18a','#8b9975','#36574d']
  for(let i=0;i<3;i++){
   c.fillStyle=cols[i];const y=210+i*57
   c.beginPath();c.moveTo(0,h);c.lineTo(0,y);c.bezierCurveTo(132,y-85+i*82,194,y+38-i*76,w,y-16);c.lineTo(w,h);c.fill()
  }
  c.lineWidth=24;c.strokeStyle='#fffaf1';c.strokeRect(0,0,w,h)
 })
}
export function softShadow(w,d,opacity=.24){
 const g=new T.PlaneGeometry(w,d);
 const map=texture(128,128,(c,w,h)=>{
  const grad=c.createRadialGradient(64,64,4,64,64,64)
  grad.addColorStop(0,'#fff');grad.addColorStop(.54,'#ffffffbf');grad.addColorStop(1,'#ffffff00')
  c.fillStyle=grad;c.fillRect(0,0,w,h)
 })
 const m=new T.Mesh(g,new T.MeshBasicMaterial({map,color:0x56402d,transparent:true,opacity,depthWrite:false}))
 m.rotation.x=-Math.PI/2;return m
}

export function architecture(id){
 const group=new T.Group(), {w,d}=plans[id],half=w/2,back=-d/2
 const batches=new Map()
 function box(x,y,z,sx,sy,sz,color,round=0,casts=true){
  const g=round?new RoundedBoxGeometry(sx,sy,sz,2,round):new T.BoxGeometry(sx,sy,sz)
  g.translate(x,y,z)
  const key=color+':'+casts
  if(!batches.has(key))batches.set(key,{color,casts,gs:[]})
  batches.get(key).gs.push(g.index?g.toNonIndexed():g)
 }
 function panel(x,y,z,w,h,map,horizontal=false){
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,roughness:.88}))
  if(horizontal)m.rotation.x=-Math.PI/2
  m.position.set(x,y,z);m.receiveShadow=true;group.add(m);return m
 }
 box(0,-.112,0,w-.006,.211,d-.006,'#c6a17d',.035)
 box(0,-.035,0,w,.066,d,'#efd3b4',.009)
 panel(0,.0002,0,w-.006,d-.006,parquet(w,d,id==='corner'),true)
 const warm='#faf0e0',trim='#fffbef',wood='#ad754b'
 function backWall(h,col){
  box(0,h/2,back+.005,w,h,.112,col,.012,false)
  box(0,h+.008,back,w+.01,.035,.13,trim,.008,false)
  box(0,.063,back+.071,w,.126,.028,trim,0,false)
 }
 function picture(x,y,s,second=false){
  box(x,y,back+.096,s+.045,s*1.28+.045,.067,wood,.012)
  panel(x,y,back+.134,s,s*1.28,art(second))
 }
 function sideWall(x,z,len,height,col){
  box(x,height/2,z,.11,height,len,col,.008,false)
  box(x,height+.008,z,.13,.03,len,trim,.005,false)
  box(x+.065,.057,z,.025,.115,len,trim,0,false)
 }
 if(id==='living'){
   backWall(2.34,'#c5cfbb')
   picture(-.4,1.56,.63);picture(.39,1.56,.63,true)
   const x=-half+.032
   // A clerestory rail and open glazing keep the daylight and long interior view.
   sideWall(x,-2.14,.92,2.34,warm);sideWall(x,1.56,2.08,1.12,warm)
   sideWall(x,-.58,2.2,.45,warm)
   box(x,2.24,-.58,.11,.22,2.2,warm,0,false)
   for(const z of [-1.68,-.95,-.21,.52])
    box(x,1.31,z,.11,1.73,.052,trim,.005,false)
   box(x,1.56,-.58,.104,.044,2.2,trim,0,false)
   box(x+.035,.47,-.58,.23,.07,2.27,'#e4bd8c',.01)
   box(x,2.29,.515,.11,.1,.12,warm,0,false)
   const pane=new T.Mesh(new T.PlaneGeometry(2.2,1.7),new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,opacity:.42,color:'#cef1ff',depthWrite:false}))
   pane.position.set(x-.05,1.3,-.58);pane.rotation.y=Math.PI/2;group.add(pane)
   for(const offset of [-1.63,.36])for(let i=0;i<5;i++){
     box(x+.085+i%2*.04,1.23,offset+i*.062,.07,2.12,.087,i%2?'#e8dfca':'#fff6e6',.028,false)
   }
   box(x+.095,2.32,-.55,.055,.05,2.61,wood,.02,false)
   // Low returns along the open edges.
   sideWall(half-.045,-1.94,1.28,1.27,warm)
   sideWall(half-.045,1.97,1.25,.46,warm)
 }else if(id==='bedroom'){
   backWall(2.34,'#efdfcf')
   sideWall(-half+.044,-.79,1.37,1.82,warm)
   picture(.14,1.66,.635,true)
   box(1.97,.84,back+.121,.42,1.68,.16,'#ead2b8',.03)
   for(let i=0;i<7;i++)box(1.796+.054*i,.86,back+.216,.029,1.62,.04,'#bd8e68',.006)
   sideWall(half-.055,-1.035,.89,1.69,warm)
   sideWall(half-.055,.015,1.24,.42,warm)
 }else{
   backWall(.45,'#acb9a1')
   sideWall(half-.06,-.29,1.66,.61,'#cbd3c5')
   box(1.48,.462,back+.014,1.43,.042,.166,wood,.008)
   // Mat with fine edge lines under the rail.
   box(-.39,.007,.11,2.38,.012,.91,'#7a8979',.006,false)
   for(const z of [-.305,.525])box(-.39,.014,z,2.32,.003,.01,'#b0b9a8',0,false)
 }
 for(const {color,casts,gs} of batches.values()){
   const obj=new T.Mesh(mergeGeometries(gs),new T.MeshStandardMaterial({color,roughness:.84}))
   obj.castShadow=casts;obj.receiveShadow=true;group.add(obj)
   gs.forEach(g=>g.dispose())
 }
 return group
}
