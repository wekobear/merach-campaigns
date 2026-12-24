// T12. Source dimensions in inches, renderer coordinates in metres.
// Origin: centre of the current footprint. Console faces +X, deck folds up.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const [length, width, height, storedLength, storedHeight] =
  [55.1, 27.6, 45.7, 25.6, 49.2].map(inches => inches * 0.0254)
const halfPi = Math.PI / 2
const hingeX = 0.27, hingeY = 0.14
const incline = -0.054
const side = [-1, 1]

function groupIn(parent, name, x = 0, y = 0, z = 0) {
  const node = new THREE.Group()
  node.name = name
  node.position.set(x, y, z)
  parent.add(node)
  return node
}

function finish(color, roughness, metalness = 0.08) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness })
}

// The running fabric uses a fine repeating twill, not a photo or external URL.
function tread() {
  const n = 64
  const data = new Uint8Array(n * n * 4)
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = ((i + j) % 8 < 4 ? i : j) % 4
    const level = [162, 212, 245, 207][u] + ((i * 131 + j * 17) % 11)
    data.set([level, level, level, 255], (i + n * j) * 4)
  }
  const map = new THREE.DataTexture(data, n, n)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.magFilter = THREE.LinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.repeat.set(14, 6)
  map.needsUpdate = true
  return new THREE.MeshStandardMaterial({
    color: 0x323438, roughness: 0.87, metalness: 0, map, bumpMap: map, bumpScale: 0.00045,
  })
}

function mesh(parent, material, geo, x, y, z) {
  const object = new THREE.Mesh(geo, material)
  object.position.set(x, y, z)
  object.castShadow = object.receiveShadow = !material.transparent
  parent.add(object)
  return object
}

function box(parent, m, x, y, z, w, h, d, r = 0, angle = 0) {
  const geo = r ? new RoundedBoxGeometry(w, h, d, r > 0.011 ? 2 : 1, r) : new THREE.BoxGeometry(w, h, d)
  const piece = mesh(parent, m, geo, x, y, z)
  piece.rotation.z = angle
  return piece
}

function disc(parent, m, x, y, z, radius, depth, vertical = false) {
  const piece = mesh(parent, m, new THREE.CylinderGeometry(radius, radius, depth, 20), x, y, z)
  if (!vertical) piece.rotation.x = halfPi
  return piece
}

function beam(parent, m, x1, y1, x2, y2, z, h, d) {
  return box(parent, m, (x1 + x2) / 2, (y1 + y2) / 2, z,
    Math.hypot(x2 - x1, y2 - y1), h, d, Math.min(h / 4, 0.009), Math.atan2(y2 - y1, x2 - x1))
}

// Instrument faces and decals are separate from the mechanical geometry.
function print(parent, x, y, z, w, d, draw) {
  if (typeof document === 'undefined') return
  const el = document.createElement('canvas')
  el.width = 512
  el.height = Math.round(512 * d / w)
  const ctx = el.getContext('2d')
  if (!ctx) return
  ctx.scale(1, el.height / 256)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  draw(ctx)
  const map = new THREE.CanvasTexture(el)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  const ink = new THREE.MeshBasicMaterial({ map, toneMapped: false, transparent: true, depthWrite: false })
  const label = mesh(parent, ink, new THREE.PlaneGeometry(w, d), x, y, z)
  label.rotation.set(-halfPi, 0, halfPi)
}

function wordmark(c) {
  c.fillStyle = '#28bde9'
  c.beginPath()
  c.moveTo(3, 72); c.lineTo(45, 72); c.lineTo(61, 35); c.lineTo(110, 35)
  c.lineTo(47, 228); c.closePath(); c.fill()
  c.fillStyle = '#e8e9e9'
  c.font = 'italic 900 196px Arial'
  c.fillText('MERACH', 310, 141, 380)
}

function dial(c) {
  const sheen = c.createLinearGradient(0, 0, 345, 100)
  sheen.addColorStop(0, '#12151a')
  sheen.addColorStop(0.46, '#313741')
  sheen.addColorStop(0.47, '#171b22')
  sheen.addColorStop(1, '#080b0e')
  c.fillStyle = sheen
  c.fillRect(0, 0, 512, 256)
  c.font = 'bold 171px monospace'
  c.fillStyle = '#e3efff'
  c.shadowColor = '#98baff'
  c.shadowBlur = 9
  c.fillText('6.9', 262, 124, 363)
  c.font = 'bold 25px Arial'
  c.fillText('mph', 464, 181)
}

