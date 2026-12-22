const http=require('http'),fs=require('fs'),esbuild=require('esbuild')
process.env.HOST='127.0.0.1'
process.env.PORT='3197'
require('./server.cjs')
const js=esbuild.buildSync({entryPoints:['lab.js'],bundle:true,write:false}).outputFiles[0].contents
const catalog=JSON.parse(fs.readFileSync('ASSET_REGISTRY.json')).records.filter(a=>a.url.endsWith('.glb'))
const server=http.createServer((req,res)=>{
 if(req.headers.host!=='127.0.0.1:3196'){res.writeHead(403);return res.end()}
 if(req.url==='/'){res.setHeader('Content-Type','text/html;charset=utf-8');return res.end(fs.readFileSync('lab.html'))}
 if(req.url==='/lab.js'){res.setHeader('Content-Type','application/javascript');return res.end(js)}
 if(req.url==='/catalog')return res.end(JSON.stringify(catalog))
 if(!catalog.some(a=>a.url===req.url)){res.writeHead(404);return res.end()}
 http.get('http://127.0.0.1:3197'+req.url,r=>{res.writeHead(r.statusCode,r.headers);r.pipe(res)}).on('error',()=>{res.writeHead(503);res.end()})
})
server.listen(3196,'127.0.0.1',()=>console.log('http://127.0.0.1:3196'))
