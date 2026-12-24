import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const oak = 0xca9460, honey = 0xe3b67e, walnut = 0x94613d, espresso = 0x49382c
const ivory = 0xfff5dc, cream = 0xeee1c9, sage = 0x939b76, pine = 0x4c6856
const rust = 0xc4683e, brass = 0xab7544, charcoal = 0x313333
const PI = Math.PI, V = THREE.Vector3

// The whole interior is stationary. Batch positions and tints together, so
// the fine details in the books, wood slats and plants add no draw calls.
export function furnish(room) {
  const group = new THREE.Group()
  group.name = room + '-interior'
  const main = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82 })
  const linen = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .96 })
  const shade = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88, emissive: 0xffc481, emissiveIntensity: .37 })
  const leaf = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .77, side: THREE.DoubleSide })
  const batches = new Map()
  // Separate only the bed or sofa so the pad can be seen through it in storage.
  const shell = new Map()
  let stowable = false

  function put(geo, tint, x, y, z, rotation, material = main) {
    if (geo.index) geo = geo.toNonIndexed()
    if (rotation?.isQuaternion) geo.applyQuaternion(rotation)
    else if (rotation) geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rotation)))
    geo.translate(x, y, z)
    const color = new THREE.Color(tint)
    const colors = new Float32Array(geo.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i)
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    if (stowable) {
      if (!shell.has(material)) shell.set(material, material.clone())
      material = shell.get(material)
    }
    if (!batches.has(material)) batches.set(material, [])
    batches.get(material).push(geo)
  }

  function box(x,y,z,w,h,d,c,r=0,rot,m) {
    put(r ? new RoundedBoxGeometry(w,h,d,r>.04 ? 3 : 1,r) : new THREE.BoxGeometry(w,h,d), c,x,y,z,rot,m)
  }
  function cyl(x,y,z,top,bottom,h,c,rot,n=20,m) {
    put(new THREE.CylinderGeometry(top,bottom,h,n),c,x,y,z,rot,m)
  }
  function stick(a,b,r,c) {
    const p = new V(...a), q = new V(...b), mid = p.clone().lerp(q,.5)
    const rotation = new THREE.Quaternion().setFromUnitVectors(new V(0,1,0),q.sub(p).normalize())
    cyl(mid.x,mid.y,mid.z,r,r,p.distanceTo(mid)*2,c,rotation,7)
  }
  // Squared-off, feathered contact patches, independent of the renderer's shadow quality.
  function ao(x,y,z,w,d,alpha) {
    const n = 48, bytes = new Uint8Array(n*n*4)
    for (let i=0; i<n*n; i++) {
      const u = (i%n+.5)/n*2-1, v = (Math.floor(i/n)+.5)/n*2-1
      const value = Math.max(0,1-u**4-v**4)
      bytes.set([255,255,255,Math.round(alpha*255*value**2)],i*4)
    }
    const map = new THREE.DataTexture(bytes,n,n)
    map.magFilter = map.minFilter = THREE.LinearFilter
    map.needsUpdate = true
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w,d),
      new THREE.MeshBasicMaterial({map,color:0x462d1a,transparent:true,depthWrite:false}))
    mesh.rotation.x = -PI/2
    mesh.position.set(x,y+.002,z)
    mesh.name = 'ambient-shadow'
    group.add(mesh)
  }
  function books(x,y,z,s=1) {
    for(let i=0;i<3;i++) {
      const yaw=[.09,-.045,.12][i]
      box(x,y+s*(.016+i*.033),z,s*(.192-.008*i),.032*s,.142*s,[pine,ivory,rust][i],.002,[0,yaw,0])
      box(x,y+s*(.016+i*.033),z+.004*s,s*(.18-.008*i),.018*s,.139*s,cream,0,[0,yaw,0])
    }
  }
  function plant(x,y,z,s) {
    const pot = 0xe9dfca
    cyl(x,y+.135*s,z,.152*s,.117*s,.27*s,pot)
    cyl(x,y+.263*s,z,.157*s,.157*s,.036*s,0xf7eddc)
    cyl(x,y+.282*s,z,.143*s,.143*s,.004*s,espresso)
    const base = new V(x,y+.276*s,z)
    for (let i=0; i<13; i++) {
      const a=i*2.399, height=.09+.049*i, reach=.14+.075*Math.sin(i*2.8)
      const radial = new V(Math.cos(a),0,Math.sin(a))
      const tangent = new V(-radial.z,0,radial.x)
      const start=base.clone().addScaledVector(radial,s*reach*.55)
      start.y+=s*height
      stick(base.toArray(),start.toArray(),.005*s,0x597348)
      const geo = new THREE.PlaneGeometry(1,1,4,7)
      const attr=geo.attributes.position
      for(let k=0;k<attr.count;k++) {
        const u=attr.getX(k)*2, v=.5-attr.getY(k), taper=Math.sin(PI*v)**.72
        const pos=start.clone().addScaledVector(radial, s*(.19+.046*Math.sin(i))*v)
          .addScaledVector(tangent, .08*s*taper*u)
        pos.y+=s*(.135*Math.sin(v*2.7)+(.022*i-.105)*v-.031*u*u*taper)
        attr.setXYZ(k,pos.x,pos.y,pos.z)
      }
      geo.computeVertexNormals()
      put(geo, [0x557643,0x688b4d,0x759350,0x3b6441,0x92a363][i%5],0,0,0,null,leaf)
    }
  }
  // Slightly puffed faces and tapered corners keep throw pillows distinct from the upholstery.
  function pillow(x,y,z,w,h,d,c,rot) {
    const g=new THREE.BoxGeometry(w,h,d,12,10,3), a=g.attributes.position
    for(let i=0;i<a.count;i++){
      const u=a.getX(i)*2/w, v=a.getY(i)*2/h, t=a.getZ(i)*2/d
      const bulge=Math.max(0,(1-u*u)*(1-v*v))
      a.setXYZ(i,u*w*.5*(1-.072*v*v),v*h*.5*(1-.066*u*u),t*d*(.09+.47*bulge**.6))
    }
    g.computeVertexNormals()
    put(g,c,x,y,z,rot,linen)
  }
  function cabinet(x,z,w,d,h,angle=0) {
    const a = Math.cos(angle), b=Math.sin(angle)
    const panel = (u,v,j,W,H,D,c,r=0) => box(x+u*a+j*b,v,z-u*b+j*a,W,H,D,c,r,[0,angle,0])
    panel(0,.05,0,w-.11,.1,d-.08,walnut,.008)
    panel(0,(h+.08)/2,0,w,h-.08,d,oak,.014)
    panel(0,h-.015,0,w+.012,.03,d+.012,honey,.007)
    panel(0,h*.5+.023,d*.5,w-.032,h-.157,.015,walnut)
    const count=Math.ceil(w/.034)
    for(let i=0;i<count;i++) panel((i+.5-count/2)*(w-.05)/count,h*.5+.023,d*.5+.012,(w-.061)/count*.82,h-.16,.018,i%3===0?0xdfb17a:0xdeab71,.003)
    for(const u of [-.036,.036]) panel(u,.64*h,d*.5+.024,.016,.08,.018,brass,.003)
  }

  function rug() {
    const z=-.46
    box(0,.0045,z,3.05,.009,1.85,0xe1d2ba,.004)
    // A small deterministic repeating weave, filtered down to avoid distant shimmer.
    const size=64, texels=new Uint8Array(4*size*size)
    for(let i=0;i<size*size;i++) {
      const warp = (i%4===1?6:0)+(Math.floor(i/size)%4===1?8:0)
      const value=251-warp-((i*93 ^ (i>>4))%7)
      texels.set([value,value,value,255],4*i)
    }
    const tex = new THREE.DataTexture(texels,size,size)
    tex.wrapS=tex.wrapT=THREE.RepeatWrapping
    tex.repeat.set(21,13)
    tex.magFilter=THREE.LinearFilter
    tex.generateMipmaps=true
    tex.minFilter=THREE.LinearMipmapLinearFilter
    tex.needsUpdate=true
    const weave=new THREE.MeshStandardMaterial({map:tex,vertexColors:true,roughness:1})
    put(new THREE.PlaneGeometry(3.04,1.84),0xf1e6cf,0,.0092,z,[-PI/2,0,0],weave)
    for(const k of [-1,1]) {
      for(const off of [0,.037]) {
        box(k*(1.43-off),.0096,z,.012,.0005,1.69-2*off,0xbda885)
        box(0,.0096,z+k*(.84-off),2.86-2*off,.0005,.01,0xbda885)
      }
      for(let i=0;i<44;i++)
        box(k*1.545,.003,z-.88+.041*i,.058,.006,.019,0xd5c5ac)
    }
  }
  function living() {
    rug()
    stowable=true
    ao(0,0,-1.98,2.84,1.22,.28)
    for (const x of [-1.08,1.08]) for (const z of [-2.31,-1.68]) {
      cyl(x,.112,z,.045,.034,.224,walnut)
      ao(x,0,z,.15,.15,.32)
    }
    box(0,.29,-2,2.45,.134,.96,0x737f60,.046)
    box(0,.606,-2.362,2.43,.57,.22,0x7e8a69,.07)
    for(const k of [-1,1]) {
      box(k*1.114,.472,-1.98,.222,.403,.921,sage,.083)
      box(k*.497,.416,-1.915,.987,.176,.784,0xa5ae89,.062,undefined,linen)
      box(k*.497,.708,-2.235,.995,.52,.245,0xa3ac88,.087,[-.125,0,0],linen)
    }
    pillow(-.766,.67,-1.963,.434,.419,.227,ivory,[-.33,.27,.15])
    pillow(-.505,.634,-1.826,.327,.33,.207,rust,[-.4,.26,-.11])
    pillow(.78,.673,-1.99,.45,.448,.217,0xbc744d,[-.28,-.3,-.23])
    pillow(.575,.623,-1.809,.422,.264,.196,0xf3dcad,[-.35,-.18,.06])

    stowable=false
    // Metal standard lamp with a gently pleated natural shade.
    const lx=-1.55, lz=-2.08
    ao(lx,0,lz,.54,.54,.2)
    cyl(lx,.019,lz,.155,.17,.038,brass)
    cyl(lx,.753,lz,.013,.013,1.45,brass)
    cyl(lx,1.528,lz,.185,.25,.35,0xffedcb,undefined,32,shade)
    for (const sy of [-1,1]) cyl(lx,1.528+.172*sy,lz,sy>0?.187:.251,sy>0?.187:.251,.009,0xceaa76)
    plant(1.54,0,-1.966,1.22)
    ao(1.54,0,-1.966,.6,.61,.24)
    cabinet(-1.686,1.645,1.45,.386,.653,PI/2)
    ao(-1.676,0,1.645,.53,1.6,.2)
    books(-1.67,.653,1.517,1.16)
    plant(-1.685,.653,1.15,.55)
    const vase = new THREE.LatheGeometry([[0,0],[.071,0],[.094,.039],[.105,.124],[.073,.2],[.041,.225],[.041,.293],[.034,.293],[.034,.241]].map(p=>new THREE.Vector2(...p)),22)
    put(vase,rust,-1.68,.653,2.09)
    for (let i=0;i<4;i++) {
      const p = [-1.68+.04*(i-1.5),1.19+.06*Math.cos(i),2.09+.06*(i-1.5)]
      stick([-1.68,.87,2.09],p,.003,0x93753e)
      put(new THREE.SphereGeometry(1,8,6).scale(.019,.062,.018),0xd6b373,...p,[i*.2,0,-.07*i])
    }
  }

  function bedroom() {
    stowable=true
    const cx=.24, cz=-.37
    ao(cx,0,cz,2.02,2.22,.32)
    for (const dx of [-.76,.76]) for (const dz of [-.93,.93]) {
      cyl(cx+dx,.126,cz+dz,.044,.036,.252,walnut)
      ao(cx+dx,0,cz+dz,.13,.14,.21)
    }
    box(cx,.309,cz,1.76,.118,2.1,oak,.038)
    box(cx,.693,-1.36,1.76,.84,.102,honey,.045)
    box(cx,.783,-1.298,1.645,.55,.102,0xc4aa88,.046)
    for(const i of [-1,0,1])
      box(cx+.414*i,.815,-1.247,.009,.42,.008,0xb39a77,.003)
    box(cx,.463,-.315,1.695,.22,1.987,cream,.087)
    box(cx,.606,-.057,1.748,.146,1.522,0xfffbec,.069,undefined,linen)
    box(cx,.674,-.688,1.75,.073,.226,0xebe4d5,.036,undefined,linen)
    for(const k of [-1,1]){
      pillow(cx+k*.381,.688,-1.018,.735,.446,.246,ivory,[-.967,k*.055,.018])
      pillow(cx+k*.343,.802,-.93,.634,.333,.217,0xf8f4e4,[-.77,k*.025,-k*.034])
    }
    pillow(cx,.805,-.689,.583,.227,.202,0xd68d62,[-.58,0,0])

    // Softly hanging woven throw follows the top and both sides of the mattress.
    const profile=[[-.887,.378],[-.895,.506],[-.891,.62],[-.863,.678],[-.805,.693],
      [-.49,.697],[-.08,.7],[.41,.695],[.798,.693],[.862,.679],[.894,.622],[.901,.505],[.89,.355]]
    const shawl = new THREE.PlaneGeometry(1,1,profile.length-1,38)
    const pos=shawl.attributes.position
    for(let i=0;i<pos.count;i++){
      const [x,y]=profile[i%profile.length],v=Math.floor(i/profile.length)/38
      const wave=.006*Math.cos(v*PI*14+x*.83)+.003*Math.cos(v*PI*25+x)
      pos.setXYZ(i,cx+x+Math.sign(x)*wave,y+wave,.048+v*.474+.004*Math.sin(x*11))
    }
    shawl.computeVertexNormals()
    const fabric=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide})
    put(shawl,0x778d7f,0,0,0,null,fabric)
    for(const side of [-1,1]) for(let i=0;i<14;i++){
      const z=.069+.033*i,x=cx+side*.89
      const y=side<0?.38:.358
      stick([x,y,z],[x+.009*side,y-.059-.011*Math.cos(i*5),z+.007],.005,0xb5c3b0)
    }
    stowable=false
    cabinet(1.514,-.992,.586,.417,.479)
    ao(1.514,0,-.992,.772,.649,.23)
    books(1.393,.479,-.927,.82)
    const x=1.636, z=-1.036
    cyl(x,.498,z,.082,.094,.038,brass)
    cyl(x,.602,z,.021,.024,.171,brass)
    const dome=new THREE.SphereGeometry(.144,24,10,0,2*PI,0,PI/2)
    put(dome,0xffe8bb,x,.65,z,null,shade)
    cyl(x,.645,z,.144,.144,.014,ivory,undefined,28,shade)
    // A slim reading stool at the free end of the bed wall.
    cyl(1.71,.188,.267,.154,.179,.376,0xc78252)
    cyl(1.71,.391,.267,.214,.213,.063,0xe6c196)
    ao(1.71,0,.267,.525,.526,.22)
    plant(1.71,.422,.267,.556)
  }

  function corner() {
    cabinet(1.403,-.749,.578,.409,.453)
    ao(1.409,0,-.752,.66,.49,.19)
    plant(1.269,.453,-.768,.435)
    // Pair of compact hex dumbbells and a coiled exercise mat.
    for (const z of [-.819,-.65]) {
      cyl(1.566,.507,z,.017,.017,.188,0x7c8285,[0,0,PI/2],12)
      for (const x of [1.491,1.641]) {
        cyl(x,.507,z,.061,.061,.055,charcoal,[0,0,PI/2],6)
        cyl(x,.507,z,.023,.023,.058,0x858885,[0,0,PI/2],10)
      }
    }
    for (const [x,z,h,r,c] of [[1.866,-.85,.711,.101,pine],[1.851,-.621,.58,.091,0xb87651]]) {
      ao(x,0,z,r*2.44,r*2.44,.27)
      cyl(x,h/2,z,r,r,h,c)
      for (let j=0;j<4;j++){
        const radius=r-j*.019-.009
        put(new THREE.TorusGeometry(radius,.004,5,20),j===3?espresso:c,x,h+.002,z,[PI/2,0,0])
      }
      cyl(x,h+.002,z,.026,.026,.004,espresso)
      cyl(x,h*.46,z,r+.003,r+.003,.043,0x343c37)
    }
  }
  if(room==='living') living()
  else if(room==='bedroom') bedroom()
  else if(room==='corner') corner()
  else throw new RangeError('Unknown room: '+room)
  for (const [mat, geometries] of batches) {
    const mesh=new THREE.Mesh(mergeGeometries(geometries),mat)
    mesh.name=room+'-furnishings'
    mesh.castShadow=mat!==shade
    mesh.receiveShadow=true
    group.add(mesh)
    geometries.forEach(g=>g.dispose())
  }
  const layers=[...shell.values()]
  // Compile the transparent pass during the first render. Switching material
  // programs halfway through the slide causes a pause on software WebGL.
  for(const mat of layers)mat.transparent=true
  group.userData.reveal = amount => {
    for(const mat of layers){
      mat.opacity=1-.85*amount
    }
  }
  return group
}
