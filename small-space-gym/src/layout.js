// Poses are in metres in an illustrative room, never exercise clearances.
const alongBed = Math.PI/2
export const stations = {
  living:{P14:[.38,1.21,-.16], W50:[0,-.64,0], T12:[0,-.64,0], R28:[0,-.52,0]},
  bedroom:{W50:[-1.29,-.37,alongBed], P14:[-1.32,-.06,alongBed], T12:[-1.34,-.08,alongBed], R28:[-1.32,0,alongBed]},
  corner:{R28:[-.39,.11,0], P14:[-.39,.11,0], W50:[-.39,.11,0], T12:[-.39,.11,0]}
}
export const folded = {
  living:{P14:[-1.12,1.45,alongBed],W50:[0,-2,0],T12:[-1.32,-.64,0],R28:[-1.36,-.61,0]},
  bedroom:{W50:[.24,-.37,alongBed],P14:[-1.75,-.42,alongBed],T12:[-1.58,-.85,alongBed],R28:[-1.78,-.92,alongBed]},
  corner:{R28:[-1.62,-.41,0],P14:[-1.12,-.58,0],W50:[-1.08,-.55,0],T12:[-1.56,-.52,0]}
}
export const defaultRoom = {P14:'living',T12:'living',W50:'bedroom',R28:'corner'}
export const widths={W50:[1.275,.564],T12:[1.39954,.70104],R28:[1.845,.44],P14:[1.25,.51]}
const bounds={bedroom:[-2.11,-.706,-1.3,1.33],living:[-1.75,1.78,-1.27,2.43],corner:[-2.1,2.04,-.98,1.04]}
const furniture={living:[[-1.96,-1.35,.78,2.6]],corner:[[1.04,2.2,-1.12,-.45]],bedroom:[]}
export function footprint(id,[x,z,a]){
 const [w,d]=widths[id],c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a)),dx=(w*c+d*s)/2,dz=(w*s+d*c)/2
 return [x-dx,x+dx,z-dz,z+dz]
}
export function canPlace(room,id,pose){
 const [x1,x2,z1,z2]=footprint(id,pose)
 const [l,r,b,f]=bounds[room]
 if(x1<l||x2>r||z1<b||z2>f)return false
 return !furniture[room].some(([l,r,b,f])=>x2>l-.03&&x1<r+.03&&z2>b-.03&&z1<f+.03)
}
