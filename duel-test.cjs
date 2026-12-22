const {chromium}=require('playwright'),assert=require('node:assert/strict'),sim=require('./sim.cjs')
const {createSessionToken}=require('./steam-auth.cjs')
const sessionSecret='duel-test-session-secret-with-at-least-32-characters'
const tokens=[0,1].map(i=>createSessionToken('7656119800000000'+i,sessionSecret))
const proc=require('child_process').spawn(process.execPath,['server.cjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'3191',ADMIN_KEY:'test-only',SESSION_SECRET:sessionSecret}})
const url='http://127.0.0.1:3191'
;(async()=>{
let browser
try{
{
 const recoil=id=>{
   const g=sim.game(sim.arena(0),true),p=g.players[0]
   p.kit[sim.slot(id)]=p.gun=id
   p.delay=0
   sim.step(g,[{fire:true},{}],1/60)
   const first=p.rise
   for(let i=0;i<21;i++)sim.step(g,[{},{}],1/60)
   return {first,rise:p.rise,drift:p.drift}
 }
 const pistol=recoil(11),rifle=recoil(8)
 assert(pistol.first>rifle.first*2)
 assert.equal(pistol.rise,0)
 assert.equal(pistol.drift,0)
 assert(rifle.rise>0)
}
{
 const g=sim.game(sim.arena(0),true),p=g.players[0]
 const tick=c=>sim.step(g,[c,{}],1/60)
 tick({use:true})
 for(let i=0;i<60;i++)tick({})
 for(let i=0;i<48;i++)tick({fire:true})
 assert(p.rise>.06&&Math.abs(p.drift)>.001)
 assert(g.events.at(-1).end[1]>g.events[0].end[1])
 for(let i=0;i<50;i++)tick({})
 assert(p.rise<.001&&Math.abs(p.drift)<.001&&p.burst===0)
 tick({gun:3});assert.equal(p.rise,0)
}
{
 const g=sim.game(sim.arena(0),true)
 const [p,q]=g.players
 for(let i=0;i<600;i++)sim.step(g,[{}, {fire:true,f:1}],1/60)
 assert.equal(p.hp,100);assert.equal(q.hp,100);assert.equal(q.z,9)
 const start=[q.x,q.y,q.z,q.yaw,q.ammo[11]]
 // Controlled taps isolate target immortality from random continuous-fire dispersion.
 for(let i=0;i<540;i++)sim.step(g,[{fire:i%36===0,pitch:0},{fire:true,r:1}],1/60)
 assert.deepEqual([q.x,q.y,q.z,q.yaw,q.ammo[11]],start)
 assert(g.events.filter(e=>e.dmg).length>5)
 assert(g.events.every(e=>!e.kill&&e.i===0))
 assert.equal(q.hp,100);assert.equal(q.body,undefined);assert.equal(g.score[0],0)
 for(let i=0;i<90;i++)sim.step(g,[{},{}],1/60)
 assert.equal(g.wait,0);assert.equal(g.round,1)
 sim.targetMode(g,1)
 assert.equal(sim.trace(g,p,q,p.yaw,0,true).through,false)
 sim.targetMode(g,2)
 assert.equal(sim.trace(g,p,q,p.yaw,0,true).through,true)
 assert.equal(sim.trace(g,p,q,p.yaw,0).zone,-1)
 g.panel.m='Pedra'
 assert.equal(sim.trace(g,p,q,p.yaw,0,true).zone,-1)
 g.panel.m='Madeira'
 sim.step(g,[{use:true},{}],1/60)
 for(let i=0;i<65;i++)sim.step(g,[{fire:true},{}],1/60)
 assert(g.events.some(e=>e.kill&&e.zone===0&&e.through))
 assert.equal(g.wait,0)
 for(let i=0;i<90;i++)sim.step(g,[{},{}],1/60)
 assert.equal(q.hp,100)
 sim.targetMode(g,0)
 assert.equal(q.hp,0);assert(!g.panel)
}
{
 const speeds=[]
 for(const id of [12,8,9,10,11,3]){
   const g=sim.game(sim.arena(0)),p=g.players[0]
   p.kit[sim.slot(id)]=id
   for(let i=0;i<30;i++)sim.step(g,[{gun:id,f:1},{}],1/60)
   speeds.push(Math.hypot(p.vx,p.vz))
 }
 console.log('m/s',speeds)
 assert.deepEqual(speeds,[5.08,5.461,5.715,5.715,5.842,6.85])
 for(const id of [3,8,11,12]){
   const g=sim.game(sim.arena(0)),[p,q]=g.players
   p.z=-1.5;q.z=0;q.gun=id;q.blade=2;q.kit[sim.slot(id)]=id
   q.ammo[id]=Math.min(4,sim.guns[id].cap)
   p.delay=0
   const tick=c=>sim.step(g,[c,{}],1/60)
   tick({fire:true})
   const d=g.drops.at(-1)
   assert(d.flight&&d.id===id&&d.y>1)
   assert.equal(q.kit[sim.slot(id)],null)
   for(let n=0;n<50;n++)tick({})
   assert(!d.flight&&d.y===0)
   tick({use:true,yaw:Math.atan2(p.x-d.x,p.z-d.z)})
   assert.equal(p.gun,id)
   assert.equal(p.ammo[id],q.ammo[id])
   if(id===3)assert.equal(p.blade,2)
 }
}
{
 const g=sim.game(sim.arena(0)),[p,q]=g.players
 const tick=(c,d={})=>sim.step(g,[c,d],1/60)
 for(let n=0;n<30;n++)tick({gun:3,fire:true})
 assert.equal(q.hp,100)
 assert.equal(p.ammo[3],0)
 q.z=p.z+1.25
 for(let n=0;n<70&&!g.wait;n++)tick({gun:3,fire:true,pitch:-.25})
 assert.equal(g.wait,2)
 const corpse=q.body.z
 for(let n=0;n<119;n++)tick({r:1,gun:11},{r:1,fire:true,gun:3})
 assert.equal(q.body.z,corpse)
 assert.equal(q.x,0)
 assert.equal(q.gun,11)
 assert.notEqual(p.x,0)
 assert.equal(p.gun,11)
 assert.equal(q.hp,0)
 tick({})
 assert.equal(g.round,2)
 assert.equal(g.players[1].hp,100)
 assert.equal(g.players[1].body,undefined)
 const c={gun:11,pitch:-.03}
 tick({use:true,yaw:g.drops.find(d=>d.id===11).angle})
 assert.equal(g.players[0].gun,11)
 c.yaw=Math.PI
 for(let n=0;n<60;n++)tick(c)
 tick({...c,fire:true})
 assert.equal(g.players[0].ammo[11],6)
 tick({...c,reload:true})
 assert(g.players[0].reload>0)
 for(let n=0;n<135;n++)tick(c)
 assert.equal(g.players[0].ammo[11],7)
}
for(const rounds of [0,2]){
 const g=sim.game(sim.arena(0),true),p=g.players[0]
 const tick=c=>sim.step(g,[c,{}],1/60)
 p.kit[0]=12;p.gun=12;p.ammo[12]=rounds;p.ammo[11]=4
 tick({reload:true})
 for(let i=0;i<60;i++)tick({})
 assert(p.reload>0)
 tick({gun:11,reload:true})
 assert.equal(p.reload,0)
 tick({gun:12})
 for(let i=0;i<200;i++)tick({})
 assert.equal(p.reload,0)
 assert.equal(p.ammo[12],rounds)
 assert.equal(p.ammo[11],4)
 tick({reload:true})
 for(let i=0;i<190;i++)tick({})
 assert.equal(p.ammo[12],5)
}
{
 let g=sim.game(sim.arena(0)),p=g.players[0]
 let tick=c=>sim.step(g,[c,{}],1/60)
 tick({gun:2});assert.equal(p.gun,11)
 tick({use:true});assert.equal(p.gun,8)
 tick({use:true,yaw:Math.PI+.4});assert.equal(p.gun,9)
 assert.equal(g.drops.filter(d=>d.id===8).length,2)
 for(let i=0;i<20;i++)tick({yaw:Math.PI,f:1})
 let z=p.z;tick({});assert(p.z>z)
 for(let i=0;i<12;i++)tick({jump:true,yaw:Math.PI-.04*i,r:1})
 assert(!p.ground&&p.vx< -1)
}
{
 const g=sim.game(sim.arena(0)),[p,q]=g.players
 assert.deepEqual(sim.guns.filter(Boolean).map(w=>w.name),['Faca','AK-47','M4A4','M4A1-S','Desert Eagle','AWP','Glock-18','USP-S'])
 for(const [t,m,expected] of [['Barril','Azul','metal_solid'],['Caixa','Madeira','wood_box'],['Parede','Cal','concrete']]){
   g.blocks=[{x:0,y:0,z:0,w:2,h:3,d:1,t,m}]
   assert.equal(sim.trace(g,p,q,p.yaw,0,true).surface,expected)
 }
}
for(let i=0;i<sim.names.length;i++){
 let g=sim.game(sim.arena(i)),[p,q]=g.players
 assert.equal(g.drops.length,14)
 for(const player of [p,q]){
   const local=g.drops.filter(d=>Math.hypot(d.x-player.x,d.z-player.z)<3)
   assert.deepEqual(local.map(d=>d.id),[8,9,10,12,11,13,14])
   for(const d of local)assert.equal(sim.nearest(g,player,d.angle),d)
 }
 assert.equal(sim.trace(g,p,q,p.yaw,0).zone,0)
 if(!i){
 assert.equal(sim.trace(g,p,q,p.yaw,-.03).zone,1)
 assert.equal(sim.trace(g,p,q,p.yaw,-.08).zone,2)
 g.blocks.push({x:0,z:0,y:0,w:2,h:3,d:1})
 assert.equal(sim.trace(g,p,q,p.yaw,0).zone,-1);g.blocks.pop()
 }
 for(let n=0;n<1500&&!g.over;n++)sim.step(g,[{fire:true},{}],1/60)
 assert.equal(g.score[0],5)
}
{
 const g=sim.game(sim.arena(0)),tick=c=>sim.step(g,[c,{}],1/60)
 tick({use:true})
 for(let i=0;i<60;i++)tick({})
 tick({fire:true})
 assert.equal(g.winner,0)
 for(let i=0;i<120;i++)tick({})
 const p=g.players[0]
 assert.deepEqual(p.kit,[8,11,3])
 assert.equal(p.gun,8);assert.equal(p.ammo[8],30)
 assert.deepEqual(g.players[1].kit,[null,11,3])
 tick({drop:true})
 assert.equal(p.gun,11);assert.equal(g.drops.at(-1).ammo,30)
 tick({use:true});assert.equal(p.ammo[8],30)
 tick({drop:true});tick({drop:true});tick({drop:true})
 assert.deepEqual(p.kit,[null,null,3])
 assert.equal(p.gun,3)
}
browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
let errors=[]
async function open(user=null){
 let p=await browser.newPage({viewport:{width:1120,height:700}})
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 p.setDefaultTimeout(8000)
 if(user!==null)await p.addInitScript(token=>localStorage.setItem('clutch-steam-token',token),tokens[user])
 await p.goto(url);return p
}
let p=await open()
await p.click('#settings');await p.locator('#sense').press('ArrowRight')
await p.locator('#fov').press('ArrowRight')
await p.reload();assert.equal(await p.inputValue('#sense'),'1.01')
assert.equal(await p.inputValue('#fov'),'75')
await p.click('#settings');await p.click('#defaults');assert.equal(await p.inputValue('#fov'),'74');await p.click('#resume')
await p.waitForTimeout(700);await p.screenshot({path:'preview.png'})
await p.click('#enter');await p.screenshot({path:'lobby.png'})
await p.click('#free');await p.waitForFunction(()=>!!document.pointerLockElement)
assert.match(await p.innerText('#score'),/Inimigo imortal/)
await p.waitForTimeout(670)
await p.mouse.down()
await p.waitForFunction(()=>document.querySelector('#ammo').textContent.includes('6 / 7'))
await p.mouse.up()
await p.waitForTimeout(82);await p.screenshot({path:'imortal.png'})
assert.equal(await p.locator('#feed > div').count(),0)
assert.equal(await p.innerText('#health'),'100')
await p.keyboard.press('e')
await p.waitForFunction(()=>document.querySelector('#ammo').textContent.includes('AK-47'))
await p.keyboard.press('t');await p.keyboard.press('t')
await p.evaluate(()=>document.dispatchEvent(new MouseEvent('mousemove',{movementY:-13})))
await p.waitForTimeout(600);await p.mouse.down()
await p.waitForSelector('#feed .hs');await p.mouse.up()
assert.equal(await p.locator('#feed .wall').count(),1)
await p.screenshot({path:'freeplay.png'})
await p.keyboard.press('t')
await p.evaluate(()=>document.dispatchEvent(new MouseEvent('mousemove',{movementX:1428})))
await p.waitForTimeout(500);await p.mouse.down();await p.waitForTimeout(690);await p.mouse.up()
await p.waitForTimeout(430);await p.screenshot({path:'impacts.png'})
await p.keyboard.press('Escape');await p.waitForSelector('#lobby')
await p.click('#solo');await p.waitForSelector('#match')
await p.waitForTimeout(800);await p.screenshot({path:'duel.png'})
await p.keyboard.press('e');await p.waitForFunction(()=>document.querySelector('#ammo').textContent.includes('AK-47'))
await p.keyboard.press('g');await p.waitForFunction(()=>document.querySelector('#ammo').textContent.includes('Desert Eagle'))
await p.keyboard.press('e');await p.waitForFunction(()=>document.querySelector('#ammo').textContent.includes('AK-47'))
await p.keyboard.press('2');await p.waitForFunction(()=>document.querySelector('#ammo').textContent.includes('Desert Eagle'))
await p.keyboard.press('3');await p.waitForFunction(()=>document.querySelector('#ammo').textContent.includes('Faca'))
await p.waitForTimeout(380);await p.keyboard.press('f');await p.waitForTimeout(580)
await p.screenshot({path:'knife.png'})
await p.keyboard.press('Escape');await p.waitForSelector('#lobby')
assert.equal((await fetch(url+'/arena/0',{method:'POST'})).status,403)
await p.click('#admin');await p.fill('#secret','test-only');await p.click('#check button:first-of-type')
await p.waitForSelector('#exitEdit');await p.click('#exitEdit')
await p.evaluate(token=>localStorage.setItem('clutch-steam-token',token),tokens[0])
await p.reload();await p.waitForSelector('#lobby:not([hidden])')
await p.click('#create');await p.selectOption('#roundLimit','5');await p.click('#confirmRoom')
await p.waitForSelector('#roomWait:not([hidden])')
let code=await p.innerText('#roomCode')
let q=await open(1);await q.fill('#code',code);await q.click('#join')
await q.waitForSelector('#match');await p.waitForSelector('#match')
await p.keyboard.press('Escape')
assert.match(await p.innerText('#tip'),/só termina/)
assert.equal(await p.locator('#match').isHidden(),false)
await p.mouse.click(560,350);await p.waitForFunction(()=>!!document.pointerLockElement)
await p.mouse.click(560,350);await q.mouse.click(560,350);await q.waitForTimeout(450)
await p.keyboard.press('m')
await p.waitForSelector('#mouse[open]')
assert.match(await p.innerText('#viewState'),/ONLINE/)
await p.locator('#fov').fill('68')
await q.keyboard.press('e');await q.waitForFunction(()=>document.querySelector('#ammo').textContent.includes('AK-47'))
await q.waitForTimeout(450);await q.mouse.down();await q.waitForSelector('#feed img');await q.mouse.up();await q.screenshot({path:'kill.png'})
await p.click('#resume')
await p.waitForFunction(()=>!!document.pointerLockElement)
console.log(await q.innerText('#panoCounter'),await p.innerText('#health'))
assert.equal(await q.innerText('#panoCounter .mine'),'1')
assert.doesNotMatch(await q.innerText('#feed'),/AK-47/)
assert.equal(await q.locator('#feed img.gunIcon').count(),1)
assert.equal(await q.locator('#impact').count(),0)
await q.keyboard.press('3');await q.waitForFunction(()=>document.querySelector('#ammo').textContent.includes('Faca'))
await q.keyboard.press('f')
await p.waitForTimeout(430);await p.screenshot({path:'ragdoll.png'})
await p.waitForFunction(()=>document.querySelector('#health').textContent.includes('100'))
await q.keyboard.press('1');await q.waitForFunction(()=>document.querySelector('#ammo').textContent.includes('AK-47'))
await q.keyboard.press('g');await q.waitForFunction(()=>document.querySelector('#ammo').textContent.includes('Desert Eagle'))
await p.keyboard.press('2');await p.waitForTimeout(650)
await p.mouse.down();await p.waitForFunction(()=>/Desert Eagle\s+(6|5|4) /.test(document.querySelector('#ammo').textContent));await p.mouse.up()
await p.keyboard.down('r');await p.waitForFunction(()=>document.querySelector('#ammo').textContent.includes('Recarregando'))
await p.keyboard.up('r');await p.waitForTimeout(320);await p.screenshot({path:'reload.png'})
assert.deepEqual(errors,[]);console.log('OK')
}finally{proc.kill();await browser?.close()}
})()









