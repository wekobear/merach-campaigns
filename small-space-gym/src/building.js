import * as T from 'three'
import oakFile from '../assets/oak.jpg'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

function texture(draw,n=256){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=n
 draw(canvas.getContext('2d'),n)
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace
 return t
}
// Layered haze seen through the glazing, with a stable skyline on each elevation.
export function windowView(seed){
 return texture((c,n)=>{
  const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
  const sky=c.createLinearGradient(0,0,0,n)
  sky.addColorStop(0,'#c7dfef');sky.addColorStop(.51,'#fffdf3');sky.addColorStop(1,'#d6ddc9')
  c.fillStyle=sky;c.fillRect(0,0,n,n)
  c.filter='blur(3px)'
  for(let row=0;row<2;row++){
   for(let x=-12;x<n;){
    const w=16+rand()*35,y=(.35+row*.18+rand()*.28)*n
    c.fillStyle=row?'#c6cfd0':'#dce3e4';c.fillRect(x,y,w,n-y)
    c.fillStyle='#ffffffac';c.fillRect(x,y,4,n-y)
    for(let j=x+8;j<x+w-3;j+=8)for(let k=y+6;k<n;k+=11)
     c.fillRect(j,k,4,6)
    x+=w+rand()*7
   }
  }
  c.filter='blur(5px)'
  for(const color of ['#cbd6b7','#b2c4a3','#96aa90','#d6debd']){
   c.fillStyle=color
   for(let k=0;k<29;k++){
    const x=rand()*n
    c.beginPath();c.arc(x,n*(.74+rand()*.36)-Math.cos(x*.034)*18,6+rand()*19,0,Math.PI*2);c.fill()
   }
  }
  c.filter='none'
  const glow=c.createRadialGradient(49,88,0,49,88,210)
  glow.addColorStop(0,'#fffcedbc');glow.addColorStop(1,'#ffffff0c')
  c.fillStyle=glow;c.fillRect(0,0,n,n)
 })
}
export function curtains(group,m,width,sill){
 const cloth=new T.PlaneGeometry(1,1,40,8)
 const pos=cloth.attributes.position
 for(let i=0;i<pos.count;i++){
  const u=pos.getX(i)+.5,v=.5-pos.getY(i)
  const fold=Math.sin(8*Math.PI*u+v*.64+Math.sin(u*13)*.25)
  pos.setXYZ(i,(u-.5)*(.195+.058*v),2.334-v*(2.334-sill-.036)+fold*v*.006,.041+fold*(.012+.007*v))
 }
 cloth.computeVertexNormals()
 const linen=new T.MeshStandardMaterial({color:0xf7f1e5,roughness:.95,side:T.DoubleSide})
 for(const side of [-1,1]){
  const panel=new T.Mesh(cloth,linen)
  panel.position.x=m+side*(width/2-.032);panel.receiveShadow=true;group.add(panel)
 }
}
export function shade(w,d,opacity=.35){
 const map=texture((c,n)=>{
  const g=c.createRadialGradient(n/2,n/2,n*.14,n/2,n/2,n/2)
  g.addColorStop(0,'#291c12');g.addColorStop(.64,'rgba(41,28,18,.44)');g.addColorStop(1,'rgba(41,28,18,0)')
  c.fillStyle=g;c.fillRect(0,0,n,n)
 },64)
 const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map,opacity,transparent:true,depthWrite:false}))
 m.rotation.x=-Math.PI/2;return m
}
export function building(p,request){
 const root=new T.Group(),{w,d}=p,H=2.56,garage=p.id==='garage'
 const wall=0xe6e2dc,porcelain=0xf4f3ed,trim=0xf5f3ee,coal=0x393c3b,wood=0x967050
 const batches=new Map()
 function box(group,c,x,y,z,a,b,h){
  const geo=new T.BoxGeometry(a,b,h).translate(x,y,z)
  const colors=new Float32Array(geo.attributes.position.count*3), col=new T.Color(c)
  for(let i=0;i<colors.length;i+=3)col.toArray(colors,i)
  geo.setAttribute('color',new T.BufferAttribute(colors,3))
  if(!batches.has(group))batches.set(group,[])
  batches.get(group).push(geo)
 }
 const oak=new T.TextureLoader().load(oakFile,request)
 oak.colorSpace=T.SRGBColorSpace;oak.wrapS=oak.wrapT=T.RepeatWrapping
 oak.center.set(.5,.5);oak.rotation=Math.PI/2;oak.repeat.set(d/2.7,w/2.7);oak.anisotropy=8
 const ground=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshStandardMaterial(garage?{color:0x9b9fa2,roughness:.92}:{map:oak,roughness:.62,bumpMap:oak,bumpScale:.0007,color:new T.Color(1.72,1.77,1.86),emissive:0x513d28,emissiveIntensity:.44}))
 ground.receiveShadow=true;ground.position.set(w/2,0,d/2);ground.rotation.x=-Math.PI/2;root.add(ground)
 box(root,0xc5c3bc,w/2,-.1005,d/2,w+.25,.195,d+.25)
 box(root,0x666765,w/2,-.21,d/2,w+.2,.035,d+.2)
 const fade=texture((c,n)=>{const g=c.createLinearGradient(0,0,0,n);g.addColorStop(0,'#1c1710');g.addColorStop(.32,'rgba(30,19,8,.23)');g.addColorStop(1,'rgba(30,19,8,0)');c.fillStyle=g;c.fillRect(0,0,n,n)},32)
 const edges=[],colliders=[]
 function ao(parent,x,z,len){
  const sh=new T.Mesh(new T.PlaneGeometry(len,.48),new T.MeshBasicMaterial({map:fade,depthWrite:false,transparent:true,opacity:.32}))
  sh.rotation.x=-Math.PI/2;sh.position.set(x,.003,z+.24);parent.add(sh)
 }
 for(let i=0;i<4;i++){
  const edge=new T.Group(),length=i%2?d:w
  const [x,z]=[[0,0],[w,0],[w,d],[0,d]][i]
  edge.position.set(x,0,z);edge.rotation.y=-i*Math.PI/2;root.add(edge)
  const high=new T.Group(),low=new T.Group()
  edge.add(high,low);edges.push([high,low])
  const cut=p.windows.filter(v=>v[0]===i).map(([,s,a])=>[i===2||i===3?length-s-a:s,a,'window'])
  if(i===2)cut.push(garage?[.52,length-1.04,'garage']:[length-p.entry-.91,.91,'door'])
  let cursor=-.06
  function solid(start,end){
   const a=end-start;if(a<=0)return
   const mid=start+a/2
   box(high,wall,mid,H/2,-.065,a,H,.13)
   box(high,trim,mid,.057,.008,a,.114,.023)
   box(high,trim,mid,H,-.065,a,.03,.146)
   box(low,0xb0aeaa,mid,.043,-.065,a,.086,.13)
  }
  cut.sort((a,b)=>a[0]-b[0])
  for(const [s,a,kind] of cut){
   solid(cursor,s)
   const m=s+a/2
   if(kind==='window'){
    const sill=garage?1.35:.58
    box(high,wall,m,sill/2,-.065,a,sill,.13)
    box(high,wall,m,2.41,-.065,a,.3,.13)
    box(high,trim,m,sill,-.04,a+.08,.045,.21)
    box(low,0x8da3a7,m,.04,-.06,a,.022,.07)
    const n=Math.max(2,Math.round(a/.83))
    const glass=new T.Mesh(new T.PlaneGeometry(a,2.26-sill),new T.MeshBasicMaterial({map:windowView(Math.round(193*m)+i),toneMapped:false,side:T.DoubleSide}))
    glass.position.set(m,(sill+2.26)/2,-.09);high.add(glass)
    for(let j=0;j<=n;j++)box(high,coal,s+a*j/n,(sill+2.26)/2,-.055,.034,2.26-sill,.06)
    for(const y of [sill+.03,1.89,2.24])box(high,coal,m,y,-.055,a,.035,.063)
    box(high,trim,m,.057,.008,a,.114,.023)
    if(!garage){
     box(high,0x827769,m,2.343,.037,a+.28,.024,.028)
     for(const xx of [s-.08,s+a+.08])box(high,0x827769,xx,2.343,.018,.024,.023,.048)
     curtains(high,m,a,sill)
    }
   }else{
    box(high,wall,m,2.38,-.065,a,.36,.13)
    box(high,kind==='door'?wood:0x969797,m,1.09,-.07,a,2.18,.062)
    for(const xx of [s,s+a])box(high,trim,xx,1.13,-.01,.076,2.26,.056)
    if(kind==='door')box(high,coal,s+.085,1.02,-.003,.14,.04,.08)
    else for(let j=0;j<5;j++)box(high,0x767979,m,j*.44,-.03,a,.016,.018)
   }
   cursor=s+a
  }
  solid(cursor,length+.06);ao(edge,length/2,0,length)
  if(i===1&&!garage){
   const cx=length-.79
   if(cut.every(([s,a])=>cx-.42>s+a||cx+.42<s)){
    box(high,wood,cx,1.68,.021,.78,.97,.044)
    box(high,trim,cx,1.68,.044,.744,.934,.004)
    const print=texture((c,n)=>{
     c.fillStyle='#e1d8c7';c.fillRect(0,0,n,n)
     c.fillStyle='#c77c58';c.beginPath();c.arc(164,77,43,0,Math.PI*2);c.fill()
     c.fillStyle='#968b74';c.beginPath();c.moveTo(0,101);c.bezierCurveTo(112,91,95,193,n,154);c.lineTo(n,n);c.lineTo(0,n);c.fill()
     c.fillStyle='#475c54';c.beginPath();c.moveTo(0,203);c.bezierCurveTo(137,218,143,112,n,132);c.lineTo(n,n);c.lineTo(0,n);c.fill()
    },256)
    const art=new T.Mesh(new T.PlaneGeometry(.62,.79),new T.MeshStandardMaterial({map:print}))
    art.position.set(cx,1.68,.047);high.add(art)
   }
  }
 }
 const partitions=new T.Group();root.add(partitions)
 for(const [x,z,a,b] of p.walls){
  box(partitions,0xe3ded5,(x+a)/2,.63,(b+z)/2,a-x+.12,1.26,b-z+.12)
  box(partitions,trim,(x+a)/2,1.265,(b+z)/2,a-x+.123,.018,b-z+.123)
  box(partitions,trim,(x+a)/2,.058,(b+z)/2,a-x+.144,.116,b-z+.144)
 }
 if(p.bath){
  const [x,z,a,b]=p.bath
  box(root,0xb4b4ad,x+a/2,.005,z+b/2,a,.01,b)
  const bath=(c,u,y,v,l,h,t)=>box(root,c,x+u,y,z+v,l,h,t)
  bath(porcelain,0.475,.27,b/2,.81,.52,1.59)
  bath(0xcaccc9,0.475,.537,b/2,.68,.017,1.41)
  bath(0xdee3e2,0.475,.547,b/2,.57,.016,1.29)
  bath(coal,0.475,.567,b/2-.625,.15,.03,.038)
  bath(wood,a-.50,.39,.335,.74,.76,.56);bath(porcelain,a-.50,.79,.335,.79,.055,.59)
  bath(0xb9bdbb,a-.50,.822,.34,.52,.025,.34);bath(coal,a-.50,.906,.11,.032,.17,.032)
  bath(porcelain,1.15,.216,1.22,.394,.424,.59);bath(porcelain,1.15,.62,1.01,.398,.42,.17)
 }
 if(p.kitchen){
  const [x,z,a]=p.kitchen
  box(root,0x645c50,x+a/2,.055,z+.3,a-.08,.11,.53)
  const n=Math.round(a/.59)
  for(let j=0;j<n;j++){
   const mid=x+(j+.5)*a/n
   box(root,0x9c8165,mid,.49,z+.31,a/n-.009,.8,.606)
   box(root,coal,mid,.815,z+.629,.18,.017,.03)
   box(root,0xe1dcd1,mid,1.91,z+.181,a/n-.009,.73,.35)
  }
  box(root,0xeae9e4,x+a/2,.922,z+.326,a+.013,.065,.652)
  box(root,0x626a6d,x+.43,.96,z+.341,.492,.017,.361)
  box(root,0x90989a,x+.43,.97,z+.341,.43,.012,.305)
  box(root,coal,x+.43,1.075,z+.103,.026,.237,.026)
  box(root,coal,x+.43,1.2,z+.188,.026,.026,.191)
  box(root,coal,x+a-.443,.96,z+.334,.6,.016,.46)
  for(let i=0;i<4;i++){
   const ring=new T.Mesh(new T.RingGeometry(.074,.079,24),new T.MeshBasicMaterial({color:0x9e9e9e}))
   ring.rotation.x=-Math.PI/2;ring.position.set(x+a-.58+i%2*.27,.971,z+.231+Math.floor(i/2)*.21);root.add(ring)
  }
 }
 for(const [parent,parts] of batches){
  const mesh=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.73}))
  mesh.receiveShadow=true;mesh.castShadow=parent!==root
  parent.add(mesh);parts.forEach(g=>g.dispose())
 }
 return {root,setAngle(yaw,flat){
  edges.forEach(([high,low],i)=>{high.visible=!flat&&Math.cos(yaw+i*Math.PI/2)>.04;low.visible=!high.visible})
  partitions.scale.y=flat?1:.78
 }}
}
