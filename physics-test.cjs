const assert=require('node:assert/strict'),sim=require('./sim.cjs')
const arena=sim.arena(3)
const tick=(g,c={})=>sim.step(g,[c,{}],1/60)
for(const side of [-1,1]){
 const g=sim.game(arena),p=g.players[0]
 p.x=side*12;p.z=side*14
 for(let i=0;i<100;i++)tick(g,{yaw:-side*Math.PI/2,f:1})
 assert.equal(p.y,4.064)
 for(let i=0;i<115;i++)tick(g,{yaw:side*Math.PI/2,f:1})
 assert.equal(p.y,0)
}
{
 const g=sim.game(arena),p=g.players[0]
 let apex=0
 for(let i=0;i<60;i++){tick(g,{jump:i===0});apex=Math.max(apex,p.y)}
 console.log('Jump',apex)
 assert(apex>1.3&&apex<1.4&&p.ground)
 p.delay=0;p.kit[0]=8;p.gun=8;p.ammo[11]=2
 tick(g,{fire:true})
 assert.equal(g.wait,2)
 for(let i=0;i<20;i++)tick(g,{fire:true})
 assert(g.events.length>1)
 assert.deepEqual(g.score,[1,0])
 for(let i=0;i<100;i++)tick(g)
 assert.equal(g.round,2)
 assert.equal(g.players[0].gun,8)
 assert.equal(g.players[0].ammo[8],30)
 assert.equal(g.players[0].ammo[11],7)
}
function deviation(id,zoom,r){
 const g=sim.game(arena,true),p=g.players[0]
 p.delay=0;p.kit[0]=p.gun=id
 for(let i=0;i<20;i++)tick(g,{r,zoom})
 tick(g,{r,zoom,fire:true})
 const {origin,end}=g.events[0]
 return Math.hypot(end[1]-origin[1],end[2]-origin[2])/Math.abs(end[0]-origin[0])
}
const random=Math.random
try{
 Math.random=()=>.5
 const values=[deviation(8,false,0),deviation(8,false,1),deviation(12,true,0),deviation(12,false,0),deviation(12,true,1)]
 console.log('Spread',values)
 assert(values[0]<.006&&values[1]>.04&&values[2]<.002&&values[3]>.05&&values[4]>.025)
}finally{Math.random=random}

