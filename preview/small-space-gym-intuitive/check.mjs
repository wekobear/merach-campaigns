import assert from 'node:assert/strict'
import {Box3, Vector3} from 'three'
import {createEquipment} from './src/equipment.js'
import {canPlace,stations,folded} from './src/layout.js'
import {createT12} from './src/treadmill.js'
import {fitPin} from './src/pins.js'
import {toggleComparison,area,dimension,filterProducts,all,recommend} from './src/guidance.js'
import {GEAR,PLANS,initialItems,valid,obj,snapUnderBed,underBed} from './src/plans.js'
import {canFit,corners} from './src/geometry.js'
import {readFileSync} from 'node:fs'
const dims={W50:[[1.275,.564,.155],[1.275,.564,.155]],R28:[[1.844,.44,.711],[.531,.44,.955]]}
dims.T12=[[1.39954,.70104,1.16078],[.65024,.70104,1.24968]]
for(const id of GEAR){
 const {group,setStored}=id==='T12'?createT12():createEquipment(id)
 const size=new Vector3()
 const measure=t=>{setStored(t);const box=new Box3().setFromObject(group,true);assert(box.min.y>=-.005);box.getSize(size);return [size.x,size.z,size.y]}
 const start=measure(0)
 for(let t=0;t<=1;t+=.05)assert(measure(t).every(Number.isFinite))
 if(dims[id])for(let i=0;i<2;i++)measure(i).forEach((d,k)=>assert(Math.abs(d-dims[id][i][k])<.006,id+' size '+d))
 assert.deepEqual(start,measure(0))
 console.log(id,'geometry ok')
}
for(const [room,poses] of Object.entries(stations))for(const id of GEAR){
 assert(canPlace(room,id,poses[id]),room+' '+id+' starting pose')
 assert(!canPlace(room,id,[9,9,0]),room+' '+id+' outside room')
 assert(folded[room][id].every(Number.isFinite))
}
assert(!canPlace('living','W50',[-1.1,1.2,0]))
assert.deepEqual(folded.bedroom.W50,[.24,-.37,Math.PI/2])
assert.deepEqual(folded.living.W50,[0,-2,0])
// Independent collision stress test. Force three labels to project to the
// same point, including the edges, with a zoom dock already in the way.
for(const width of [359,374,1344,1488])for(const x of [0,width/2,width])for(const y of [0,120,232]){
 const occupied=[{x:width-52,y:50,w:48,h:132}]
 for(const w of [140,80,80]){
   const box=fitPin({x,y},w,44,width,232,occupied)
   assert(box&&box.w>=44&&box.h>=44&&box.x>=0&&box.y>=0&&box.x+w<=width&&box.y+44<=232)
   assert(occupied.every(r=>box.x+w<=r.x||box.y+44<=r.y||box.x>=r.x+r.w||box.y>=r.y+r.h))
   occupied.push(box)
 }
}
assert.equal(area([50.2,22.2,6.1],false),'7.7 ft²')
assert.equal(dimension([50.2,22.2,6.1],true),'127.5 × 56.4 × 15.5 cm')
assert.deepEqual(GEAR.reduce(toggleComparison,[]),GEAR.slice(0,3))
assert.deepEqual(toggleComparison(['W50','T12'],'W50'),['T12'])
const sample=[{id:'W50',type:'Walking',method:'Under bed'},{id:'S15',type:'Cycling',method:'Fold upright'},{id:'P14',type:'Strength',method:'Fold compact'}]
assert.deepEqual(recommend(filterProducts(sample,{...all,room:'apartment'}),'apartment','W50'),{pick:'S15',pair:'P14'})
assert.deepEqual(recommend(filterProducts(sample,{...all,type:'Strength'}),'bedroom','W50'),{pick:'P14',pair:'STEP'})
assert.deepEqual(recommend([],'bedroom','W50'),{})
console.log('12 room / model stations, pin collisions, units, matching and comparison passed.')
assert.deepEqual(new Set(GEAR),new Set(['W50','T12','R28','P14']))
assert.deepEqual(PLANS.map(p=>p.id).sort(),['garage','one','studio','two'])
for(const p of PLANS)for(const gear of GEAR)for(const empty of [false,true]){
 const label=[p.id,gear,empty?'empty':'furnished'].join('/')
 const items=initialItems(p,gear,empty)
 assert.equal(items.length,1+(empty?0:p.furniture.length),label)
 assert.equal(new Set(items.map(it=>it.id)).size,items.length,label+' unique IDs')
 const primary=items.find(it=>it.id==='primary')
 assert.equal(primary?.type,gear,label)
 for(const it of items)assert(valid(p,items,it),label+' invalid '+it.id)
 assert(!valid(p,items,{...primary,id:'duplicate'}),label+' overlapping copy')
 assert(!valid(p,items,{...primary,x:.01,angle:Math.PI/4}),label+' outer wall')
 for(const block of p.blocks){
  assert(!valid(p,[],{...primary,x:block.x,z:block.z}),label+' crossing '+block.id)
 }
}
// The corners and centre lie inside the room, but the notch cuts into a long edge.
const room=[[0,0],[6,0],[6,6],[2,6],[2,3],[1,3],[1,6],[0,6]]
const bench={id:'bench',x:3,z:4,w:5,d:1,angle:0}
assert(!canFit(room,[],bench))
assert(canFit(room,[],{...bench,z:2.5}),'allow contact with wall')
assert(canFit(room,[{...bench,id:'other',z:1}],{...bench,z:2}),'allow shared edge')
console.log('All 32 template, equipment and furnishing combinations passed.')

