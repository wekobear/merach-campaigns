import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const sizes = {
  sofa: [2.16, .92], bed: [1.65, 2.1], desk: [1.32, .66], chair: [.61, .61],
  table: [1.1, .57], tree: [.56, .56], console: [1.7, .42], lamp: [.43, .43]
}
const {sin, cos, PI, abs, max} = Math
const V = (x,y,z) => new T.Vector3(x,y,z)
const walnut=0x855338, dark=0x503528, bronze=0x9c7d50, iron=0x302e2a
const flax=0xd8c8b2, linen=0xf1eee5, bone=0xe8dfcf, graphite=0x414547
const twoPi=PI*2
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))

// Periodic walnut fibres and linen weave. Byte fields are shared, not GPU resources.
const fields = {}
function materialMap(kind) {
  const n=kind==='oak'?256:128
  if(!fields[kind]) {
    const pixels=new Uint8Array(4*n*n)
    let state=49
    const noise=()=>((state=state*16807%2147483647)/2147483647)-.5
    for(let i=0;i<n*n;i++) {
      const x=i%n,y=(i/n)|0,u=x*twoPi/n,v=y*twoPi/n
      const grain=v + .023*sin(2*u+.6*cos(v*3)) + .016*sin(13*v+u)
      let texel
      if (kind==='oak') {
        texel=219+11*sin(grain*41)+8*sin(grain*19)+12*sin(grain*6)+9*sin(grain*67+u)+noise()*16
      } else if (kind==='stone') {
        const vein=v*6+1.3*sin(u+v)+.31*sin(5*u+8*v)
        texel=235+6*sin(vein)+5*cos(vein*4)+noise()*14-(noise()>.475?42:0)
      } else {
        texel=235+noise()*24+((x%3===0)===((y%3)===0)?9:-12)
      }
      const c=clamp(texel,0,255)
      pixels.set([c,c,c,255],4*i)
    }
    fields[kind]=pixels
  }
  const map=new T.DataTexture(fields[kind],n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.needsUpdate=true
  return map
}

// Thin floor contact shadows retain the footprint of the selectable object.
function contact(width,depth,round) {
  const n=64, data=new Uint8Array(4*n*n)
  for(let i=0;i<n*n;i++) {
    const u=(i%n+.5)/n*2-1,v=((i/n|0)+.5)/n*2-1
    const p=round?2:6
    const alpha=max(0,1-u**p-v**p)
    data.set([255,255,255,Math.round(91*alpha*alpha)],4*i)
  }
  const texture=new T.DataTexture(data,n,n)
  texture.magFilter=texture.minFilter=T.LinearFilter
  texture.needsUpdate=true
  const mesh=new T.Mesh(new T.PlaneGeometry(width,depth),new T.MeshBasicMaterial({
    map:texture, color:0x382819, transparent:true, depthWrite:false
  }))
  mesh.rotation.x=-PI/2
  mesh.position.y=.0024
  mesh.name='soft-contact'
  mesh.raycast=()=>{}
  return mesh
}

/** Build one independently disposable item, centred on the floor in metres and facing +Z. */
export function makeInterior(type) {
  if(!Object.hasOwn(sizes,type)) throw new RangeError('Unknown furniture type '+type)
  const [w,d]=sizes[type]
  const group=new T.Group()
  group.name='interior-'+type
  const batches=new Map()
  function add(raw,tint,x=0,y=0,z=0,kind='matte',rotation) {
    const g=raw.index ? raw.toNonIndexed() : raw
    if(rotation?.isQuaternion) g.applyQuaternion(rotation)
    else if(rotation) g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rotation)))
    g.translate(x,y,z)
    const {position:p,normal:n,uv}=g.attributes
    const colors=new Float32Array(p.count*3), c=new T.Color(tint)
    for(let i=0;i<p.count;i++){
      // World-scaled projections preserve grain density across drawers and rails.
      const top=abs(n.getY(i))>.55, front=abs(n.getZ(i))>.55
      let a=(front||top)?p.getX(i):p.getZ(i),b=top?p.getZ(i):p.getY(i)
      if(kind==='oak') uv.setXY(i,a*.88,b*1.37)
      if(kind==='stone') uv.setXY(i,a*1.1,b*1.82)
      if(kind==='fabric') uv.setXY(i,a*3.2,b*3.2)
      // Broad gradation in dark display glass keeps the two faces legible without an environment map.
      const gain=kind==='glass' ? 1.2+.54*sin(4*p.getY(i)+3*p.getX(i)) : 1
      colors[i*3]=c.r*gain; colors[i*3+1]=c.g*gain; colors[i*3+2]=c.b*gain
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3))
    if(!batches.has(kind)) batches.set(kind,[])
    batches.get(kind).push(g)
  }
  function box(x,y,z,sx,sy,sz,c,r=0,kind,rot){
    add(r ? new RoundedBoxGeometry(sx,sy,sz,r>.025?3:1,r) : new T.BoxGeometry(sx,sy,sz),c,x,y,z,kind,rot)
  }
  function cylinder(x,y,z,a,b,h,c,kind,segments=32,rot) {
    add(new T.CylinderGeometry(a,b,h,segments),c,x,y,z,kind,rot)
  }
  function rod(from,to,r,c,kind='metal',endRadius=r) {
    const start=V(...from), end=V(...to), center=start.clone().lerp(end,.5)
    const length=start.distanceTo(end)
    const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),end.sub(start).normalize())
    cylinder(center.x,center.y,center.z,endRadius,r,length,c,kind,10,q)
  }
  function piping(points,r,c,loop=false,segments=36) {
    const curve=new T.CatmullRomCurve3(points.map(pt=>V(...pt)),loop)
    add(new T.TubeGeometry(curve,segments,r,5,loop),c)
  }
  function lathe(x,y,z,points,c,kind) {
    add(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),36),c,x,y,z,kind)
  }
  function patch(cols,rows,fn,c,mat) {
    const g=new T.PlaneGeometry(1,1,cols,rows)
    const p=g.attributes.position
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const v=fn(i/cols,j/rows)
      p.setXYZ(j*(cols+1)+i,...v)
    }
    g.computeVertexNormals()
    add(g,c,0,0,0,mat)
  }

  function pillow(x,y,z,W,H,D,c,tilt,yaw=0,roll=0) {
    // Sewn perimeter with a loose centre. Seam gathers fade toward the centre.
    const rot=new T.Euler(tilt,yaw,roll)
    function inflate(u,v,t) {
      const s=max(0,(1-u*u)*(1-v*v))
      const crease=.018*Math.cos(u*20+v*2)*abs(v)**5+.008*Math.sin(v*14+u)*abs(u)**6
      const edge=(1-s)*(.012*sin(10*v+u)+.008*cos(u*9-2*v))
      const p=V(u*W*.5*(.953+.047*v*v),v*H*.5*(.951+.049*u*u),D*(t*(.003+.50*s**.52+crease*s**.25)+edge))
      return p.applyEuler(rot).add(V(x,y,z)).toArray()
    }
    for(const side of [1,-1])
      patch(20,16,(u,v)=>inflate((2*u-1)*side,1-2*v,side),c,'fabric')
    const path=[]
    for(let i=0;i<4;i++)for(let j=0;j<9;j++){
      const a=j*2/9-1
      const [u,v]=[[a,1],[1,-a],[-a,-1],[-1,a]][i]
      path.push(inflate(u,v,0))
    }
    piping(path,.0034,c,true,68)
  }

  function books(x,y,z,scale=1) {
    for(let i=0;i<2;i++){
      const yaw=i===0?.04:-.124
      const r=[0,yaw,0],c=i===0?0x4d4b43:0xb79b77
      const a=.27*scale,b=.192*scale,h=.031*scale,Y=y+h*(i+.5)
      box(x,Y,z,a*.967,h*.84,b*.985,bone,0,'matte',r)
      for(const s of [-1,1]) box(x,Y+s*h*.469,z,a,h*.095,b,c,.001,'matte',r)
      box(x+b*.49*sin(yaw),Y,z+b*.49*cos(yaw),a,h,b*.039,c,.001,'matte',r)
    }
  }

  function sofa() {
    for(const x of [-.98,.98])for(const z of [-.369,.369])
      cylinder(x,.102,z,.036,.024,.204,dark,'oak',12)
    box(0,.229,0,2.11,.068,.884,walnut,.015,'oak')
    box(0,.287,.003,2.157,.092,.905,0xbba990,.024,'fabric')
    box(0,.568,-.362,2.16,.56,.196,flax,.047,'fabric')
    for(const k of [-1,1]) {
      box(k*.994,.483,.041,.172,.421,.838,flax,.042,'fabric')
      box(k*.455,.393,.068,.899,.17,.772,0xe1d3bf,.056,'fabric')
      box(k*.455,.676,-.246,.901,.491,.22,0xdccfbd,.083,'fabric',[-.163,0,0])
      // Welt cords follow the seam at the face of each seat.
      const cx=k*.455
      piping([[cx-.448,.421,.371],[cx-.438,.421,.428],[cx-.394,.421,.454],[cx-.34,.421,.454],[cx,.421,.454],[cx+.34,.421,.454],[cx+.394,.421,.454],[cx+.438,.421,.428],[cx+.448,.421,.371]],.0025,0xb8a78f)
    }
    pillow(-.685,.67,.027,.426,.418,.202,0x424c48,-.30,.28,.135)
    pillow(-.404,.606,.126,.412,.248,.185,0xb77c52,-.26,.19,-.062)
    pillow(.67,.682,.003,.429,.437,.244,0xbfa98d,-.34,-.26,-.192)
    pillow(.51,.602,.148,.418,.263,.164,0xeee5d5,-.36,-.193,.055)
  }

  function bed() {
    for(const x of [-.706,.706]) for(const z of [-.876,.897])
      box(x,.12,z,.079,.24,.077,dark,.008,'oak')
    box(0,.264,0,1.65,.113,2.10,walnut,.025,'oak')
    box(0,.68,-.991,1.65,.96,.118,walnut,.026,'oak')
    for(const x of [-.397,.397])box(x,.799,-.911,.787,.645,.078,0xb6a58f,.024,'fabric')
    box(0,.418,.061,1.57,.223,1.911,bone,.082,'fabric')
    // A soft duvet with separate cross-bed drape and a turned-down hem.
    function cover(a,b,throwRug) {
      const u=a*2-1, slope=max(0,abs(u)-.88)/.12
      const x=.862*(u-.086*Math.sign(u)*slope**1.75)
      const hem=max(0,b-.89)/.11
      const fold=sin(17*u+4*b)*.006+sin(36*u+3*b)*.004+cos(8*u-b*2)*.009
      const z=throwRug ? .39+.49*b+.026*sin(3*u+1.5):-.527+b*1.555-.092*hem*hem
      const y=(throwRug ? .681:.626)+fold-(throwRug ? .262:.198)*slope*slope
        + (throwRug ? .011*cos(36*b+u):.009*sin(b*16-u*3)-.179*hem**2)
      return [x*(throwRug?1.032:1),y,z]
    }
    box(0,.548,.247,1.553,.115,1.496,linen,.054,'fabric')
    patch(58,36,(a,b)=>cover(a,b,false),linen,'fabric')
    box(0,.637,-.421,1.556,.083,.198,0xe6dece,.04,'fabric',[-.045,0,0])
    patch(54,30,(a,b)=>cover(a,b,true),0x666a63,'fabric')
    for (const b of [.071,.094,.91,.936])
      piping(Array.from({length:37},(_,i)=>cover(i/36,b,true)),.0037,0xbdb6a4,false,48)
    for (const k of [-1,1]){
      pillow(k*.368,.714,-.738,.718,.465,.241,linen,-.64,.046*k,.015*k)
      pillow(k*.362,.719,-.557,.661,.368,.19,0xe7ddcb,-.65,.034*k,-.046*k)
    }
    pillow(.019,.756,-.329,.601,.24,.193,0x9d7051,-.341,0,-.042)
  }

  function desk() {
    // Walnut writing desk, shadow gap and fine steel sled feet.
    box(0,.737,0,w,.043,d,walnut,.011,'oak')
    box(0,.706,0,1.26,.022,.597,dark,.005,'oak')
    for(const x of [-.581,.581]){
      for(const z of [-.257,.257])
        box(x,.36,z,.031,.704,.033,iron,.004,'metal')
      box(x,.014,0,.031,.028,.546,iron,.004,'metal')
      box(x,.66,0,.031,.048,.54,iron,.004,'metal')
    }
    box(0,.428,-.25,1.16,.044,.031,iron,.003,'metal')
    box(.357,.645,.009,.398,.119,.58,dark,.006,'oak')
    box(.357,.645,.302,.389,.111,.02,walnut,.006,'oak')
    box(.357,.654,.32,.135,.013,.017,bronze,.003,'metal')
    box(-.112,.762,.041,.665,.006,.405,0x645143,.003,'matte')
    // Open aluminium notebook computer with hinge, keys and trackpad.
    const x=-.119
    box(x,.774,.015,.344,.018,.239,0x949795,.009,'metal')
    box(x,.785,.076,.133,.002,.083,0x7e8485,.001,'metal')
    box(x,.785,-.036,.317,.003,.111,0x252628,.001)
    for(let i=0;i<5;i++)
      box(x,.787,-.078+i*.02,.31,.001,.0015,0x686a6a)
    for(let i=0;i<14;i++)
      box(x-.14+i*.021,.787,-.037,.0015,.001,.103,0x676968)
    const angle=-.264
    box(x,.894,-.135,.348,.228,.009,0x676b6b,.004,'metal',[angle,0,0])
    box(x,.897,-.129,.337,.214,.003,0x1d292e,.001,'glass',[angle,0,0])
    books(.408,.759,-.061)
    cylinder(-.521,.815,-.14,.043,.041,.112,0x564235,'matte')
    cylinder(-.521,.872,-.14,.038,.038,.002,0x231c17,'matte')
    for(let i=0;i<5;i++) {
      rod([-.535+.005*i,.83,-.133],[-.565+i*.019,.925+.014*sin(i*2),-.151+.023*cos(i)],.004,
        i%2?0x363331:0xcca472,'matte')
    }
  }

  function chair() {
    // Upholstered task chair with a bent shell around the lower back.
    cylinder(0,.246,0,.035,.043,.363,iron,'metal')
    cylinder(0,.358,0,.026,.026,.116,0xa69d88,'metal')
    for(let i=0;i<5;i++) {
      const a=i*twoPi/5,s=sin(a),c=cos(a),extension=i===0 ? .008 : 0
      rod([0,.104,0],[s*.257,.066,c*.257+extension],.024,iron,'metal',.013)
      cylinder(s*.257,.052,c*.257+extension,.009,.009,.032,bronze,'metal')
      cylinder(s*.26,.037,c*.26+extension,.037,.037,.04,iron,'matte',20,[0,a,PI/2])
    }
    box(0,.429,.003,.466,.052,.438,0x312e2a,.026)
    box(0,.476,.034,.507,.109,.47,graphite,.062,'fabric')
    for(const k of [-1,1]){
      box(k*.266,.551,.01,.04,.264,.052,dark,.019,'oak')
      box(k*.266,.68,.004,.078,.04,.414,walnut,.018,'oak')
    }
    const back=(u,v,thickness)=>{
      const a=u*2-1
      return [(.29-.017*v-.018*a*a)*a,.975-v*.506-.034*a**4,
        -.26+.083*a*a+.111*v+thickness]
    }
    for(const h of [-.045,.033]) patch(22,8,(u,v)=>back(u,v,h-.008*sin(v*PI)),h<0?walnut:graphite,h<0?'oak':'fabric')
    for(const k of [0,1]){
      patch(25,3,(a,b)=>back(a,k,-.045+.078*b),walnut,'oak')
      patch(3,16,(a,b)=>back(k,b,-.045+.078*a-.008*sin(b*PI)),walnut,'oak')
    }
    piping(Array.from({length:28},(_,i)=>back(i/27,.033,.034)),.0023,0x696d6b)
  }

  function table() {
    // Race-track coffee table. The stone top and bevel share a continuous silhouette.
    const edge=new T.Shape()
    const radius=.285, offset=.265
    edge.moveTo(-offset,-radius)
    edge.lineTo(offset,-radius)
    edge.absarc(offset,0,radius,-PI/2,PI/2,false)
    edge.lineTo(-offset,radius)
    edge.absarc(-offset,0,radius,PI/2,3*PI/2,false)
    const slab=new T.ExtrudeGeometry(edge,{depth:.028,bevelThickness:.005,bevelSize:.005,bevelSegments:2,curveSegments:22})
    slab.computeBoundingBox()
    const size=slab.boundingBox.getSize(V(0,0,0))
    slab.scale(w/size.x,d/size.y,1)
    add(slab,0xd5c4ac,0,.354,0,'stone',[-PI/2,0,0])
    for(const x of [-.291,.291]){
      cylinder(x,.1745,0,.153,.166,.349,dark,'oak',36)
      for(let i=0;i<38;i++){
        const a=twoPi*i/38
        rod([x+.166*sin(a),.014,.166*cos(a)],[x+.153*sin(a),.341,.153*cos(a)],.0105,walnut,'oak')
      }
    }
    books(-.198,.387,-.026,1.12)
    lathe(.199,.387,-.028,[[0,0],[.067,0],[.07,.016],[.109,.037],[.132,.064],[.129,.071],
      [.12,.071],[.096,.046],[.052,.028],[0,.023]],0x6a5241,'stone')
    cylinder(.132,.414,.152,.039,.041,.054,bone,'stone')
    cylinder(.132,.442,.152,.034,.034,.002,0x59311d)
    add(new T.TorusGeometry(.022,.005,6,18),bone,.172,.418,.152,'stone')
  }

  function tree() {
    lathe(0,0,0,[[0,0],[.128,0],[.146,.012],[.173,.29],[.175,.311],[.169,.324],[.154,.323],[.15,.27]],
      0xc3b8a2,'stone')
    cylinder(0,.284,0,.153,.153,.016,0x46382c,'matte')
    // Several woody stems with curved lanceolate leaves in alternating pairs.
    const trunk=new T.CatmullRomCurve3([V(0,.238,0),V(.032,.608,.015),V(-.026,1.01,.032),V(.028,1.345,-.031),V(.012,1.644,0)])
    add(new T.TubeGeometry(trunk,36,.014,8,false),0x60452e)
    for(let i=0;i<16;i++) {
      const a=i*2.399, y=.608+i*.058, length=.14+.026*cos(i*4.5)-max(0,i-11)*.017
      const start=trunk.getPointAt((y-.238)/1.406)
      const end=V(length*sin(a),y+.157+.043*cos(i*6.1),length*cos(a))
      rod(start.toArray(),end.toArray(),.007,0x6b5436,'oak',.003)
      for(let j=0;j<9;j++) {
        const base=start.clone().lerp(end,.26+.09*j)
        const theta=a+(j%2?1.17:-.96)+.37*cos(i*3+j), c=cos(theta), s=sin(theta)
        const reach=.124+.025*sin(j*3+i)
        const tint=[0x6a7a46,0x53643d,0x4e6030,0x384f33,0x698050][(i+j)%5]
        patch(3,5,(u,v)=>{
          const b=(u*2-1), r=reach*v, side=b*sin(v*PI)**.92*.035
          return [base.x+r*s+c*side,base.y+.036*sin(v*PI)+v*(.028+.032*cos(i*7+j))-.009*b*b*sin(v*PI),
            base.z+r*c-s*side]
        },tint,'foliage')
      }
    }
  }

  function consoleUnit() {
    box(0,.063,0,1.54,.126,.318,0x3c3026,.009,'oak')
    box(0,.283,-.014,w,.369,.392,dark,.009,'oak')
    box(0,.476,0,w,.041,d,walnut,.008,'oak')
    for(const sign of [-1,1]) {
      box(sign*.562,.285,.191,.55,.323,.021,0x643f29,.003,'oak')
      for(let i=0;i<26;i++)
        box(sign*(.302+.0207*i),.287,.201,.014,.312,.016,walnut,.002,'oak')
    }
    box(0,.284,.183,.562,.315,.029,0x211f1c)
    box(0,.284,.199,.564,.018,.019,walnut,.003,'oak')
    for(let i=0;i<2;i++) {
      box(0,.196+i*.153,.199,.425,.081,.021,graphite,.004,'metal')
      cylinder(.154,.197+i*.153,.2097,.017,.017,.0006,iron,'metal',18,[PI/2,0,0])
      box(-.173,.2+i*.153,.2097,.034,.004,.0006,0x918054)
    }
    box(0,.507,-.061,.527,.019,.209,iron,.006,'metal')
    box(0,.594,-.08,.122,.16,.044,iron,.003,'metal')
    box(0,.995,-.081,1.407,.806,.042,0x292a29,.008,'metal')
    box(0,.996,-.059,1.386,.781,.004,0x1a2023,.001,'glass')
    box(0,.6,-.056,.045,.003,.002,bronze)
    // A low soundbar under the display.
    box(0,.533,.112,.878,.073,.101,0x333333,.021,'fabric')
    books(-.641,.497,.063,.835)
    lathe(.688,.497,.098,[[0,0],[.067,0],[.079,.089],[.041,.146],[.036,.223],[.03,.224],[.028,.193]],
      0xb0a08f,'stone')
  }

  function lamp() {
    cylinder(0,.016,0,.149,.156,.032,0x5a554d,'stone',40)
    cylinder(0,.038,0,.059,.064,.016,bronze,'metal',26)
    cylinder(0,.761,0,.011,.014,1.44,iron,'metal',20)
    cylinder(0,1.357,0,.019,.022,.126,bronze,'metal',18)
    cylinder(0,1.496,0,.207,.215,.324,0xe9ddc1,'glow',56)
    for (const [y,r] of [[1.336,.213],[1.656,.205]]) {
      add(new T.TorusGeometry(r,.002,6,56),0xc9baa0,0,y,0,'matte',[PI/2,0,0])
    }
    cylinder(0,1.671,0,.013,.014,.026,bronze,'metal',16)
  }

  const makers={sofa,bed,chair,desk,table,tree,console:consoleUnit,lamp}
  makers[type]()
  if(type==='tree'){
    // Match the editable canopy footprint, independent of the shadow plane.
    const canopy = batches.get('foliage')
    const bounds = new T.Box3()
    for (const g of canopy) {
      g.computeBoundingBox()
      bounds.union(g.boundingBox)
    }
    const halfX=w/2, halfZ=d/2
    // Keep attachment points fixed. Stretch only the outermost tips.
    const stretch=(value,current,target)=>value+Math.sign(value)*(target-current)*max(0,(abs(value)-.18)/(current-.18))
    for (const g of canopy) {
      const p=g.attributes.position
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),z=p.getZ(i)
        const dx=x>0?bounds.max.x:-bounds.min.x,dz=z>0?bounds.max.z:-bounds.min.z
        p.setX(i,stretch(x,dx,halfX))
        p.setZ(i,stretch(z,dz,halfZ))
      }
    }
  }
  const params={
    matte:{roughness:.76},
    metal:{roughness:.33,metalness:.57},
    glass:{roughness:.14,metalness:.26},
    stone:{roughness:.53,side:T.DoubleSide},
    oak:{roughness:.53,side:T.DoubleSide},
    fabric:{roughness:.94,side:T.DoubleSide},
    foliage:{roughness:.68,side:T.DoubleSide},
    glow:{roughness:.88,emissive:0xffce8a,emissiveIntensity:.42}
  }
  for(const [kind,parts] of batches) {
    const mat=new T.MeshStandardMaterial({vertexColors:true,...params[kind]})
    if(kind==='oak'||kind==='fabric'||kind==='glow'||kind==='stone') {
      const map=materialMap(kind==='glow'?'fabric':kind)
      mat.map=map
      mat.bumpMap=map
      mat.bumpScale=kind==='oak' ? .00039:.00057
    }
    const merged=mergeGeometries(parts)
    const mesh=new T.Mesh(merged,mat)
    mesh.name=type+'-'+kind
    mesh.castShadow=kind!=='glow'
    mesh.receiveShadow=true
    group.add(mesh)
    parts.forEach(g=>g.dispose())
  }
  group.add(contact(w,d,type==='lamp'||type==='tree'))
  return group
}
