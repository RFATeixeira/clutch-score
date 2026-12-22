const assert=require('node:assert/strict'),sim=require('./sim.cjs')
const step=(g,c={})=>sim.step(g,[c,{}],1/60)
function take(id){
 const g=sim.game(sim.arena(0),true),p=g.players[0]
 const d=g.drops.find(d=>d.id===id)
 step(g,{yaw:d.angle,use:true})
 assert.equal(p.gun,id)
 return [g,p]
}
for(const [id,ticks] of [[8,60],[9,68],[10,68],[11,60],[12,76],[13,60],[14,60]]){
 const [g,p]=take(id)
 assert.equal(sim.sniper(id),id===12)
 step(g,{secondary:true})
 assert.equal(p.burstOn,id===13)
 for(let i=2;i<ticks;i++)step(g,{fire:i<ticks-1})
 assert.equal(g.events.length,0)
 step(g,{fire:true})
 assert.equal(g.events.length,1)
 step(g,{gun:3})
 assert.equal(p.delay,1)
 step(g,{gun:id})
 assert.equal(p.delay,sim.guns[id].deploy)
 assert.equal(p.remaining,0)
}
for(const count of [1,2,3,20]){
 const [g,p]=take(13)
 p.ammo[13]=count
 step(g,{secondary:true})
 for(let i=0;i<60;i++)step(g)
 const shots=[]
 for(let i=0;i<35;i++){
   const before=g.events.length
   step(g,{fire:i===0})
   if(g.events.length>before)shots.push(i)
 }
 assert.deepEqual(shots,[0,3,6].slice(0,count))
 assert.equal(p.ammo[13],Math.max(count-3,0))
}
console.log('Deploy, burst, interrupt and partial magazine OK')
