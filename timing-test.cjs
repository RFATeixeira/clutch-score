const sim=require('./sim.cjs'),assert=require('node:assert/strict')
function run(fps){
 const g=sim.game(sim.arena(3),true),p=g.players[0]
 p.gun=p.kit[0]=8;p.delay=0
 let ticks=0,acc=0,shots=[]
 for(let frame=0;frame<fps*2;frame++){
   acc+=1/fps
   while(acc+1e-12>=1/60){
     const n=g.events.length
     sim.step(g,[{fire:true,f:ticks<25?1:0,jump:ticks===12},{}],1/60)
     if(g.events.length!==n)shots.push(ticks)
     acc-=1/60;ticks++
   }
 }
 assert.equal(ticks,120)
 assert.deepEqual(shots,Array.from({length:20},(_,i)=>6*i))
 return [p.x,p.y,p.z,p.ammo[8],p.hp,p.rise]
}
const ref=run(60)
for(const fps of [30,75,120,144,240])assert.deepEqual(run(fps),ref)
const g=sim.game(sim.arena(3)),[p,q]=g.players
p.gun=p.kit[0]=8;p.delay=0
sim.step(g,[{fire:true,pitch:-.021},{}],1/60)
assert.equal(g.events[0].zone,1)
assert.equal(q.hp,72);assert.equal(q.armor,92)
assert.equal(q.armor+q.hp,200-sim.guns[8].damageBase)
console.log('60 Hz simulation, 30-240 Hz schedules, 10 shots/s and armor OK')
