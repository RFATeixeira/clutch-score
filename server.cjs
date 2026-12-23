const http=require('http'),fs=require('fs'),{WebSocketServer}=require('ws'),crypto=require('crypto')
const paths=require('node:path')
const bundled=typeof BUNDLED_SERVER!=='undefined'&&BUNDLED_SERVER
const development=!bundled&&process.argv.includes('--dev')
const envFile=paths.join(__dirname,'.env')
if(fs.existsSync(envFile))process.loadEnvFile(envFile)
const production=!development&&(bundled||process.env.NODE_ENV==='production'||!!process.env.PORT&& !process.env.HOST)
const sim=require('./sim.cjs'),key=process.env.ADMIN_KEY||(production?null:crypto.randomBytes(12).toString('hex'))
const {verifyFirebaseIdToken}=require('./firebase-token.cjs')
const firebaseProjectId=process.env.FIREBASE_PROJECT_ID||'clutch-score'
const firebaseTestCertsUrl=process.env.NODE_ENV==='test'?process.env.FIREBASE_TEST_CERTS_URL:undefined
const port=Number(process.env.PORT||3080)
const host=process.env.HOST||(production?'0.0.0.0':'127.0.0.1')
const frontendOrigin=process.env.FRONTEND_ORIGIN?new URL(process.env.FRONTEND_ORIGIN).origin:null
const roomRounds=[5,10,13,16]
const dataDir=paths.resolve(__dirname,process.env.DATA_DIR||(production?'data':'.'))
const arenaPath=i=>paths.join(dataDir,'arena'+i+'.json')
const maps=sim.names.map((_,i)=>i!==3&&fs.existsSync(arenaPath(i))?JSON.parse(fs.readFileSync(arenaPath(i))):sim.arena(i))
const webAssetsRoot=paths.resolve(__dirname,bundled?'site/web-assets':'dist/site/web-assets')
let dev
const pages=new Map()
const allowed=['/index.html','/editor.js','/game.css','/config.js']
if(!development)for(const file of allowed)pages.set(file,fs.readFileSync(paths.join(__dirname,file)))
const manifest=paths.join(__dirname,'data','assets-locais','assets.json')
const localAssets=!bundled&&fs.existsSync(manifest)?JSON.parse(fs.readFileSync(manifest,'utf8')):{}
const hostOrigin=req=>(req.socket.encrypted?'https://':'http://')+(req.headers.host||'')
const allowedOrigin=req=>{
 const origin=req.headers.origin
 if(!origin)return false
 if(frontendOrigin)return origin===frontendOrigin
 return origin===hostOrigin(req)
}
function setCors(req,res){
 if(!allowedOrigin(req))return false
 res.setHeader('Access-Control-Allow-Origin',req.headers.origin)
 res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS')
 res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type')
 res.setHeader('Vary','Origin')
 return true
}
const server=http.createServer((req,res)=>{
 const cors=setCors(req,res)
 const end=(status,msg,type='text/plain')=>{res.writeHead(status,{'Content-Type':type+';charset=utf-8','Cache-Control':'no-store'});res.end(msg)}
 let path=req.url.split('?')[0]
 if(req.method==='OPTIONS')return cors?end(204,''):end(403,'Origin not allowed.')
 if(path.startsWith('/web-assets/')){
   let relative
   try{relative=decodeURIComponent(path.slice('/web-assets/'.length))}catch{return end(404,'')}
   const file=paths.resolve(webAssetsRoot,relative),inside=paths.relative(webAssetsRoot,file)
   if(!inside||inside==='..'||inside.startsWith('..'+paths.sep)||paths.isAbsolute(inside))return end(404,'')
   let stat
   try{stat=fs.statSync(file)}catch{return end(404,'')}
   if(!stat.isFile())return end(404,'')
   const type=({
     '.glb':'model/gltf-binary','.svg':'image/svg+xml','.json':'application/json',
     '.png':'image/png','.vpcf':'text/plain','.wav':'audio/wav','.mp3':'audio/mpeg'
   })[paths.extname(file).toLowerCase()]
   if(!type)return end(404,'')
   res.writeHead(200,{'Content-Type':type,'Cache-Control':'public, max-age=3600','X-Content-Type-Options':'nosniff'})
   fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res)
   return
 }
 // Local preview only. Never expose the private asset folder on LAN or in dist.
 if(!bundled && ['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)
    && /^(localhost|127[.]0[.]0[.]1)(:\d+)?$/.test(req.headers.host||'')
    && (Object.hasOwn(localAssets,req.url)||/^\/(weapon_arms|(?:weapon_knife|idle1|draw2?|light_miss[12]|lookat0[123])_(bayonet|butterfly|karambit))\.glb$/.test(req.url))){
   const name=paths.basename(req.url),knife=name.split('_').pop().split('.')[0]
   const folder=name.startsWith('weapon_')?'':'hands/animation/anims/viewmodel/knife/knife_'+knife
   const cached=process.env.LOCALAPPDATA&&req.url.startsWith('/local/')&&name.endsWith('.glb')&&paths.basename(name)===name&&paths.join(process.env.LOCALAPPDATA,'ClutchScore','visual',name)
   const file=cached&&fs.existsSync(cached)?cached:req.url.startsWith('/local/')?paths.join(__dirname,'data','assets-locais','arena',localAssets[req.url]):paths.join(__dirname,'data','assets-locais',folder,name)
   if(!fs.existsSync(file))return end(404,'')
   res.writeHead(200,{'Content-Type':name.endsWith('.json')?'application/json':name.endsWith('.png')?'image/png':name.endsWith('.vpcf')?'text/plain':name.endsWith('.mp3')?'audio/mpeg':name.endsWith('.wav')?'audio/wav':name.endsWith('.svg')?'image/svg+xml':'model/gltf-binary','Cross-Origin-Resource-Policy':'same-origin'})
   fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res)
   return
 }
 if(path==='/healthz')return end(200,'{"ok":true}','application/json')
 if(dev&&req.url==='/__revision')return end(200,dev.revision())
 if(path==='/arenas')return end(200,JSON.stringify(maps),'application/json')
 if(req.method==='POST'){
 if(!key||req.headers.authorization!=='Bearer '+key)return end(403,'Acesso negado.')
 if(path==='/admin')return end(200,'OK')
 if(!/^\/arena\/[012]$/.test(path))return end(404,'')
 let i=Number(path.at(-1)),body=''
 req.on('data',c=>{body+=c;if(body.length>500000)req.destroy()})
 req.on('end',()=>{try{
 let a=JSON.parse(body)
 if(!Array.isArray(a)||a.length>1500||a.some(b=>!['Parede','Caixa','Bloco','Respawn','Barril','Palmeira'].includes(b.t)||!['Areia','Ocre','Cal','Tijolo','Madeira','Oliva','Azul','Pedra'].includes(b.m)||['x','y','z','w','h','d'].some(k=>!Number.isFinite(b[k])||Math.abs(b[k])>200||('whd'.includes(k)&&b[k]<=0))))throw Error('Mapa inválido')
 sim.game(a);fs.mkdirSync(dataDir,{recursive:true});fs.writeFileSync(arenaPath(i)+'.tmp',JSON.stringify(a));fs.renameSync(arenaPath(i)+'.tmp',arenaPath(i));maps[i]=a;end(200,'Arena publicada.')
 }catch(e){end(400,e.message)}});return
 }
 if(path==='/')path='/index.html'
 if(!allowed.includes(path))return end(404,'')
 let content
 try{content=dev?dev.asset(path):pages.get(path)}catch{return end(503,'Recarregue em instantes.')}
 res.writeHead(200,{'Content-Type':({'html':'text/html','js':'text/javascript','css':'text/css'})[path.split('.').pop()]+';charset=utf-8','Cache-Control':'no-store'})
 res.end(content)
})
const rooms=new Map(),ws=new WebSocketServer({server,maxPayload:2048})
function send(s,o){
 if(s.bufferedAmount>1024*1024)return s.terminate()
 if(s.readyState===1)s.send(JSON.stringify(o))
}
// Keep waiting rooms alive across proxies and clean up disconnected players.
setInterval(()=>{
 for(const client of ws.clients){
   if(client.alive===false){client.terminate();continue}
   client.alive=false
   if(client.readyState===1)client.ping()
 }
},25000).unref()
ws.on('connection',(s,req)=>{
 s.on('error',()=>s.terminate())
 s.on('pong',()=>{s.alive=true})
 const origin=req.headers.origin
 if(frontendOrigin?origin!==frontendOrigin:!['http://'+req.headers.host,'https://'+req.headers.host].includes(origin))return s.close()
 let room,id,period=0,messages=0,authPending=false
 s.on('message',async raw=>{
 const now=Date.now()
 if(now-period>=1000){period=now;messages=0}
 if(++messages>180)return s.close(1008,'Rate limit')
 let c;try{c=JSON.parse(raw)}catch{return}
 if(!c||typeof c!=='object')return
 if(room&&Number.isFinite(c.ping))return send(s,{pong:c.ping})
 if(!room){
 if(authPending){send(s,{error:'Aguarde a validação da sessão.'});return}
 let user
 if(c.token!==undefined){
   if(typeof c.token!=='string'||!c.token){send(s,{error:'Sessão inválida. Entre novamente com Steam.'});return}
   authPending=true
   try{user=await verifyFirebaseIdToken(c.token,firebaseProjectId,firebaseTestCertsUrl)}
   catch(error){
     console.warn('Firebase token verification unavailable:',error.message)
     send(s,{error:'A autenticação está temporariamente indisponível.'})
     return
   }finally{authPending=false}
   if(s.readyState!==1)return
   if(!user){send(s,{error:'Sessão inválida. Entre novamente com Steam.'});return}
 }
 if(c.create){
 if(!user){send(s,{error:'Entre com Steam para criar uma sala.'});return}
 if(![0,1,2,3].includes(c.map)){send(s,{error:'Arena inválida.'});return}
 if(!roomRounds.includes(c.rounds)){send(s,{error:'Escolha 5, 10, 13 ou 16 rounds.'});return}
 let code;do{code=crypto.randomBytes(3).toString('hex').toUpperCase()}while(rooms.has(code))
 room={code,map:c.map,rounds:c.rounds,users:[user.steamId],sockets:[s],inputs:[{},{}]};id=0;rooms.set(code,room);send(s,{code,rounds:room.rounds})
 }else if(typeof c.join==='string'){
 room=rooms.get(c.join)
 if(!room||room.sockets.length!==1||user&&room.users[0]===user.steamId){room=null;send(s,{error:'Sala inexistente, cheia ou sua própria sala.'});return}
 id=1;room.sockets.push(s)
 room.users.push(user?.steamId??null)
 const map=maps[room.map],g=room.g=sim.game(map,false,room.rounds)
 room.sockets.forEach((client,i)=>send(client,{start:true,i,map,index:room.map,rounds:room.rounds}))
 // Windows timers can wake late. Account for elapsed time, keeping 60 Hz steps.
 let n=0,last=performance.now(),pending=0
 room.timer=setInterval(()=>{
 const now=performance.now()
 pending=Math.min(6,pending+(now-last)*.06)
 last=now
 while(pending>=1){
 pending--
 g.waiting=!room.inputs.every(c=>c.ready)
 if(!g.waiting&&!g.over)sim.step(g,room.inputs,1/60)
 for(const input of room.inputs){
   input.consumed=true;input.secondary=input.drop=input.use=false;input.gun=null
   input.fire=input.holdFire
   input.reload=false
 }
 if(++n%2)continue
 const {blocks,starts,...snap}=g
 room.sockets.forEach(client=>send(client,{snap}));g.events=[]

 }
 },8)
 }else send(s,{error:'Ação de sala inválida.'})
 }else if(room.g&&Number.isFinite(c.yaw)&&Number.isFinite(c.pitch)){
 if(![c.f,c.r,c.pitch,c.yaw].every(Number.isFinite)||Math.abs(c.pitch)>1.6||Math.abs(c.yaw)>1e7)return
 const previous=room.inputs[id]
 room.inputs[id]={blade:[0,1,2].includes(c.blade)?c.blade:0,inspect:Number.isFinite(c.inspect)?Math.max(0,Math.min(2.25,c.inspect)):0,ready:!!c.ready,yaw:c.yaw,pitch:c.pitch,r:Math.sign(Number(c.r)||0),f:Math.sign(Number(c.f)||0),fire:!!c.fire||!!previous.fire&&!previous.consumed,reload:!!c.reload||!!previous.reload&&!previous.consumed,holdFire:!!c.fire,secondary:!!c.secondary||!!previous.secondary,duck:!!c.duck,jump:!!c.jump,slow:!!c.slow,zoom:!!c.zoom,gun:Number.isInteger(c.gun)?c.gun:previous.gun,drop:!!c.drop||previous.drop,use:!!c.use||previous.use}
 }
 })
 s.on('close',()=>{if(!room||rooms.get(room.code)!==room)return
 const disconnected=room.sockets.indexOf(s),other=room.sockets.find(client=>client!==s)
 if(room.g&&!room.g.over&&room.users.length===2&&disconnected>=0){
   room.g.score[1-disconnected]++
   room.g.winner=1-disconnected
   room.g.over=true;room.g.forfeit=true;room.g.wait=0
   const {blocks,starts,...snap}=room.g
   if(other)send(other,{snap,forfeit:true})
 }
 rooms.delete(room.code);clearInterval(room.timer)
 if(other){send(other,{left:true});other.close()}
 })
})
async function start(){
 if(development)dev=await require('./dev.cjs')()
 server.listen(port,host,()=>{
   console.log('Clutch Score http://'+(host==='0.0.0.0'?'127.0.0.1':host)+':'+server.address().port)
   if(!key)console.log('Editor desativado. Configure ADMIN_KEY para habilitar.')
   else if(!production&&!process.env.ADMIN_KEY)console.log('Chave do editor: '+key)
   if(process.argv.includes('--open'))require('child_process').execFile('explorer.exe',['http://127.0.0.1:'+port])
 })
}
start().catch(err=>{console.error(err);process.exit(1)})






