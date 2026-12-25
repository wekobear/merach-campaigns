import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// All lengths in metres. A rig is modelled along X, with the head at -X.
// The articulated storage poses are illustrative, not mechanical instructions.
const halfPi = Math.PI / 2
const sides = [-1, 1]
const mix = THREE.MathUtils.lerp
const clamp = t => Math.min(1, Math.max(0, t))
const ramp = (t, start, end) => THREE.MathUtils.smoothstep(t, start, end)

function material(color, roughness = 0.57, metalness = 0.09) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness })
}

function joint(parent, x = 0, y = 0, z = 0) {
  const obj = new THREE.Group()
  obj.position.set(x, y, z)
  parent.add(obj)
  return obj
}

// Batch all rigid parts of a joint with the same material, preserving pivots.
function batch(obj) {
  const batches = new Map()
  for (const child of obj.children) {
    if (child.isGroup) batch(child)
    if (!child.isMesh || child.material.transparent) continue
    const parts = batches.get(child.material) || []
    parts.push(child)
    batches.set(child.material, parts)
  }
  for (const [mat, parts] of batches) {
    if (parts.length < 2) continue
    const geometries = parts.map(mesh => {
      mesh.updateMatrix()
      const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry
      return g.applyMatrix4(mesh.matrix)
    })
    const mesh = new THREE.Mesh(mergeGeometries(geometries), mat)
    mesh.castShadow = mesh.receiveShadow = true
    for (const part of parts) obj.remove(part)
    obj.add(mesh)
  }
}

function meshAt(parent, geometry, mat, x, y, z) {
  const m = new THREE.Mesh(geometry, mat)
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = !mat.transparent
  parent.add(m)
  return m
}

function block(parent, mat, x, y, z, w, h, d, radius = 0, tilt = 0) {
  const geometry = radius
    ? new RoundedBoxGeometry(w, h, d, radius > 0.015 ? 2 : 1, radius)
    : new THREE.BoxGeometry(w, h, d)
  const m = meshAt(parent, geometry, mat, x, y, z)
  m.rotation.z = tilt
  return m
}

function cylinder(parent, mat, x, y, z, radius, length, sideways = true) {
  const g = new THREE.CylinderGeometry(radius, radius, length, radius > 0.1 ? 40 : 16)
  const m = meshAt(parent, g, mat, x, y, z)
  if (sideways) m.rotation.x = halfPi
  return m
}

function mark(parent, text, color, x, y, z, width, height, top = false, angle = 0) {
  if (typeof document === 'undefined') return
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 100
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = color
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  if (text === 'MERACH') {
    ctx.beginPath()
    ctx.moveTo(3, 25)
    ctx.lineTo(40, 25)
    ctx.lineTo(65, 10)
    ctx.lineTo(103, 10)
    ctx.lineTo(42, 91)
    ctx.closePath()
    ctx.fill()
    ctx.font = 'italic 900 87px Arial'
    ctx.fillText(text, 303, 55, 383)
  } else {
    ctx.font = 'bold 77px monospace'
    ctx.fillText(text, 256, 53, 510)
  }
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  const mat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })
  const plane = meshAt(parent, new THREE.PlaneGeometry(width, height), mat, x, y, z)
  if (top) plane.rotation.x = -halfPi
  plane.rotation.z = angle
}

function walkingPad(root, { black, shell, steel, trim }) {
  const orange = material(0xff5b13)
  const belt = material(0x26272a, 0.93, 0)
  const deck = joint(root, -0.019, 0.086)
  deck.rotation.z = -0.025
  block(deck, black, 0, -0.013, 0, 1.192, 0.062, 0.53, 0.021)
  block(deck, belt, 0.087, 0.005, 0, 1.04, 0.054, 0.438, 0.026)
  block(deck, shell, -0.51, 0.002, 0, 0.217, 0.099, 0.564, 0.034)
  block(deck, black, -0.514, 0.052, 0, 0.113, 0.005, 0.418, 0.002)
  mark(deck, '0:24  3.8', '#b7edff', -0.514, 0.056, 0, 0.236, 0.057, true, -halfPi)
  for (const sign of sides) {
    const z = 0.249 * sign
    block(deck, shell, -0.002, 0, z, 1.22, 0.09, 0.064, 0.013)
    block(deck, orange, -0.023, 0.01, 0.281 * sign, 0.966, 0.016, 0.002)
    block(deck, shell, 0.552, -0.002, z, 0.109, 0.098, 0.066, 0.016)
    for (let i = -1; i <= 1; i++) {
      block(deck, trim, 0.037, 0.046, z + i * 0.01, 0.91, 0.003, 0.003)
    }
    for (let i = 0; i < 4; i++) {
      block(deck, steel, 0.378 + i * 0.027, 0.0325, sign * 0.191, 0.013, 0.0015, 0.039)
    }
    cylinder(root, black, -0.599, 0.024, z, 0.024, 0.047)
    cylinder(root, steel, -0.599, 0.024, z, 0.011, 0.051)
    block(root, shell, -0.558, 0.043, z, 0.099, 0.025, 0.024, 0.005, 0.41)
    cylinder(root, black, 0.525, 0.018, z, 0.025, 0.036, false)
    block(root, shell, 0.578, 0.055, 0.169 * sign, 0.108, 0.021, 0.021, 0.006)
  }
  cylinder(root, trim, 0.625, 0.055, 0, 0.0115, 0.354)
  cylinder(root, orange, 0.625, 0.055, 0, 0.0125, 0.172)
  mark(deck, 'MERACH', '#ffffff', 0.366, -0.016, 0.2815, 0.135, 0.026)
  return () => {}
}

