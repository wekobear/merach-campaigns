// Work in CSS pixels after projection. For each free rectangle the closest
// position is either the anchor itself or flush with one of its blockers.
const gap=6
const clamp=(x,min,max)=>Math.min(max,Math.max(min,x))

function arrange(labels,bounds,occupied,index=0){
 if(index===labels.length)return true
 const label=labels[index],{x,y,w,h}=label
 const xs=[clamp(x,gap,bounds.width-w-gap),gap,bounds.width-w-gap]
 const ys=[clamp(y,gap,bounds.height-h-gap),gap,bounds.height-h-gap]
 for(const b of occupied){
  xs.push(b.left-w-gap,b.right+gap)
  ys.push(b.top-h-gap,b.bottom+gap)
 }
 const options=[]
 const rows=new Set(ys)
 for(const left of new Set(xs))for(const top of rows){
  const right=left+w,bottom=top+h
  if(left<gap||top<gap||right>bounds.width-gap||bottom>bounds.height-gap)continue
  if(occupied.some(b=>left<b.right+gap&&right>b.left-gap&&top<b.bottom+gap&&bottom>b.top-gap))continue
  options.push({left,right,top,bottom,distance:(left-x)**2+(top-y)**2})
 }
 // At most three tour pins. Retry the next position if an earlier pin
 // boxed in a wider label, e.g. a room name near the edge of the canvas.
 for(const box of options.sort((a,b)=>a.distance-b.distance)){
  occupied.push(box)
  if(arrange(labels,bounds,occupied,index+1)){label.box=box;return true}
  occupied.pop()
 }
 return false
}

export function placeLabels(canvas,projected,controls){
 if(!projected.length)return
 const bounds=canvas.getBoundingClientRect()
 const occupied=Array.from(controls,el=>el.getBoundingClientRect()).filter(r=>r.width&&r.height).map(r=>({
  left:Math.floor(r.left-bounds.left),right:Math.ceil(r.right-bounds.left),
  top:Math.floor(r.top-bounds.top),bottom:Math.ceil(r.bottom-bounds.top)
 }))
 const labels=projected.map(({el,x,y})=>{
  const rect=el.getBoundingClientRect(),w=Math.ceil(rect.width),h=Math.ceil(rect.height)
  const dot=el.querySelector('i')
  return {el,w,h,dot,anchor:x,x:Math.round(x-w/2),y:Math.round(y-(dot?h-dot.offsetHeight/2:h/2))}
 })
 // Split a close pair sideways so both dots can still point at the equipment.
 if(labels.length===2){
  const [a,b]=[...labels].sort((a,b)=>a.anchor-b.anchor)
  const dx=a.x+a.w+gap-b.x,dy=Math.min(a.y+a.h,b.y+b.h)+gap-Math.max(a.y,b.y)
  if(dx>0&&dx<2*dy){a.x-=Math.floor(dx/2);b.x+=Math.ceil(dx/2)}
 }
 // Custom plans can contain many beds. Keep search bounded and keep
 // existing handles usable if there is no space for an additional pad.
 if(labels.length>3||!arrange(labels,bounds,occupied)){
  for(const label of labels)arrange([label],bounds,occupied)
 }
 for(const {el,w,dot,anchor,box} of labels){
  el.style.visibility=box?'visible':'hidden'
  if(!box)continue
  el.style.transform='translate3d('+box.left+'px,'+box.top+'px,0)'
  if(dot)el.style.setProperty('--dot-x',clamp(anchor-box.left-w/2,12-w/2,w/2-12)+'px')
 }
}