// Option 2. Check the actual bed footprint and leg geometry independently
// of the planner's own storage detection (see interiors.js, bed()).
function checkStorage(plan,items,bed){
 const label=plan.id+'/'+bed.id
 const c=Math.cos(bed.angle),s=Math.sin(bed.angle)
 const at=(x,z)=>({x:bed.x+x*c+z*s,z:bed.z-x*s+z*c})
 const legs=[-.706,.706].flatMap(x=>[-.876,.897].map(z=>({
   ...at(x,z),angle:bed.angle,w:.079,d:.077
 })))
 const pad=items.find(it=>it.id==='primary')
 for(const [x,z] of [[0,0],[.79,.98],[-.79,-.98]]){
  const drop={...pad,...at(x,z)}
  const stored=snapUnderBed(items,drop)
  assert.equal(underBed(items,stored)?.id,bed.id,label+' detected bed')
  assert(canFit(corners(bed),legs,stored),label+' fully inside, clear of legs')
  assert(valid(plan,items,stored),label+' storage allowed')
  const placed=items.map(it=>it.id===pad.id?stored:it)
  assert(!valid(plan,placed,{...stored,id:'second-pad'}),label+' stacked pads')
  const outside=snapUnderBed(placed,pad)
  assert.deepEqual(outside,pad,label+' no snap outside bed')
  assert.equal(underBed(placed,outside),undefined,label+' released from storage')
  assert(valid(plan,placed,outside),label+' can return to open floor')
 }
 for(const type of ['T12','P14','R28','chair']){
  const other=obj(type,bed.x,bed.z)
  assert.deepEqual(snapUnderBed(items,other),other,label+' no snap for '+type)
  assert.equal(underBed(items,other),undefined)
  assert(!valid(plan,items,other),label+' bed still blocks '+type)
 }
}
for(const id of ['studio','one','two']){
 const plan=PLANS.find(p=>p.id===id)
 const items=initialItems(plan,'W50')
 const beds=items.filter(it=>it.type==='bed')
 assert.equal(beds.length,id==='two'?2:1)
 for(const bed of beds)checkStorage(plan,items,bed)
 const sofa=items.find(it=>it.type==='sofa')
 const overSofa=obj('W50',sofa.x,sofa.z,0,'primary')
 assert.equal(underBed(items,overSofa),undefined)
 assert(!valid(plan,items,overSofa),id+' sofa still blocks W50')
}
const garage=PLANS.find(p=>p.id==='garage')
const rotatedBed=obj('bed',3,1.5,1)
checkStorage(garage,[...initialItems(garage,'W50',true),rotatedBed],rotatedBed)
console.log('W50 storage, leg clearance, collision and release passed in all bed layouts.')

const body=readFileSync(new URL('./MERACH-Small-Space-3D.html',import.meta.url),'utf8')
assert(body.includes('id="root"'))
const js=body.split('<script type="module">')[1].split('</script>')[0]
new Function(js)
const source=readFileSync(new URL('./_source/MERACH-Small-Space.html',import.meta.url),'utf8')
for(const [start,end] of [['Jn=[{id:','],Yn='],['Cr=[{id:','],wr=']]){
 const i=source.indexOf(start),j=source.indexOf(end,i)
 assert(i>0 && j>i && js.includes(source.slice(i,j+1)),'Original product catalog must be preserved: '+start)
}
assert(js.includes('MerachStudio.makeApp(l,{Button:P,Collapse:Sn},offlineAsset'))
assert(js.includes('(StudioApp,{})'))
const studioStart=js.indexOf('var MerachStudio=')
assert(studioStart>0,'missing bundled studio')
for(const str of ['Preview in 3D','Quick match','Pair With','Top Pick','Apartment & Space FAQ','Back to 3D Studio','Browse All Equipment','Verify P14 dimensions'])assert(js.includes(str),str)
for(const str of ['Shop This Room','Explore by Room','Try in my space','Find your fit in three steps','Build your workout set','Start the finder','comparison-table','room-tiles'])assert(!js.slice(studioStart).includes(str),'retired module '+str)
assert(body.includes('--font-sans:"Merach Inter", "Inter", sans-serif'))
assert(body.includes('@font-face{font-family:Merach Inter;'))
assert(!/<script\b[^>]*\bsrc\s*=|<link\b[^>]*\bhref\s*=(?!["']data:image\/)|@import\s*["'(]/i.test(body),'external script or stylesheet')
assert(!/\bimport\s*\(|\bfrom\s*["'](?:three|lucide|\.\/)/.test(js),'unbundled import')
const files=JSON.parse(js.split('const embeddedFiles=')[1].split(';const offlineAsset=')[0])
for(const key of ['logo/logo-en.svg',...GEAR.map(id=>'small-space/'+id.toLowerCase()+'.jpg')]){
 assert(/^data:image\/[^,]+;base64,.+/.test(files['./assets/'+key]),'missing embedded '+key)
}
assert(js.slice(studioStart).includes('data:image/jpeg;base64,'),'floor texture')
assert(body.includes('Copyright (c) 2015 FurnishUp Inc.'))
console.log('Campaign mount, legacy module removal and inline assets verified.')
const {checkBrowser}=await import('./check-browser.mjs')
await checkBrowser(body)
