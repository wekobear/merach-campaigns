// Membership and combinations are the campaign's curated lists, not fit guarantees.
export const rooms = {
  bedroom: {label:['卧室','Bedroom'], ids:['W50','P14'], tip:['保持床边过道畅通。','Keep the path beside your bed clear.']},
  living: {label:['客厅','Living room'], ids:['W50','T12','P14'], tip:['为家人留出通道。','Leave room to walk past.']},
  corner: {label:['训练角','Workout corner'], ids:['R28','P14'], tip:['预留完整动作空间。','Allow room for your full range of motion.']},
  apartment: {label:['公寓','Apartment'], ids:['S15','Q1S']}
}
export const pairs = {W50:'P14', S15:'P14', R28:'AB', P14:'STEP'}
export const storage = ['Under bed','Fold upright','Corner','Under desk','Fold compact']
export const activities = {Walking:['走步与跑步','Walk & Run'],Cycling:['骑行与椭圆','Ride'],Rowing:['划船','Row'],Strength:['力量与踏步','Strength']}
export const all = {room:'All',method:'All',type:'All'}
export function filterProducts(products,{room,method,type}) {
  return products.filter(p=>(room==='All'||rooms[room].ids.includes(p.id)) &&
    (method==='All'||p.method===method) && (type==='All'||p.type===type))
}

// Score only current matches. A complementary item can sit outside the filters.
// For models without a curated set, keep the original finder's training pairing.
export function recommend(list,room,sku) {
  const score = p => (rooms[room].ids.includes(p.id)?4:0)+(p.id===sku?2:0)+(p.open&&p.store?1:0)
  const pick = [...list].sort((a,b)=>score(b)-score(a))[0]
  if(!pick)return {}
  return {pick:pick.id,pair:pairs[pick.id] || (pick.type==='Strength'?'W50':'P14')}
}
export const toggleComparison = (ids,id) => ids.includes(id) ? ids.filter(value=>value!==id)
  : ids.length<3 ? [...ids,id] : ids
export const dimension = (v,cm) => v && v.map(n=>+(n*(cm?2.54:1)).toFixed(1)).join(' × ')+(cm?' cm':' in')
export const area = (v,cm) => v && (v[0]*v[1]*(cm ? .0254 ** 2 : 1 / 144)).toFixed(cm?2:1)+(cm?' m²':' ft²')
export const price = p => p.price == null ? null : '$'+p.price.toFixed(2)
