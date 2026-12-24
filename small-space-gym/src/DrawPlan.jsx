import {sizes} from './plans.js'

// Coordinates in metres, with +z running down the sheet.
export function drawPlan(React,p,empty=false) {
  const {w,d}=p, garage=p.id==='garage'
  const ink='#424848', fine='#737570', chalk='#fcfbf7', oak='#c5a382', linen='#d7cec0'
  const pen=Math.max(w/412,.017)
  const rect=(x,y,width,height,fill,rx=0,stroke=fine)=>
    <rect x={x} y={y} width={width} height={height} fill={fill} rx={rx} stroke={stroke}/>
  const path=(data,stroke=fine,width=pen,fill='none')=>
    <path d={data} fill={fill} stroke={stroke} strokeWidth={width}/>
  const ring=(x,y,r,fill,stroke=fine)=><circle cx={x} cy={y} r={r} stroke={stroke} fill={fill}/>
  const many=(n,draw)=>Array.from({length:n},(_,i)=><g key={i}>{draw(i)}</g>)

  function symbol(type) {
    const [width,depth]=sizes[type], x=-width/2,z=-depth/2
    switch(type) {
      case 'bed':return <g>
        {rect(x,z,width,depth,oak,.038)}
        {rect(x+.045,z+.102,width-.09,depth-.148,chalk,.085)}
        {many(2,i=>rect(-.697+.726*i,-.869,.66,.36,'#ffffff',.075))}
        {rect(x+.035,-.418,width-.07,1.423,'#e7dfd0',.048)}
        {path('M-.767 -.245H.767 M-.73 -.407l.18 .15', '#b9ad9e')}
        {rect(x+.032,.428,width-.064,.35,'#a4a89c',.028,'#888e83')}
        {path('M-.77 .51H.77 M-.77 .706H.77','#e6e6da',pen*.85)}
      </g>
      case 'sofa':return <g>
        {rect(x,z,width,depth,linen,.095)}
        {many(2,i=>rect(-.911+.917*i,-.207,.906,.61,'#e8e0d4',.053))}
        {rect(-.921,-.404,1.842,.215,'#ddd4c7',.055)}
        {many(2,i=><g transform={`translate(${i?1:-1} 0)`}>
          {rect(-.074,-.369,.148,.782,'#dfd6c8',.054)}
          <g transform={`translate(${i?-.279:.279} .006) rotate(${i?-27:19})`}>
            {rect(-.156,-.157,.312,.312,i?'#bea081':'#a4a99b',.042)}
          </g>
        </g>)}
      </g>
      case 'desk':return <g>
        {rect(x,z,width,depth,'#d8bc9c',.02)}
        {rect(-.254,-.183,.407,.264,'#dddeda',.025)}
        {path('M-.233 -.156h.366 M-.223 -.082h.349 M-.223 -.021h.349',fine,pen*1.35)}
        <g transform="rotate(-12)">{rect(.32,-.097,.21,.289,chalk,.019)}</g>
      </g>
      case 'chair':return <g>
        {rect(x+.034,z+.053,width-.068,depth-.072,'#8e928c',.104)}
        {path('M-.29 .104v-.275Q-.29 -.28 -.167 -.28H.167Q.29 -.28 .29 -.17v.274',ink,.049)}
      </g>
      case 'console':return <g>
        {rect(x,z,width,depth,oak,.012)}
        {path('M-.82 .137H.82 M-.275 .137v.068 M.275 .137v.068')}
        {rect(-.238,-.144,.476,.184,'#82766b',.015)}
        {rect(-.709,-.1,1.418,.068,ink,.018,ink)}
      </g>
      case 'table':return <g>
        {rect(x,z,width,depth,'#dbbe9e',.28)}
        <g transform="rotate(14)">{rect(-.346,-.108,.227,.193,chalk,.012)}</g>
        {ring(.181,.011,.107,'#937962')}
        {ring(.181,.011,.076,'#c3a683')}
      </g>
      case 'tree':return <g>
        {ring(0,0,.156,'#937c63')}
        {many(9,i=><ellipse transform={`rotate(${i*137})`} cx={0} cy={-.123} rx={.074} ry={i%3===0 ? .155 : .121} fill={['#7d8f71','#94a284','#657e61'][i%3]} stroke="#6b8064" strokeWidth={pen*.54}/>)}
        {ring(0,0,.048,'#b8c3a2','none')}
      </g>
      case 'lamp':return <g>{ring(0,0,.209,'#fff8e8')}{ring(0,0,.145,'none','#b8a991')}{ring(0,0,.04,ink)}</g>
    }
  }

  function counter([x,y,length]) {
    const hob=length-.443
    return <g transform={`translate(${x} ${y})`}>
      {rect(0,0,length,.65,'#ded5c6')}
      {path(`M0 .572H${length} M.792 0V.65 M${length-.783} 0V.65`,'#a99f91')}
      {rect(.184,.16,.492,.361,chalk,.043)}
      {path('M.43 .087v.185',ink,pen*1.8)}
      {ring(.43,.341,.024,fine)}
      {rect(hob-.3,.105,.6,.46,'#676c6d',.024)}
      {many(4,i=>ring(hob+(i%2 ? .135 : -.135),i>=2 ? .441 : .231,i===2 ? .088 : .068,'none',chalk))}
    </g>
  }
  function bath([x,y,a,b]) {
    return <g transform={`translate(${x} ${y})`}>
      {rect(0,0,a,b,'#dde2e1',0,'none')}
      {many(4,i=>path(`M${a*(i+1)/5} 0v${b} M0 ${b*(i+1)/5}h${a}`,'#c4cbcb',pen*.68))}
      {rect(.07,b/2-.795,.81,1.59,chalk,.04)}
      {rect(.135,b/2-.705,.68,1.41,'#edf4f5',.167,'#abb9bf')}
      {ring(.475,b/2-.467,.039,'#c6cbca')}
      {path(`M.398 ${b/2-.664}h.154`,fine,.04)}
      {rect(a-.895,.047,.79,.59,'#e6d6be',.016)}
      {rect(a-.76,.17,.52,.34,'white',.083)}
      {path(`M${a-.5} .114v.173`,fine,pen*1.75)}
      <g transform="translate(1.155 .919)">
        {rect(-.177,.094,.354,.504,'white',.172)}
        {rect(-.111,.208,.222,.316,'#f0f4f3',.108,'#bfc7ca')}
        {rect(-.201,0,.402,.165,chalk,.027)}
      </g>
    </g>
  }
  function windowPane([side,at,len]){
    const x=side===1?w:side===3?0:at, y=side===2?d:side===0?0:at
    const panes=Math.max(2,Math.round(len/.83))
    return <g transform={`translate(${x} ${y}) rotate(${side%2?90:0})`}>
      {rect(0,-.086,len,.172,'#c8e3ee',0,'#7b929b')}
      {path(`M0 0H${len}`,'#8db0bf',pen*.77)}
      {many(panes+1,i=>path(`M${len*i/panes} -.085v.17`,ink,pen*1.55))}
    </g>
  }
  function door(x,y,length,vertical=false,reverse=false,left=false){
    return <g transform={`translate(${x} ${y}) rotate(${vertical?90:0}) translate(${reverse?length:0} 0) scale(${reverse?-1:1} ${left?-1:1})`}>
      {path(`M0 ${-length} A${length} ${length} 0 0 1 ${length} 0`,'#8c8a82',pen*.79)}
      {path(`M0 0v${-length}`,ink,.046)}
    </g>
  }
  // A gap between two collinear wall segments represents the door opening.
  const doors=[]
  for(const [x,y,x1,y1] of p.walls){
    const vertical=x===x1
    const next=p.walls.find(([u,v,s,t])=>vertical ?
      u===s && u===x && v-y1>.66 && v-y1<1.05 :
      v===t && v===y && u-x1>.66 && u-x1<1.05)
    if(!next)continue
    const opening=vertical?next[1]-y1:next[0]-x1
    const bathroom = p.bath && x1 <= p.bath[0]+p.bath[2]+.1 && y1 >= p.bath[1]
    if(bathroom) {
      doors.push(<g transform={`translate(${x1} ${y1}) rotate(${vertical?90:0})`}>
        {path(`M0 -.018H${opening} M0 .027H${opening*.38}`,fine,pen*1.15)}
      </g>)
    } else doors.push(door(x1,y1,opening,vertical,!vertical,vertical&&x<w*.56))
  }
  const pad=.23, entry=garage ? .52 : p.entry, entrance=garage ? w-1.04 : .91
  return <svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="100%" height="100%"
      viewBox={`${-pad} ${-pad} ${w+2*pad} ${d+2*pad}`} preserveAspectRatio="xMidYMid meet"
      fill="none" strokeWidth={pen} strokeLinejoin="round">
    {rect(.048,.078,w,d,'#00000019',0,'none')}
    {rect(0,0,w,d,garage?'#e5e6e4':'#f5f0e7',0,'none')}
    {garage ? <g>
      {path(`M${w/2} 0v${d} M0 ${d/2}h${w}`,'#c7cccb')}
      {many(2,i=><rect x={.486+i*w/2} y={.905} width={w/2-.972} height={d-1.43}
        stroke="#fdfdfa" rx=".045" strokeWidth=".049" strokeDasharray=".32 .13"/>)}
    </g> : <g>
      {many(Math.floor(d/.27),i=>path(`M0 ${.27*(i+1)}h${w}`,'#e8e0d4',pen*.54))}
    </g>}
    {p.bath && bath(p.bath)}
    {p.kitchen && counter(p.kitchen)}
    {!empty && p.furniture.map(([type,x,z,n=0],i)=><g key={i} transform={`translate(${x} ${z}) rotate(${-90*n})`}>{symbol(type)}</g>)}
    <g strokeLinecap="square">
      {many(p.walls.length,i=>path('M'+p.walls[i].join(' '),ink,.12))}
      {path(`M${entry-.072} ${d}H0V0H${w}V${d}H${entry+entrance+.072}`,ink,.144)}
    </g>
    {garage ? <g>
      {rect(entry,d-.083,entrance,.166,'#cccfcf',0,ink)}
      {many(6,i=>path(`M${entry+(i+1)*entrance/7} ${d-.081}v.162`))}
    </g> : door(entry,d,entrance)}
    {many(doors.length,i=>doors[i])}
    {many(p.windows.length,i=>windowPane(p.windows[i]))}
  </svg>
}
