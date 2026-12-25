import {build} from 'esbuild'
import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
// Default build input: the byte-identical copy of the original download kept in _source/. CLI argument still overrides.
const input=process.argv[2] || '_source/MERACH-Small-Space.html'
let html=await readFile(input,'utf8')
// Only the product photos and brand assets survive the removal of the gallery.
const match=html.match(/const embeddedFiles=(.*?);const offlineAsset=/s)
if(!match)throw Error('Embedded campaign assets not found')
const files=JSON.parse(match[1])
for(const key of Object.keys(files))if(!/^\.\/assets\/(?:small-space|logo)\//.test(key))delete files[key]
// Retain the kit and its font face, discard the old page-specific styles.
const legacy=html.indexOf('.ss-page{'),styleEnd=html.indexOf('</style>')
if(legacy<0||legacy>styleEnd)throw Error('Unsupported host styles')
html=(html.slice(0,legacy)+html.slice(styleEnd)).replace(/--font-sans:[^;}]+/g,'--font-sans:"Merach Inter", "Inter", sans-serif')
html=html.replace(match[1],()=>JSON.stringify(files))
html=html.replace('</head>',()=>'<link rel="icon" href="'+files['./assets/logo/logo-emblem.svg']+'"></head>')
const code=(await build({entryPoints:['src/App.jsx'],bundle:true,minify:true,charset:'utf8',write:false,format:'iife',globalName:'MerachStudio',target:'es2020',jsxFactory:'React.createElement',jsxFragment:'React.Fragment',legalComments:'inline',loader:{'.jpg':'dataurl'}})).outputFiles[0].text
const css=(await Promise.all(['src/app.css','src/campaign.css','src/space.css'].map(file=>readFile(file,'utf8')))).join('\n')
const licenses=(await Promise.all(['node_modules/three/LICENSE','node_modules/lucide/LICENSE','licenses/blueprint3d-MIT.txt'].map(f=>readFile(f,'utf8')))).join('\n')
html=html.replace('</head>',()=>'<!-- three.js, Lucide, Blueprint3D\n'+licenses+'\nMaterial: https://polyhaven.com/a/wood_floor (CC0) -->\n<style>'+css+'</style></head>')
// Keep the original React runtime, MERACH component library and bilingual data.
// Extract declarations only. The campaign and all its state live in readable JSX.
const first=html.lastIndexOf('function zn(')
if(first<0)throw Error('Unsupported host build')
const host=html.slice(first)
function data(start,end){
 const i=host.indexOf(start),j=host.indexOf(end,i+1)
 if(i<0||j<=i||host.lastIndexOf(start)!==i)throw Error('Unrecognized catalog declaration: '+start)
 return host.slice(i,j)
}
const declarations=[
 data('var Un=', 'function $n('),data('var ar=', 'function or('),
 data('var vr=', 'function Ar('),data('var Ir=', 'function Lr(')
].join('\n')
html=html.slice(0,first)+declarations+'\n'+code.replaceAll(/<\/script/gi,'<\\/script')+`
const {App:StudioApp}=MerachStudio.makeApp(l,{Button:P,Collapse:Sn},offlineAsset,{
 en:{products:Jn,faq:Qn,apartment:ar,label:value=>value},
 zh:{products:Cr,faq:kr,apartment:Ir,label:Tr}
});
(0,u.createRoot)(document.getElementById("root")).render((0,N.jsx)(StudioApp,{}));
if(location.hash&&!location.hash.startsWith("#plan-"))requestAnimationFrame(()=>requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:"instant"})));
</script></body></html>`
const output='MERACH-Small-Space-3D.html'
const js=html.split('<script type="module">')[1].split('</script>')[0]
new Function(js) // Parse the final host script before replacing the last working build.
await writeFile(output,html)
console.log('Built',output,(Buffer.byteLength(html)/1e6).toFixed(2)+' MB')
