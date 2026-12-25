// Poses are in metres in an illustrative room, never exercise clearances.
const alongBed = Math.PI/2
export const stations = {
  living:{P14:[.38,1.21,-.16], W50:[0,-.64,0], T12:[0,-.64,0], R28:[0,-.52,0]},
  bedroom:{W50:[-1.29,-.37,alongBed], P14:[-1.32,-.06,alongBed], T12:[-1.34,-.08,alongBed], R28:[-1.32,0,alongBed]},
  corner:{R28:[-.39,.11,0], P14:[-.39,.11,0], W50:[-.39,.11,0], T12:[-.39,.11,0]}
}
export const folded = {
  living:{P14:[-1.12,1.45,alongBed],W50:[0,-2,0],T12:[-1.32,-.64,0],R28:[-1.36,-.61,0]},
  bedroom:{W50:[.24,-.37,alongBed],P14:[-1.75,-.42,alongBed],T12:[-1.58,-.85,alongBed],R28:[-1.78,-.92,alongBed]},
  corner:{R28:[-1.62,-.41,0],P14:[-1.12,-.58,0],W50:[-1.08,-.55,0],T12:[-1.56,-.52,0]}
}
export const defaultRoom = {P14:'living',T12:'living',W50:'bedroom',R28:'corner'}
export const home = {living:{P14:stations.living.P14,W50:stations.living.W50},bedroom:{W50:stations.bedroom.W50},corner:{R28:stations.corner.R28}}
// The focused room swaps equipment on a shared station. Keep editable poses
// separate per model and room so an alternative never blocks the active item.
export function roomLayout(room,model) {
  const poses=stations[room]
  if(room!=='living')return {[model]:poses[model]}
  const machine=model==='P14'?'W50':model
  return {P14:poses.P14,[machine]:poses[machine]}
}
// Keep the selected product in its room when zooming out. Swap the two
// stations if necessary so the same product never appears twice.
export function overview(focus,product){
  const anchors={living:'P14',bedroom:'W50',corner:'R28'}
  const previous=Object.keys(anchors).find(key=>anchors[key]===product)
  if(previous)anchors[previous]=anchors[focus]
  anchors[focus]=product
  const layout=Object.fromEntries(Object.entries(anchors).map(([room,id])=>[room,{[id]:stations[room][id]}]))
  return {anchors,layout}
}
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
   // A T12 fits nearly wall-to-wall here. The 5 cm grid can miss the slot.
   if(room==='bedroom' && id==='T12' && Math.abs(Math.sin(nextAngle))<.01)
     pose[0]=(bounds.bedroom[0]+bounds.bedroom[1])/2
   if(canPlace(room,id,pose,all)){best=pose;bestDist=dist}
 }
 return best
}