function rower(root, { black, shell, steel, trim, blue }) {
  const wood = material(0xb96d3d, 0.53, 0)
  const oak = material(0xce8551, 0.54, 0)
  const glass = material(0xa1bac2, 0.12, 0.12)
  Object.assign(glass, { transparent: true, opacity: 0.36, depthWrite: false })
  const fluid = material(0x4a8eaa, 0.21, 0.21)
  const bow = joint(root)
  const tail = joint(root)
  const hinge = joint(root)
  const consoleArm = joint(bow, 0.057, 0.244)
  const saddle = joint(tail)
  // Each end rolls toward the centre while the rail pivots rise in unison.
  const span = 0.838
  const gap = 0.044
  const axleY = 0.04
  for (const sign of sides) {
    const z = sign * 0.176
    for (const [rail, dir] of [[bow, 1], [tail, -1]]) {
      block(rail, wood, dir * 0.402, 0.05, z, 0.874, 0.092, 0.032, 0.005)
      block(rail, trim, dir * 0.427, 0.099, z, 0.824, 0.007, 0.027)
      cylinder(rail, black, 0, 0, sign * 0.205, 0.04, 0.028)
      cylinder(rail, trim, 0, 0, sign * 0.205, 0.026, 0.029)
      cylinder(rail, steel, 0, 0, sign * 0.205, 0.009, 0.03)
      for (const p of [0.04, 0.387, 0.729, 0.796]) {
        cylinder(rail, black, dir * p, 0.05, z, 0.007, 0.035)
      }
    }
    block(hinge, wood, 0, 0, z, 0.1, 0.092, 0.031, 0.005)
    block(hinge, shell, 0, 0.049, z, 0.097, 0.006, 0.027)
    for (const k of sides) cylinder(hinge, trim, k * gap, 0, z, 0.012, 0.036)
    block(hinge, trim, 0, 0.062, z, 0.035, 0.03, 0.033, 0.005)
    // Angled footrests with separate toe straps.
    const rest = joint(bow, 0.551, 0.151, sign * 0.073)
    rest.rotation.z = -0.737
    block(rest, shell, 0, 0, 0, 0.299, 0.028, 0.119, 0.012)
    block(rest, black, -0.055, 0.026, 0, 0.044, 0.041, 0.126, 0.011)
    block(rest, trim, 0.135, 0.018, 0, 0.024, 0.04, 0.112, 0.005)
    for (const dir of sides) cylinder(saddle, black, 0.073 * dir, 0.115, z, 0.015, 0.037)
  }
  block(tail, oak, -0.045, 0.039, 0, 0.031, 0.082, 0.327, 0.004)
  block(saddle, wood, 0, 0.112, 0, 0.166, 0.022, 0.329, 0.008)
  block(saddle, black, 0, 0.143, 0, 0.238, 0.042, 0.364, 0.02)
  mark(tail, 'MERACH', '#151c21', -0.223, 0.051, 0.193, 0.194, 0.04)
  // Layered translucent tank, blue turbine, dark seam and hoop highlights.
  cylinder(bow, trim, 0.213, 0.069, 0, 0.159, 0.035, false)
  cylinder(bow, glass, 0.213, 0.144, 0, 0.193, 0.134, false)
  cylinder(bow, fluid, 0.213, 0.119, 0, 0.183, 0.072, false)
  cylinder(bow, blue, 0.213, 0.158, 0, 0.042, 0.094, false)
  for (let j = 0; j < 4; j++) {
    const blade = joint(bow, 0.213, 0.172)
    blade.rotation.y = j * halfPi
    block(blade, blue, 0.084, 0, 0, 0.14, 0.047, 0.014, 0.006)
  }
  for (const h of [0.077, 0.145, 0.211]) {
    cylinder(bow, h === 0.145 ? steel : trim, 0.213, h, 0, 0.195, 0.008, false)
  }
  block(bow, wood, 0.035, 0.149, 0, 0.034, 0.183, 0.178, 0.005)
  block(bow, oak, 0.231, 0.23, 0, 0.457, 0.03, 0.171, 0.007)
  cylinder(bow, black, 0.413, 0.261, 0, 0.018, 0.406)
  block(bow, trim, 0.413, 0.244, 0, 0.065, 0.031, 0.07, 0.009)
  const reach = 0.4252
  block(consoleArm, trim, reach / 2, 0, 0, reach, 0.024, 0.032, 0.006)
  const display = joint(consoleArm, reach, 0)
  display.rotation.z = -1.72
  block(display, shell, 0, 0, 0, 0.158, 0.035, 0.122, 0.013)
  block(display, black, -0.015, 0.018, 0, 0.088, 0.005, 0.1)
  mark(display, '1:50', '#caffea', -0.015, 0.021, 0, 0.078, 0.04, true, -halfPi)
  block(display, blue, 0.048, 0.019, 0, 0.014, 0.006, 0.04)
  return t => {
    const fold = ramp(t, 0.19, 1)
    const angle = halfPi * fold
    const center = (0.279 - 0.164) / 2 * fold
    const length = span * Math.cos(angle) + gap
    const h = axleY
    consoleArm.rotation.z = mix(1.055, 0.024, ramp(t, 0, 0.28))
    display.rotation.z = mix(-1.72, 0.04, ramp(t, 0, 0.28))
    saddle.position.x = mix(-0.351, -0.624, ramp(t, 0, 0.38))
    bow.position.set(center - length, h, 0)
    tail.position.set(center + length, h, 0)
    bow.rotation.z = angle
    tail.rotation.z = -angle
    hinge.position.set(center, h + span * Math.sin(angle) + 0.05 * Math.cos(angle), 0)
    hinge.scale.x = 1 + (0.05 / gap) * Math.sin(angle)
  }
}

