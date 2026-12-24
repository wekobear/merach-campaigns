import {build} from 'esbuild'
import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
// Default build input: the byte-identical copy of the original download kept in _source/. CLI argument still overrides.
const input=process.argv[2] || '_source/MERACH-Small-Space.html'
let html=await readFile(input,'utf8')
const code=(await build({entryPoints:['src/App.jsx'],bundle:true,minify:true,write:false,format:'iife',globalName:'MerachStudio',target:'es2020',jsxFactory:'React.createElement',jsxFragment:'React.Fragment',legalComments:'inline',loader:{'.jpg':'dataurl'}})).outputFiles[0].text
const css=(await Promise.all(['src/space.css','src/app.css'].map(file=>readFile(file,'utf8')))).join('\n')
const licenses=(await Promise.all(['node_modules/three/LICENSE','node_modules/lucide/LICENSE','licenses/blueprint3d-MIT.txt'].map(f=>readFile(f,'utf8')))).join('\n')
html=html.replace('</head>',()=>'<!-- three.js, Lucide, Blueprint3D\n'+licenses+'\nMaterial: https://polyhaven.com/a/wood_floor (CC0) -->\n<style>'+css+'</style></head>')
html=html.replaceAll('children:`已完成 `','children:document.documentElement.lang.startsWith("zh")?"已完成 ":"Completed "')
const first=html.lastIndexOf('function zn(')
if(first<0)throw Error('Unsupported host build')
let body=html.slice(first)
function replace(a,b,n=1){
 if(body.split(a).length!==n+1)throw Error('Unexpected template count: '+a)
 body=body.replaceAll(a,()=>b)
}
function cut(a,b,content=''){
 const i=body.indexOf(a),j=body.indexOf(b,i+1)
 if(i<0||j<=i)throw Error('Unrecognized host component: '+a+' / '+b)
 body=body.slice(0,i)+content+body.slice(j)
}
// Reuse the campaign's React, product catalog and component kit. Eliminate old spatial tools at source.
for(const [a,b] of [['tr','rr'],['Mr','Pr'],['hr','_r'],['Kr','Jr']])cut('function '+a+'(','function '+b+'(')
cut('function or(','var lr=[{key:`Walking`')
cut('function Lr(','var Br=[{key:`Walking`')
for(const zh of [false,true]){
 const [room,question,measure,compare]=zh?['Kr','Hr','Nr','Wr']:['hr','dr','nr','pr']
 cut('(0,N.jsx)('+room+',{selected:o','(0,N.jsx)('+question+',{setModel:a','(0,N.jsx)(PlannerGrid,{onShop:e=>{t(e=>e+1),r("All"),u({title:e.title,ids:e.ids})}}),')
 cut('(0,N.jsx)('+measure+',{model:i','(0,N.jsx)('+compare+',{optimized:')
 cut(',(0,N.jsxs)(R,{surface:`warm`,children:[(0,N.jsxs)(`div`,{className:`ss-preview-heading`',',n===3&&(0,N.jsx)(`div`,{className:`ss-finder-results`',']})')
 // Make the current recommendation actionable directly upon completion.
 const cta=zh?'放进空间试试':'Try in my space'
 const action=zh?'Dr':'Xn'
 const jumper=zh?'xr':'Kn'
 const link='(0,N.jsx)(P,{variant:`outline`,onClick:()=>'+action+'(t.url),children:e==='
 replace(link,'isVisual(t.id)&&e!==`'+(zh?'搭配方案':'Matching set')+'`&&(0,N.jsx)(P,{onClick:()=>chooseProduct(t.id),children:`'+cta+'`}),'+link)
 replace('n?(t(e.id),'+jumper+'(`measure`)):', 'n?chooseProduct(e.id):')
 replace(zh?'detailText:n?`测量空间`':'detailText:n?`Check my space`','detailText:n?`'+cta+'`')
 replace(zh?'{label:`测量空间`,href:`#measure`},':'{label:`Measure your space`,href:`#measure`},','')
 replace(zh?',{label:`English`,href:`?lang=en`}':',{label:`中文`,href:`?lang=zh`}','')
}
replace('let n=!!(e.open&&e.store);return e.image','let n=isVisual(e.id);return e.image',2)
replace('[ot,`measure`,t(`测量空间`,`Check dimensions`)],','')
replace('`按房间选购`','`空间规划`',3)
replace('`Shop by room`','`Room planner`',2)
replace('`Room-by-room ideas`','`Room planner`')
replace('`同尺度对比`,`Same-scale comparison`','`选择器材`,`Pick equipment`')
replace('`核对收纳空间`,`Storage fit check`','`查看户型`,`Explore layouts`')
replace('onClick:()=>n(`fit`),children:t(`帮我选器材`,`Find my fit`)','onClick:()=>n(`rooms`),children:t(`开始空间规划`,`Plan my space`)')
replace('`./assets/bedroom-storage.png`','`./assets/scene-walk-strength.png`')
replace('`将低机身走步机推入床下`,`A walking pad sliding under a bed`','`客厅里的走步机和训练凳`,`A walking pad and a bench by the sofa`')
replace('`小空间，也能拥有完整的家庭健身区。`','`小空间，也能自在运动。`')
replace('`在床边走步，在客厅骑行，在窗边划船。比较器材的展开与收纳尺寸，找到适合你家的那一款。`','`选一件喜欢的器材，先在家里试着摆一摆。`')
replace('`Find a walking pad, folding treadmill, rower or bike that fits your space, both during your workout and after you put it away.`','`Choose your equipment and see where it fits before you bring it home.`')
const end=body.indexOf('var Yr=new URLSearchParams')
if(end<0)throw Error('Unknown bootstrap')
body=body.slice(0,end)+code.replaceAll(/<\/script/gi,'<\\/script')+
 '\nconst isVisual=id=>["R28","P14","T12","W50"].includes(id),chooseProduct=id=>window.dispatchEvent(new CustomEvent("merach-plan",{detail:id}));'+
 'const {App:StudioApp,Grid:PlannerGrid}=MerachStudio.makeApp(l,P,offlineAsset,{en:_r,zh:Jr},{en:Jn,zh:Cr});'+
 '(0,u.createRoot)(document.getElementById("root")).render((0,N.jsx)(StudioApp,{}));'+
 'if(location.hash&&!location.hash.startsWith("#plan-"))requestAnimationFrame(()=>requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:"instant"})));</script></body></html>'
html=html.slice(0,first)+body
const output='MERACH-Small-Space-3D.html'
const js=html.split('<script type="module">')[1].split('</script>')[0]
new Function(js) // Parse the final host script before replacing the last working build.
await writeFile(output,html)
console.log('Built',output,(Buffer.byteLength(html)/1e6).toFixed(2)+' MB')
