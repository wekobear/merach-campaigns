import {canFit} from './geometry.js'

// Templates are design examples. All coordinates are in metres from the back-left corner.
export const GEAR=['W50','T12','R28','P14']
export const LABELS={
 W50:['NovaWalk 走步机','NovaWalk TrekPad'],T12:['折叠跑步机','Folding treadmill'],R28:['水阻划船机','CoreRow rower'],P14:['折叠训练凳','Adjustable bench'],
 sofa:['三人沙发','Sofa'],bed:['双人床','Queen bed'],desk:['书桌','Desk'],chair:['单椅','Chair'],table:['茶几','Coffee table'],tree:['绿植','Plant'],console:['电视柜','TV console'],lamp:['落地灯','Floor lamp']
}
export const FURN=Object.keys(LABELS).filter(x=>!GEAR.includes(x))
export const sizes={W50:[1.275,.564],T12:[1.4,.701],R28:[1.845,.44],P14:[1.25,.51],
 sofa:[2.16,.92],bed:[1.65,2.10],desk:[1.32,.66],chair:[.61,.61],table:[1.1,.57],tree:[.56,.56],console:[1.7,.42],lamp:[.43,.43]}
export const stowed={R28:[.531,.44],T12:[.651,.701],P14:[1.25,.51]}
export function obj(type,x,z,quarter=0,id=type){
 const [w,d]=sizes[type]
 return {type,id,x,z,angle:quarter*Math.PI/2,w,d}
}
const specs=[
 {id:'studio',name:['开间公寓','Studio'],size:[20,18],start:[3.48,3.98],bath:[0,0,1.88,2.05],kitchen:[2.13,.02,1.78],
 walls:[[1.88,0,1.88,2.05],[0,2.05,.84,2.05],[1.69,2.05,1.88,2.05]],
 windows:[[0,4.30,1.38],[1,.62,1.95],[2,3.08,1.6]],entry:1.1,
 furniture:[['bed',5.04,1.16],['sofa',.62,3.61,1],['table',1.88,3.62,1],['console',5.8,3.75,-1],['tree',.47,5.05],['lamp',3.9,1.32]]},
 {id:'one',name:['一室一厅','1 bedroom'],size:[26,21],start:[5.22,5.38],bath:[.01,4.28,2.14,2.11],kitchen:[3.67,.02,2.68],
 walls:[[3.36,0,3.36,2.89],[3.36,3.79,3.36,4.21],[0,4.21,3.36,4.21],[2.19,4.21,2.19,4.58],[2.19,5.5,2.19,6.4]],
 windows:[[0,.55,2.1],[1,1.1,3.45],[2,4.22,2.85],[3,.68,2.28]],entry:2.32,
 furniture:[['bed',1.59,1.2],['lamp',.35,.41],['desk',.92,3.75,2],['chair',.92,3.03],['sofa',7.31,3.2,-1],['table',6.02,3.2,1],['console',3.66,1.82,1],['tree',7.4,.55],['lamp',7.45,4.9]]},
 {id:'two',name:['两室一厅','2 bedrooms'],size:[34,24],start:[5.42,3.08],bath:[0,4.86,2.54,2.44],kitchen:[3.57,.02,2.6],
 walls:[[3.22,0,3.22,3.44],[3.22,4.36,3.22,4.78],[0,4.78,3.22,4.78],[2.6,4.78,2.6,5.14],[2.6,6.09,2.6,7.3],[6.84,0,6.84,2.58],[6.84,3.5,6.84,3.81],[6.84,3.81,10.36,3.81]],
 windows:[[0,.4,2.12],[0,7.47,2.02],[1,4.25,2.35],[2,4.5,2.55],[3,1.42,2.3]],entry:3.14,
 furniture:[['bed',1.6,1.21],['tree',.45,3.6],['lamp',2.78,.45],['bed',8.62,1.16],['desk',9.91,2.83,-1],['chair',9.12,2.83],['sofa',8.14,6.69,2],['table',8.15,5.55],['console',8.13,4.16],['tree',9.9,4.38],['desk',3.7,1.65,1],['chair',4.48,1.65]]},
 {id:'garage',name:['双车位车库','2-car garage'],size:[20,20],start:[2.36,3.66],walls:[],windows:[[0,1.98,2.13],[3,1.3,1.95]],entry:.65,
 furniture:[['desk',4.36,.44],['chair',4.36,1.13,2],['console',5.78,3.68,-1]]}
]
export const PLANS=specs.map(p=>{
 const [w,d]=p.size.map(n=>n*.3048)
 const blocks=[]
 function fixed(x,z,w,d){blocks.push({x:x+w/2,z:z+d/2,w,d,angle:0,id:'wall'+blocks.length})}
 for(const [x,z,a,b] of p.walls)fixed(x-.06,z-.06,a-x+.12,b-z+.12)
 if(p.bath)fixed(...p.bath)
 if(p.kitchen)fixed(...p.kitchen,.65)
 return {...p,w,d,polygon:[[0,0],[w,0],[w,d],[0,d]],blocks}
})
// The bed in interiors.js has 20 cm below the frame. Its legs leave a
// central 1.333 × 1.675 m opening. The W50 is 15.5 cm high.
function bedSpace(b,it){
 const c=Math.cos(b.angle),s=Math.sin(b.angle),dx=it.x-b.x,dz=it.z-b.z
 const a=Math.abs(Math.cos(it.angle-b.angle)),k=Math.abs(Math.sin(it.angle-b.angle))
 return {c,s,u:c*dx-s*dz,v:s*dx+c*dz,
   mx:Math.min(.66,b.w/2)-(it.w*a+it.d*k)/2,
   mz:Math.min(.83,b.d/2)-(it.d*a+it.w*k)/2}
}
function fitsBelow(b,it){
 if(it?.type!=='W50'||b.type!=='bed')return false
 const {u,v,mx,mz}=bedSpace(b,it)
 return Math.abs(u)<=mx+1e-7&&Math.abs(v)<=mz+1e-7
}
export function underBed(items,it){
 if(it?.type==='W50')return items.find(b=>fitsBelow(b,it))
}
export function snapUnderBed(items,it){
 if(it.type!=='W50')return it
 for(const b of items){
  if(b.type!=='bed')continue
  const {u,v,c,s,mx,mz}=bedSpace(b,it)
  if(Math.abs(u)>b.w/2||Math.abs(v)>b.d/2||mx<0||mz<0)continue
  const x=Math.max(-mx,Math.min(mx,u)),z=Math.max(-mz,Math.min(mz,v))
  return {...it,x:b.x+c*x+s*z,z:b.z-s*x+c*z}
 }
 return it
}
export function valid(p,items,it){
 const blockers=items.filter(o=>!fitsBelow(o,it)&&!fitsBelow(it,o))
 return canFit(p.polygon,[...p.blocks,...blockers],it)
}
export function findSpot(p,items,it,limit=Infinity){
 const free=v=>!underBed(items,v)&&valid(p,items,v)
 if(free(it))return it
 const radius=Math.min(Math.hypot(p.w,p.d),limit)
 for(let r=.1;r<radius+.001;r+=.1){
  const steps=Math.ceil(Math.PI*2*r/.135)
  for(let i=0;i<steps;i++){
   const theta=i*2*Math.PI/steps
   const v={...it,x:+(it.x+r*Math.cos(theta)).toFixed(2),z:+(it.z+r*Math.sin(theta)).toFixed(2)}
   if(free(v))return v
  }
 }
}
export function initialItems(p,gear,empty=false){
 const items=empty?[]:p.furniture.map(([type,x,z,a],i)=>obj(type,x,z,a,'f'+i))
 if(gear){const selected=findSpot(p,items,obj(gear,...p.start,0,'primary'));if(selected)items.push(selected)}
 return items
}
