// Room recommendations are a shopping filter, independent of the three 3D spaces.
export const rooms = {
  bedroom: {
    label: ['卧室', 'Bedroom'], ids: ['W50','P14'],
    photo: 'home-v3/moment-bedroom-1.webp', pins: [['W50', 48, 86]],
    tip: ['量好床下净高和最窄入口，床边留出通道。', 'Measure the lowest point and narrowest opening under your bed. Keep the walkway beside it clear.'],
    example: ['W50 约占 7.7 平方英尺，床下净高需大于 6.1 英寸。', 'W50 takes up about 7.7 sq ft. Allow more than 6.1 in of clearance under the bed.']
  },
  living: {
    label: ['客厅', 'Living room'], ids: ['W50','T12','P14'],
    photo: 'scene-walk-strength.png', thumb: 'home-v3/cat-lifestyle-walkingpad.webp',
    pins: [['W50', 28, 73], ['P14', 75, 54]],
    tip: ['先确认器材展开后仍能通行，再为用后收纳留好位置。', 'Check that everyone can walk past the equipment when it’s open. Pick a storage spot before you set up.'],
    example: ['W50 需平放收纳，T12 折叠后立放。', 'W50 stays flat for storage. T12 folds upright.']
  },
  apartment: {
    label: ['公寓', 'Apartment'], ids: ['S15','Q1S'],
    photo: 'home-v3/moment-bedroom-2.webp', pins: [['S15', 59, 74]],
    tip: ['脚踏和座轨的振动可能通过楼板传播，先查看楼规和安静时段。', 'Pedals and sliding seats can send vibrations through the floor. Check your building’s rules and quiet hours.'],
    example: ['占地举例：角落的 S26 约占 5.7 平方英尺，两侧需留出通道。', 'For scale, an S26 bike in a corner takes up about 5.7 sq ft. Leave a clear path on both sides.']
  },
  corner: {
    label: ['训练角', 'Workout corner'], ids: ['R28','P14'],
    photo: 'home-v3/v3/room-rowing.webp', pins: [['R28', 34, 71]],
    tip: ['量好导轨展开长度，预留完整动作范围，并核对说明书要求的收纳方向。', 'Measure the full rail length, allow room for each stroke and check the storage direction in the manual.'],
    example: ['窗边的 R28 展开约占 8.7 平方英尺，按说明折叠后约 2.5 平方英尺。', 'By the window, R28 takes up about 8.7 sq ft in use and 2.5 sq ft when folded as directed.']
  }
}

export const pairs = [
  [['步行与力量', 'Walk + strength'], 'W50', 'P14'],
  [['骑行与力量', 'Ride + strength'], 'S15', 'P14'],
  [['划船与核心', 'Row + core'], 'R28', 'AB'],
  [['小空间力量训练', 'Small-space strength'], 'P14', 'STEP']
]
export const storage = ['Under bed','Fold upright','Corner','Fold compact','Under desk']
export const activities = ['Walking','Cycling','Rowing','Strength']
export const filtersFor = (room = null) => ({room, method:'All', type:'All'})
export function filterProducts(products, {room, method, type}) {
  return products.filter(p => (!room || rooms[room].ids.includes(p.id)) &&
    (method === 'All' || p.method === method) && (type === 'All' || p.type === type))
}

// Preserve the original finder weights. Use the same room lists as Shop This Room.
export function recommend(products, {goal, method, room}) {
  const score = p => (goal === 'Any' ? 0 : goal === p.type ? 8 : -8) +
    (method === 'Any' ? 0 : method === p.method ? 10 : -3) +
    (rooms[room].ids.includes(p.id) ? 2 : 0) + (p.open && p.store ? .5 : 0)
  const [pick, alternative] = [...products].sort((a,b) => score(b) - score(a))
  const companion = products.find(p => p.id === (pick.type === 'Strength' ? 'W50' : pick.id === 'R28' ? 'AB' : 'P14'))
  return {pick, alternative, companion}
}
export const toggleComparison = (ids, id) => ids.includes(id) ? ids.filter(value => value !== id)
  : ids.length < 3 ? [...ids, id] : ids
