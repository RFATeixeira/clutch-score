const {chromium}=require('playwright'),assert=require('node:assert/strict')
const proc=require('node:child_process').spawn(process.execPath,['server.cjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'3197',ADMIN_KEY:'test-only'}})
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
 try{
 const page=await browser.newPage({viewport:{width:960,height:600}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='warning'&&/Error|Missing tracer|Unsupported tracer/.test(m.text()))errors.push(m.text().slice(0,130))})
 const {outputFiles}=require('esbuild').buildSync({stdin:{contents:require('fs').readFileSync('main.js','utf8')+`
 window.testRecoil=()=>[11,8].map(id=>{
   const step=attack=>{
     updateRig(id,1/60,0,attack,0,sim.guns[id].reload,0)
     alignWeapon({gun:id})
     return viewBarrel(id).applyQuaternion(barrelRotation)
   }
   for(let i=0;i<90;i++)step(10)
   const neutral=step(10)
   let peak=0
   for(let i=0;i<21;i++)peak=Math.max(peak,neutral.angleTo(step(i/60)))
   return peak*180/Math.PI
 })
 window.testFalls=()=>actors.map((actor,index)=>{
   actor.animateAgent(.016,0)
   const fall=collapse(actor,{x:0,z:0,vx:0,vy:0,vz:0,zone:index,dx:0,dz:1},[],scene)
   const body=scene.getObjectByName('ragdoll')
   const head=body.getObjectByName('head_0'),pelvis=body.getObjectByName('pelvis')
   const before=head.getWorldPosition(new V())
   const meshes=[]
   body.traverseVisible(o=>{if(o.isSkinnedMesh)meshes.push(o.name)})
   for(let j=0;j<120;j++)fall.update(1/60)
   const after=head.getWorldPosition(new V())
   const hip=pelvis.getWorldPosition(new V())
   fall.dispose()
   return {skin:meshes[0],before:before.y,after:after.y,spine:after.distanceTo(hip),disposed:!body.parent}
 })
 window.tracerFrames=[]
 scene.addEventListener("childadded",({child})=>{
   const url=child.material?.map?.image?.src||""
   if(!url.includes("/local/spark"))return
   child.onBeforeRender=()=>{
     window.tracerFrames.push({url,fov:fps.fov,third,position:child.position.toArray()})
   }
 })
 window.worldCheck=()=>({weapons:actors.map(a=>a.guns.filter(g=>g?.userData.local).length),drops:pickups.children.filter(g=>g.visible&&g.children[0].userData.local).length,agents:actors.every(a=>!!a.animateAgent)})`,resolveDir:process.cwd()},bundle:true,write:false})
 await page.route('**/editor.js*',r=>r.fulfill({contentType:'text/javascript',body:outputFiles[0].text}))
 await page.addInitScript(()=>{
   window.played=[]
   const start=AudioBufferSourceNode.prototype.start
   AudioBufferSourceNode.prototype.start=function(...args){
     window.played.push(this.buffer?.duration)
     return start.apply(this,args)
   }
 })
 await page.goto('http://127.0.0.1:3197')
 const files=Object.keys(require('./data/assets-locais/assets.json')).filter(f=>/bullet|headshot/.test(f))
 assert.equal(files.length,10)
 await page.evaluate(async files=>{
   const ctx=new AudioContext()
   window.impactDurations=await Promise.all(files.map(async file=>{
    const res=await fetch(file)
    if(!res.ok)throw Error(file)
    const decoded=await ctx.decodeAudioData(await res.arrayBuffer())
    if(!decoded.duration)throw Error(file)
    return decoded.duration
   }))
   await ctx.close()
 },files)
 await page.waitForFunction(()=>window.worldCheck?.().agents&&document.body.dataset.firearms==='ready')
 const [pistol,rifle]=await page.evaluate(()=>testRecoil())
 console.log('Recoil in degrees',{pistol,rifle})
 assert(pistol>rifle*2&&rifle>0)
 const falls=await page.evaluate(()=>testFalls())
 console.log(falls)
 for(const [i,fall] of falls.entries()){
   assert(fall.skin.startsWith(i?'tm_phoenix':'ctm_sas'))
   assert(fall.before>1.3&&fall.after<1&&fall.after>-.2&&fall.disposed)
   assert(fall.spine>.35&&fall.spine<.95)
 }
 await page.click('#settings')
 await page.locator('#fov').fill('94')
 await page.click('#resume')
 await page.click('#enter');await page.click('#free')
 await page.waitForFunction(()=>!!document.pointerLockElement)
 await page.waitForTimeout(750)
 const report=await page.evaluate(()=>worldCheck())
 console.log(report,errors)
 assert.deepEqual(report.weapons,[5,5]);assert.equal(report.drops,10)
 await page.evaluate(()=>document.dispatchEvent(new MouseEvent('mousemove',{movementY:210})))
 await page.waitForTimeout(400)
 await page.screenshot({path:'armas-chao.png'})
 await page.evaluate(()=>document.dispatchEvent(new MouseEvent('mousemove',{movementY:-210})))
 await page.keyboard.press('e')
 await page.waitForTimeout(900)
 await page.mouse.down();await page.waitForTimeout(320);await page.mouse.up()
 await page.waitForTimeout(650)
 await page.keyboard.press('v')
 await page.waitForTimeout(850)
 await page.mouse.down();await page.waitForTimeout(340);await page.mouse.up()
 await page.screenshot({path:'armas-terceira.png'})
 assert(await page.evaluate(()=>played.some(d=>impactDurations.includes(d))))
 const frames=await page.evaluate(()=>tracerFrames)
 for(const third of [false,true]){
   const layers=frames.filter(f=>f.third===third&&f.fov===94)
   console.log(third?'third person':'first person',layers.length,layers[0])
   assert.equal(new Set(layers.map(f=>f.url)).size,2)
 }
 assert.deepEqual(errors,[])
 }finally{await browser.close();proc.kill()}
})()