function keypad(c) {
  c.fillStyle = '#171b1e'
  c.fillRect(0, 0, 512, 256)
  c.fillStyle = '#d3d8da'
  c.font = 'bold 23px Arial'
  c.fillText('INCLINE', 74, 52); c.fillText('SPEED', 438, 52)
  for (let i = 0; i < 8; i++) {
    c.fillStyle = i === 3 ? '#53b6ad' : i === 4 ? '#dd523c' : '#444a4f'
    c.beginPath()
    c.arc(46 + i * 60, 175, 24, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = '#fff'
    c.fillText(['−', '+', 'P', '▶', '■', 'M', '−', '+'][i], 46 + i * 60, 175)
  }
}

// Merge rigid surfaces by finish. Independent groups retain their local hinges.
function batch(node) {
  const byMat = new Map()
  for (const part of [...node.children]) {
    if (part.isGroup) { batch(part); continue }
    if (!part.isMesh || part.material.transparent) continue
    part.updateMatrix()
    const geometry = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry
    geometry.applyMatrix4(part.matrix)
    if (!byMat.has(part.material)) byMat.set(part.material, [])
    byMat.get(part.material).push(geometry)
    node.remove(part)
  }
  for (const [mat, geos] of byMat) {
    mesh(node, mat, geos.length === 1 ? geos[0] : mergeGeometries(geos), 0, 0, 0)
  }
}

function buildStand(frame, { steel, shell, rubber, inlay, metal, blue, red }) {
  // U-base, locking pins, recessed transport wheels and inclined stanchions.
  box(frame, steel, 0.064, 0.043, 0, 0.048, 0.052, 0.628, 0.011)
  box(frame, steel, 0.49, 0.045, 0, 0.045, 0.028, 0.422, 0.006)
  for (const sign of side) {
    const z = sign * 0.319
    const wheelZ = sign * 0.217
    box(frame, shell, 0.062, 0.071, z, 0.124, 0.14, width - 0.638, 0.014)
    box(frame, rubber, 0.062, 0.009, z, 0.116, 0.018, 0.06, 0.006)
    box(frame, inlay, 0.15, 0.035, wheelZ, 0.24, 0.029, 0.043, 0.008)
    box(frame, steel, 0.351, 0.038, wheelZ, 0.54, 0.03, 0.035, 0.005)
    disc(frame, rubber, storedLength - 0.028, 0.028, wheelZ, 0.028, 0.043)
    disc(frame, metal, storedLength - 0.028, 0.028, wheelZ, 0.012, 0.046)
    beam(frame, steel, 0.061, 0.079, 0.247, 0.911, z, 0.076, 0.048)
    beam(frame, inlay, 0.083, 0.174, 0.237, 0.87, z + sign * 0.024, 0.03, 0.002)
    beam(frame, shell, 0.085, 0.07, hingeX, hingeY, z, 0.072, 0.047)
    for (const [x, y] of [[0.064, 0.079], [hingeX, hingeY], [0.236, 0.882]]) {
      disc(frame, rubber, x, y, z, 0.021, 0.051)
      disc(frame, metal, x, y, z, 0.009, 0.053)
      disc(frame, inlay, x, y, z, 0.004, 0.054)
    }

    // Soft-touch grips and pulse contacts above either edge of the deck.
    const gripZ = sign * 0.324
    box(frame, rubber, 0.463, 0.892, gripZ, 0.338, 0.055, 0.05, 0.023)
    box(frame, shell, 0.623, 0.892, gripZ, 0.026, 0.054, 0.05, 0.012)
    box(frame, metal, 0.47, 0.918, gripZ, 0.108, 0.006, 0.031, 0.003)
    for (let j = 0; j < 5; j++) box(frame, inlay, 0.547 + 0.012 * j, 0.892, gripZ,
      0.003, 0.0558, 0.0508, 0.0015)
    // Cup holder bezels and stepped black inserts.
    const cupZ = sign * 0.235
    disc(frame, inlay, 0.214, 0.946, cupZ, 0.057, 0.009, true)
    disc(frame, rubber, 0.214, 0.951, cupZ, 0.05, 0.003, true)
  }
  box(frame, shell, 0.213, 0.906, 0, 0.289, 0.081, width, 0.024)
  box(frame, inlay, 0.213, 0.943, 0, 0.253, 0.01, 0.659, 0.005)
  box(frame, rubber, 0.25, 0.949, 0, 0.15, 0.008, 0.313, 0.004)
  print(frame, 0.25, 0.9532, 0, 0.306, 0.141, keypad)
  box(frame, red, 0.362, 0.911, 0, 0.019, 0.034, 0.056, 0.009)
  box(frame, blue, 0.274, 0.878, 0, 0.045, 0.008, 0.086, 0.003)
  const cord = new THREE.CatmullRomCurve3([
    [0.369, 0.911, 0], [0.366, 0.832, 0.018], [0.358, 0.786, 0.058],
    [0.364, 0.827, 0.095], [0.363, 0.899, 0.088],
  ].map(p => new THREE.Vector3(...p)))
  mesh(frame, red, new THREE.TubeGeometry(cord, 24, 0.002, 6), 0, 0, 0)
  // Mount and tilt-adjusted digital display. The bezel sets maximum height.
  box(frame, steel, 0.155, 0.966, 0, 0.065, 0.06, 0.149, 0.014)
  const screen = groupIn(frame, 'T12 monitor', 0.119, 0, 0)
  screen.rotation.z = -1.28
  box(screen, shell, 0, 0, 0, 0.213, 0.039, 0.284, 0.016)
  box(screen, rubber, -0.013, 0.019, 0, 0.174, 0.004, 0.266, 0.002)
  print(screen, -0.013, 0.0213, 0, 0.259, 0.166, dial)
  for (const sign of side) for (let i = 0; i < 9; i++) {
    box(screen, rubber, 0.086, 0.019, sign * (0.045 + i * 0.008), 0.012, 0.003, 0.004, 0.001)
  }
  screen.position.y = height - new THREE.Box3().setFromObject(screen, true).max.y
}

function buildDeck(deck, { steel, shell, rubber, inlay, metal, blue }) {
  const run = length - hingeX
  const belt = tread()
  box(deck, steel, 0.482, -0.013, 0, 1.212, 0.065, 0.546, 0.014)
  box(deck, belt, 0.558, 0.002, 0, 1.119, 0.065, 0.43, 0.03)
  box(deck, rubber, 0.486, -0.047, 0, 1.127, 0.009, 0.413, 0.004)
  for (const x of [0.153, 0.636, 1.032]) box(deck, inlay, x, -0.053, 0, 0.031, 0.021, 0.542, 0.004)
  disc(deck, rubber, 1.089, 0.002, 0, 0.032, 0.468)
  print(deck, 0.848, 0.035, 0, 0.183, 0.036, wordmark)

  // Motor cowl with tapered lip and moulded vents.
  box(deck, shell, -0.007, 0.038, 0, 0.207, 0.147, 0.567, 0.029)
  box(deck, inlay, -0.014, 0.108, 0, 0.149, 0.012, 0.476, 0.006)
  box(deck, rubber, 0.095, 0.049, 0, 0.015, 0.025, 0.441, 0.007)
  print(deck, -0.012, 0.1145, 0, 0.233, 0.042, wordmark)
  for (const sign of side) {
    const z = sign * 0.253
    box(deck, shell, 0.514, -0.001, z, 1.17, 0.085, 0.077, 0.011)
    box(deck, rubber, 0.557, 0.042, z, 0.997, 0.013, 0.076, 0.006)
    for (let k = -2; k <= 2; k++) {
      box(deck, inlay, 0.568, 0.049, z + 0.011 * k, 0.978, 0.003, 0.005, 0.0014)
    }
    for (let k = 0; k < 7; k++) {
      box(deck, rubber, -0.057 + k * 0.012, 0.114, sign * 0.191, 0.005, 0.001, 0.045)
    }
    // Tail guards, tensioner sockets and a pair of side suspension windows.
    box(deck, shell, run - 0.046, 0, z, 0.092, 0.103, 0.086, 0.014)
    box(deck, rubber, run - 0.001, 0.001, z, 0.004, 0.061, 0.028, 0.002)
    box(deck, metal, run + 0.001, 0.007, z, 0.002, 0.019, 0.01)
    for (const x of [0.305, 0.789]) {
      box(deck, rubber, x, 0, sign * 0.29, 0.135, 0.043, 0.008, 0.004)
      box(deck, blue, x, 0, sign * 0.294, 0.104, 0.026, 0.004, 0.002)
      for (let j = -1; j <= 1; j++) box(deck, steel, x + 0.026 * j, 0, sign * 0.296, 0.014, 0.014, 0.002)
    }
    disc(deck, steel, 1.04, -0.05, z, 0.025, 0.034)
    disc(deck, rubber, 1.04, -0.059, z, 0.025, 0.038)
  }
}

// The rear guard sets the unfolded length and the height when folded.
// Project its actual profile so the rotating deck keeps one rigid scale.
function calibrate(deck) {
  // In this range of angles every projection uses a nonnegative X
  // coefficient. Only the furthest vertex at each Y can set an extent.
  const profile = new Map()
  for (const part of deck.children) {
    if (part.material.transparent) continue
    const p = part.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i)
      if (x > (profile.get(y) ?? 1.04)) profile.set(y, x)
    }
  }
  const points = [...profile].map(([y, x]) => [x, y])
  const reach = (u, v) => points.reduce((m, [x, y]) => Math.max(m, x * u + y * v), 0)
  const shift = (length - hingeX - reach(Math.cos(incline), -Math.sin(incline))) / Math.cos(incline)
  for (const part of deck.children) part.position.x += shift
  let low = 1.2, high = halfPi
  for (let k = 0; k < 24; k++) {
    const a = (low + high) / 2
    const y = hingeY + shift * Math.sin(a) + reach(Math.sin(a), Math.cos(a))
    if (y < storedHeight) low = a
    else high = a
  }
  return { tilt: (low + high) / 2, shift, reach }
}