function bench(root, { black, shell, steel, trim, blue }) {
  const pad = material(0x303337, 0.81, 0)
  const frame = joint(root)
  const back = joint(frame, 0.083, 0.034)
  const legs = []
  block(frame, shell, 0, 0, 0, 1.093, 0.065, 0.064, 0.007)
  block(frame, pad, 0.267, 0.076, 0, 0.318, 0.086, 0.301, 0.038)
  block(frame, black, 0.267, 0.047, 0, 0.29, 0.035, 0.281, 0.014)
  block(back, pad, -0.383, 0.042, 0, 0.741, 0.094, 0.291, 0.045)
  block(back, black, -0.38, 0.018, 0, 0.721, 0.063, 0.278, 0.03)
  block(back, shell, -0.36, -0.027, 0, 0.678, 0.039, 0.05, 0.006)
  mark(back, 'MERACH', '#31baf0', -0.514, 0.09, 0, 0.236, 0.056, true, -halfPi)
  const support = block(frame, trim, 0, 0, 0, 1, 0.034, 0.034, 0.003)
  for (const sign of sides) {
    const pivot = joint(frame, sign * 0.492, -0.011)
    legs.push({ pivot, sign })
    block(pivot, shell, 0, -0.155, 0, 0.057, 0.329, 0.064, 0.008)
    cylinder(pivot, trim, 0, 0, 0, 0.034, 0.088)
    cylinder(pivot, blue, 0, 0, 0, 0.019, 0.1)
    for (const side of sides) {
      block(pivot, black, 0, -0.323, 0.223 * side, 0.079, 0.067, 0.06, 0.01)
      cylinder(frame, steel, 0.084, -0.004, 0.055 * side, 0.024, 0.062)
      cylinder(frame, blue, 0.084, -0.004, 0.084 * side, 0.024, 0.032)
      for (let j = 0; j < 5; j++) {
        cylinder(frame, black, -0.438 + 0.052 * j, -0.009, side * 0.033, 0.008, 0.003)
      }
    }
    block(pivot, trim, 0, -0.323, 0, 0.054, 0.05, 0.454, 0.008)
  }
  return t => {
    const lower = ramp(t, 0, 0.62)
    const close = ramp(t, 0.47, 1)
    const lean = mix(0.27, -halfPi, close)
    for (const { pivot, sign } of legs) pivot.rotation.z = sign * lean
    frame.position.x = close * 0.062
    frame.position.y = 0.021 + 0.3465 * Math.cos(lean) + 0.0295 * Math.abs(Math.sin(lean))
    // The back brace nests under the pad when the pins are released.
    back.rotation.z = mix(-1.112, -0.015, lower)
    const x1 = -0.453, y1 = 0.008
    const x2 = 0.083 - 0.396 * Math.cos(back.rotation.z)
    const y2 = 0.014 - 0.396 * Math.sin(back.rotation.z)
    support.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0)
    support.rotation.z = Math.atan2(y2 - y1, x2 - x1)
    support.scale.x = Math.hypot(x2 - x1, y2 - y1)
  }
}

export function createEquipment(id) {
  const create = { W50: walkingPad, R28: rower, P14: bench }[id]
  if (!create) throw new RangeError('Unsupported equipment ' + id)
  const group = new THREE.Group()
  group.name = id
  const animate = create(group, {
    black: material(0x14181b, 0.74, 0.08),
    shell: material(0x32363c, 0.4, 0.32),
    steel: material(0x8b959e, 0.38, 0.4),
    trim: material(0x464c51, 0.36, 0.29),
    blue: material(0x0caee2, 0.33, 0.16),
  })
  batch(group)
  const setStored = t => animate(clamp(t))
  setStored(0)
  return { group, setStored }
}
