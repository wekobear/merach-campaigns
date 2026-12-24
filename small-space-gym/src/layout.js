// Object-space coordinates are in metres. Limits describe the open floor of
// this illustrative apartment, never the clearance required for exercise.
export const home={living:{P14:[.38,1.21,-.16],W50:[0,-.64,0]},bedroom:{W50:[-1.29,-.37,Math.PI/2]},corner:{R28:[-.39,.11,0]}}
// The living room has one running station. Keep alternate layouts separate
// so switching machines never produces an invisible collision obstacle.
export const available={living:['W50','T12','P14'],bedroom:['W50'],corner:['R28']}
const treadmillHome={...home,living:{P14:home.living.P14,T12:[0,-.64,0]}}
export const homeFor=runner=>runner==='T12'?treadmillHome:home
export const folded={living:{P14:[-1.12,1.45,Math.PI/2],W50:[0,-2,0],T12:[-1.32,-.64,0]},bedroom:{W50:[.24,-.37,Math.PI/2]},corner:{R28:[-1.62,-.41,0]}}
export const widths={W50:[1.275,.564],T12:[1.39954,.70104],R28:[1.845,.44],P14:[1.25,.51]}
const bounds={bedroom:[-2.11,-.706,-1.3,1.33],living:[-1.75,1.78,-1.27,2.43],corner:[-2.1,2.04,-.98,1.04]}
const furniture={living:[[-1.96,-1.35,.78,2.6]],corner:[[1.04,2.2,-1.12,-.45]],bedroom:[]}
export function footprint(id,[x,z,a]){
 const [w,d]=widths[id],c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a)),dx=(w*c+d*s)/2,dz=(w*s+d*c)/2
 return [x-dx,x+dx,z-dz,z+dz]
}
export function canPlace(room,id,pose,all){
 const [x1,x2,z1,z2]=footprint(id,pose)
 const [l,r,b,f]=bounds[room]
 if(x1<l||x2>r||z1<b||z2>f)return false
 const blockers=[...furniture[room],...Object.entries(all).filter(([k])=>k!==id).map(([k,v])=>footprint(k,v))]
 return !blockers.some(([l,r,b,f])=>x2>l-.03&&x1<r+.03&&z2>b-.03&&z1<f+.03)
}
// A quarter-turn near an edge may need a small correction. Avoid teleporting
// the item to the other side of the room.
export function turn(room,id,all) {
 const [x,z,angle]=all[id],nextAngle=angle+Math.PI/2
 let best=null,bestDist=Infinity
 for(let i=-9;i<=9;i++) for(let j=-9;j<=9;j++){
   const dist=i*i+j*j
   if(dist>=bestDist||dist>81)continue
   const pose=[x+i*.05,z+j*.05,nextAngle%(Math.PI*2)]
   if(canPlace(room,id,pose,all)){best=pose;bestDist=dist}
 }
 return best
}