export function createT12() {
  const group = new THREE.Group()
  group.name = 'T12'
  const frame = groupIn(group, 'T12 frame')
  const deck = groupIn(frame, 'T12 hinged deck', hingeX, hingeY)
  const materials = {
    steel: finish(0x393e46, 0.39, 0.41), shell: finish(0x282c32, 0.45, 0.19),
    rubber: finish(0x14171b, 0.81, 0.02), inlay: finish(0x464c52, 0.39, 0.16),
    metal: finish(0xb9c2c9, 0.26, 0.72), blue: finish(0x12a4dc, 0.27, 0.21),
    red: finish(0xe44134, 0.39),
  }
  buildStand(frame, materials)
  buildDeck(deck, materials)
  batch(frame)
  const { tilt, shift, reach } = calibrate(deck)

  // Telescopic gas strut between the fixed crossbeam and moving deck.
  const barrel = disc(frame, materials.inlay, 0, 0, 0, 0.016, 1, true)
  const piston = disc(frame, materials.metal, 0, 0, 0, 0.009, 1, true)
  function setStored(t) {
    const a = THREE.MathUtils.lerp(incline, tilt, THREE.MathUtils.clamp(t, 0, 1))
    const c = Math.cos(a), s = Math.sin(a)
    deck.rotation.z = a
    const end = hingeX + shift * c + reach(c, -s)
    frame.position.x = -Math.max(storedLength, end) / 2
    const dx = hingeX + 0.636 * c + 0.061 * s - 0.49
    const dy = hingeY + 0.636 * s - 0.061 * c - 0.045
    const radius = Math.hypot(dx, dy)
    const n = 0.305 / radius
    barrel.rotation.z = piston.rotation.z = Math.atan2(dy, dx) - halfPi
    barrel.position.set(0.49 + 0.5 * n * dx, 0.045 + 0.5 * n * dy, 0)
    piston.position.set(0.49 + 0.5 * (1 + n) * dx, 0.045 + 0.5 * (1 + n) * dy, 0)
    barrel.scale.y = 0.305
    piston.scale.y = radius - 0.305
  }
  setStored(0)
  return { group, setStored }
}
