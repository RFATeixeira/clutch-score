const assert=require('node:assert/strict'),WS=require('ws'),{once}=require('events')
const port=3193
const proc=require('child_process').spawn(process.execPath,['server.cjs'],{windowsHide:true,env:{...process.env,HOST:'127.0.0.1',PORT:String(port)}})
const clients=[]
function next(ws,accept){
 return new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>{ws.off('message',check);reject(Error('WS timeout '+String(accept)))},20000)
   function check(raw){
     const m=JSON.parse(raw)
     if(!accept(m))return
     clearTimeout(timer);ws.off('message',check);resolve(m)
   }
   ws.on('message',check)
 })
}
async function client(){
 const socket=new WS('ws://127.0.0.1:'+port,{origin:'http://127.0.0.1:'+port})
 clients.push(socket)
 await once(socket,'open')
 return socket
}
;(async()=>{
 try{
 await once(proc.stdout,'data')
 const a=await client(),b=await client()
 const send=(s,o)=>s.send(JSON.stringify(o))
 send(a,{create:true,map:3})
 const {code}=await next(a,m=>m.code)
 const started=Promise.all([a,b].map(s=>next(s,m=>m.start)))
 send(b,{join:code})
 const [left,right]=await started
 assert.deepEqual([left.i,right.i,left.index],[0,1,3])
 const g=require('./sim.cjs').game(left.map)
 const yaw=g.drops.find(d=>d.id===13).angle
 const input={ready:true,f:0,r:0,yaw,pitch:0}
 send(a,{...input,use:true})
 send(b,{...input,yaw:Math.PI/2})
 await next(a,m=>m.snap?.players[0].gun===13)
 send(a,{...input,secondary:true})
 await next(a,m=>m.snap?.players[0].burstOn&&m.snap.players[0].delay<=0)
 send(a,{...input,fire:true})
 await next(a,m=>m.snap?.players[0].ammo[13]===17)
 const snapshot=await next(b,m=>m.snap?.clock>2)
 assert.equal(snapshot.snap.players[0].ammo[13],17)
 assert.equal(snapshot.snap.players[0].burstOn,true)
 send(a,input)
 await next(a,m=>m.snap)
 send(a,{...input,secondary:true})
 await next(b,m=>m.snap&&!m.snap.players[0].burstOn)
 send(a,{...input,fire:true})
 const single=await next(b,m=>m.snap?.clock>2.7)
 assert.equal(single.snap.players[0].ammo[13],16)
 console.log('Glock 20 -> 17 -> 16, synchronized over WS')
 }finally{clients.forEach(s=>s.terminate());proc.kill()}
})()
