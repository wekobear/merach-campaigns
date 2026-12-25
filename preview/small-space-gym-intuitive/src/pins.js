// Input and output rectangles are in CSS pixels relative to the canvas.
// Search the nearest edges of all occupied rectangles, including earlier pins.
// Keep the whole touch target clear, even when its anchor is off the canvas.
export function fitPin(anchor,w,h,width,height,occupied) {
  const pad=6
  const xs=[anchor.x-w/2,pad,width-w-pad],ys=[anchor.y-h-32,anchor.y+28,pad,height-h-pad]
  for(const r of occupied){
    xs.push(r.x-w-pad,r.x+r.w+pad)
    ys.push(r.y-h-pad,r.y+r.h+pad)
  }
  let best,score=Infinity
  for(const x of xs)for(const y of ys){
    if(x<pad||x+w>width-pad||y<pad||y+h>height-pad)continue
    if(occupied.some(r=>x+w+pad>r.x&&x<r.x+r.w+pad&&y+h+pad>r.y&&y<r.y+r.h+pad))continue
    const dx=x+w/2-anchor.x,dy=y+h/2-anchor.y
    const distance=Math.hypot(dx,dy)
    const cost=Math.abs(distance-h/2-32)+Math.abs(dx)*.32+(dy>0?18:0)+(distance<h/2+12?100:0)
    if(cost<score){score=cost;best={x,y,w,h}}
  }
  return best
}
