import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const file=new URL('./MERACH-Small-Space-3D.html',import.meta.url)
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://127.0.0.1').pathname;
 if(!['/','/MERACH-Small-Space-3D.html','/index.html'].includes(path)){res.writeHead(404).end();return;}
 try{const doc=await readFile(file);res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store'});res.end(doc)}catch{res.writeHead(503).end('Build first')}
})
server.listen(process.env.PORT||4267,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port))
