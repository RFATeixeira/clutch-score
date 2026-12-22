const assert=require('node:assert/strict'),WS=require('ws'),{once}=require('events')
const {createSessionToken}=require('./steam-auth.cjs')
const port=3198
const secret='net-test-session-secret-with-at-least-32-characters'
const proc=require('child_process').spawn(process.execPath,['server.cjs'],{windowsHide:true,env:{...process.env,HOST:'127.0.0.1',PORT:String(port),SESSION_SECRET:secret}})
const clients=[]
const tokens=[
 createSessionToken('76561198000000001',secret),
 createSessionToken('76561198000000002',secret),
 createSessionToken('76561198000000003',secret),
 createSessionToken('76561198000000004',secret)
]
function next(ws,accept){
 return new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>{ws.off('message',check);reject(Error('WS timeout '+String(accept)))},40000)
   function check(raw){
     const m=JSON.parse(raw)
     if(!accept(m))return
     clearTimeout(timer);ws.off('message',check);resolve(m)
   }
   ws.on('message',check)
 })
}
async function client(index){
 const socket=new WS('ws://127.0.0.1:'+port,{origin:'http://127.0.0.1:'+port})
 clients.push(socket)
 await once(socket,'open')
 socket.token=tokens[index]
 return socket
}
;(async()=>{
 try{
 await once(proc.stdout,'data')
 const anonymous=await client()
 anonymous.send(JSON.stringify({create:true,map:0,rounds:5}))
 assert.match((await next(anonymous,m=>m.error)).error,/Entre com Steam/)
 anonymous.terminate()
 const a=await client(0),b=await client(1)
 const send=(s,o)=>s.send(JSON.stringify(o))
 send(a,{create:true,map:3,rounds:5,token:a.token})
 const {code,rounds}=await next(a,m=>m.code)
 assert.equal(rounds,5)
 const duplicate=await client(0)
 send(duplicate,{join:code,token:duplicate.token})
 assert.match((await next(duplicate,m=>m.error)).error,/própria sala/)
 duplicate.terminate()
 const started=Promise.all([a,b].map(s=>next(s,m=>m.start)))
 send(b,{join:code,token:b.token})
 const [left,right]=await started
 assert.deepEqual([left.i,right.i,left.index,left.rounds],[0,1,3,5])
 send(a,{ready:true,f:0,r:0,yaw:-Math.PI/2,pitch:0,fire:true})
 send(b,{ready:true,f:0,r:0,yaw:Math.PI/2,pitch:0,fire:false,hp:999,score:[0,5]})
 const [x,y]=await Promise.all([a,b].map(s=>next(s,m=>m.snap?.over)))
 assert.deepEqual(x.snap.score,[5,0]);assert.deepEqual(y.snap.score,x.snap.score)
 assert.equal(x.snap.round,5)
 const leftRoom=next(a,m=>m.left)
 b.close();await leftRoom
 const c=await client(2)
 send(c,{join:code,token:c.token});await next(c,m=>m.error)
 send(c,{create:true,map:0,rounds:13,token:c.token})
 const created=await next(c,m=>m.code)
 assert.equal(created.rounds,13)
 const d=await client(3)
 const waiting=Promise.all([c,d].map(s=>next(s,m=>m.start)))
 send(d,{join:created.code,token:d.token})
 for(const message of await waiting)assert.equal(message.rounds,13)
 const forfeited=next(c,m=>m.forfeit)
 d.close()
 const final=await forfeited
 assert.equal(final.snap.over,true)
 assert.equal(final.snap.winner,0)
 assert.deepEqual(final.snap.score,[1,0])
 console.log('Rounds, Steam auth, full room, forfeit, snapshots and room cleanup OK')
 }finally{clients.forEach(s=>s.terminate());proc.kill()}
})()

