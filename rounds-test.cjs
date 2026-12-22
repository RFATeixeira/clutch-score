const assert=require('node:assert/strict')
const sim=require('./sim.cjs')

for(const rounds of [5,10,13,16]){
 const game=sim.game(sim.arena(0),false,rounds)
 assert.equal(game.roundLimit,rounds)
}
assert.throws(()=>sim.game(sim.arena(0),false,4),/Escolha 5, 10, 13 ou 16 rounds/)

const game=sim.game(sim.arena(0),false,5)
game.round=5
game.score[0]=2
const [winner,loser]=game.players
winner.x=0;winner.z=0;winner.gun=3;winner.kit[sim.slot(3)]=3;winner.delay=0
loser.x=0;loser.z=-1.25;loser.hp=1
sim.step(game,[{fire:true,yaw:0,pitch:0},{}],1/60)
assert.equal(game.over,true)
assert.equal(game.round,5)
assert.equal(game.score[0],3)
assert.equal(game.winner,0)
const score=[...game.score]
sim.step(game,[{fire:true},{}],1/60)
assert.deepEqual(game.score,score)
console.log('Round limits, final result and post-match lock OK')
