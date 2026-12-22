const {spawn}=require('node:child_process')
const {once}=require('node:events')
const fs=require('node:fs')
const path=require('node:path')
const os=require('node:os')
const assert=require('node:assert/strict')
const WebSocket=require('ws')
const {startFirebaseCertServer}=require('./firebase-test-auth.cjs')
const onlineAssets=require('./online-assets.cjs')
const root=fs.mkdtempSync(path.join(os.tmpdir(),'clutch-release-'))
const origin='https://arena.example.test'
const files=['server.cjs','editor.js','index.html','game.css','config.js','package.json']
for(const file of files)fs.copyFileSync(path.join(__dirname,'dist',file),path.join(root,file))
const site=path.join(__dirname,'dist','site')
assert.deepEqual(fs.readdirSync(site).sort(),['CANNON-LICENSE.txt','THREE-LICENSE.txt','config.js','editor.js','game.css','index.html','web-assets'])
function listFiles(directory,prefix=''){
 return fs.readdirSync(directory,{withFileTypes:true}).flatMap(entry=>{
   const relative=path.posix.join(prefix,entry.name)
   return entry.isDirectory()?listFiles(path.join(directory,entry.name),relative):[relative]
 })
}
assert.deepEqual(
 listFiles(path.join(site,'web-assets')).sort(),
 onlineAssets.map(asset=>asset.slice(1)).sort()
)
fs.mkdirSync(path.join(root,'site'),{recursive:true})
fs.cpSync(path.join(site,'web-assets'),path.join(root,'site','web-assets'),{recursive:true})
for(const name of ['server.cjs','sim.cjs','.env','assets-locais','offline-models.js'])
 assert(!fs.readdirSync(site).includes(name))
async function run(){
 const certs=await startFirebaseCertServer()
 const proc=spawn(process.execPath,['server.cjs'],{
   cwd:root,env:{...process.env,NODE_ENV:'test',NODE_PATH:'',HOST:'127.0.0.1',PORT:'0',FRONTEND_ORIGIN:origin,FIREBASE_TEST_CERTS_URL:certs.url,ADMIN_KEY:'',DATA_DIR:'data'},
   stdio:['ignore','pipe','inherit']
 })
 const timeout=setTimeout(()=>proc.kill(),12000)
 try{
   const [line]=await once(proc.stdout,'data')
   const url=line.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0]
   assert.equal((await fetch(url+'/healthz')).status,200)
   assert.equal((await fetch(url+'/arenas')).status,200)
   const cors=await fetch(url+'/arenas',{headers:{Origin:origin}})
   assert.equal(cors.headers.get('access-control-allow-origin'),origin)
   const icon=await fetch(url+'/web-assets/local/ak47.svg')
   assert.equal(icon.status,200)
   assert.match(icon.headers.get('content-type'),/image\/svg\+xml/)
   assert((await icon.text()).includes('<svg'))
   assert.equal((await fetch(url+'/web-assets/local/not-bundled.svg')).status,404)
   const preflight=await fetch(url+'/auth/steam/start',{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'GET'}})
   assert.equal(preflight.status,204)
   assert.equal((await fetch(url+'/auth/steam/start')).status,404)
   assert.equal((await fetch(url+'/auth/steam/callback')).status,404)
   assert.equal((await fetch(url+'/admin',{method:'POST',headers:{Authorization:'Bearer null'}})).status,403)
   for(const name of ['server.cjs','__revision','.env','sim.cjs'])assert.equal((await fetch(url+'/'+name)).status,404)
   const html=await (await fetch(url)).text()
   assert(!html.includes('__revision'))
   assert(html.includes('editor.js'))
   // Simulate a reverse proxy preserving the public host and HTTPS origin.
   const options={origin,headers:{host:new URL(origin).host}}
   const host=new WebSocket(url.replace('http:','ws:'),options)
   await once(host,'open')
   host.send(JSON.stringify({create:true,map:0,rounds:16,token:certs.createToken('76561198000000011')}))
   const {code}=JSON.parse((await once(host,'message'))[0])
   assert(code)
   const guest=new WebSocket(url.replace('http:','ws:'),options)
   await once(guest,'open')
   const starts=Promise.all([once(host,'message'),once(guest,'message')])
   guest.send(JSON.stringify({join:code,token:certs.createToken('76561198000000012')}))
   for(const [msg] of await starts){const room=JSON.parse(msg);assert(room.start);assert.equal(room.rounds,16)}
   host.close();guest.close()
   console.log('Site enxuto com '+onlineAssets.length+' assets allowlistados, Firebase ID token e origem HTTPS OK')
 }finally{
   clearTimeout(timeout)
   proc.kill()
   await once(proc,'exit')
   await certs.close()
 }
}
run().finally(()=>{
 fs.rmSync(path.join(root,'site'),{recursive:true,force:true})
 for(const file of files)fs.unlinkSync(path.join(root,file))
 fs.rmdirSync(root)
})
