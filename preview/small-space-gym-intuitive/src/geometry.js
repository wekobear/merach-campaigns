/*!
 * Adapted from https://github.com/furnishup/blueprint3d @ cac8b62c1a3839e929334bdc125bf8a74866be9e
 * See licenses/blueprint3d-MIT.txt for source links and changes.
 *
 * The MIT License (MIT)
 *
 * Copyright (c) 2015 FurnishUp Inc.
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
import { Matrix4, Vector3 } from 'three'

// Metres. This epsilon only absorbs rounding error at touching faces.
const EPS = 1e-9

// Blueprint3D Item.getCorners, using the same Y rotation as the rendered mesh.
export function corners({x,z,w,d,angle=0}) {
  const position = new Vector3(x, 0, z)
  const halfSize = {x:w/2, z:d/2}
  const c1 = new Vector3(-halfSize.x, 0, -halfSize.z)
  const c2 = new Vector3( halfSize.x, 0, -halfSize.z)
  const c3 = new Vector3( halfSize.x, 0,  halfSize.z)
  const c4 = new Vector3(-halfSize.x, 0,  halfSize.z)
  const transform = new Matrix4().makeRotationY(angle)
  return [c1,c2,c3,c4].map(point => {
    point.applyMatrix4(transform)
    point.add(position)
    return [point.x,point.z]
  })
}

// Blueprint3D Utils.pointInPolygon. A ray to +X also works when the room
// contains the world origin. Count only one endpoint of each vertical span.
function pointInPolygon(x,z,polygon) {
  let intersects = 0
  for (let i=0; i<polygon.length; i++) {
    const [x1,z1] = polygon[i]
    const [x2,z2] = polygon[(i+1) % polygon.length]
    if ((z1 > z) !== (z2 > z) && x < x1 + (z-z1)*(x2-x1)/(z2-z1)) {
      intersects++
    }
  }
  return intersects % 2 === 1
}

// Test only the distinct edge normals (two for a rectangle, one for a wall).
// Equality on a separating plane is contact, so shared edges are allowed.
function separates(a,b,[x1,z1],[x2,z2]) {
  const dx=x2-x1, dz=z2-z1
  const length = Math.hypot(dx,dz)
  if (!length) return false
  const project = ([x,z]) => (x-x1)*dz - (z-z1)*dx
  const p = a.map(project), q = b.map(project)
  const tolerance = EPS * length
  return Math.max(...p) <= Math.min(...q)+tolerance ||
         Math.max(...q) <= Math.min(...p)+tolerance
}

function overlaps(box,other) {
  return !separates(box,other,box[0],box[1]) &&
         !separates(box,other,box[1],box[2]) &&
         !separates(box,other,other[0],other[1]) &&
         (other.length === 2 || !separates(box,other,other[1],other[2]))
}

// Blueprint3D FloorItem.isValidPosition, for a single simple room polygon.
// With its centre inside, the footprint can only leave the room if a wall
// enters its interior. Testing every wall catches notches between corners.
export function canFit(polygon,items,candidate) {
  const {x,z,w,d,angle=0,id} = candidate
  if (![x,z,w,d,angle].every(Number.isFinite) || w<=0 || d<=0) return false
  if (polygon.length < 3 || !pointInPolygon(x,z,polygon)) return false
  const box = corners(candidate)
  for (let i=0; i<polygon.length; i++) {
    if (overlaps(box,[polygon[i],polygon[(i+1) % polygon.length]])) return false
  }
  for (const item of items) {
    if (id != null && item.id === id) continue
    if (overlaps(box,corners(item))) return false
  }
  return true
}
