const {chromium}=require('playwright'),{pathToFileURL}=require('url'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:800,height:520}})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 p.setDefaultTimeout(16000)
 await p.goto(pathToFileURL(process.cwd()+'/index.html').href)
 const levels=await p.evaluate(async source=>{
   const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
   const {createSound}=await import(url)
   URL.revokeObjectURL(url)
   const peaks=[]
   for(let gun=8;gun<=12;gun++){
     const ctx=new OfflineAudioContext(2,48000,48000)
     createSound(ctx).shot({gun,zone:-1},true)
     const samples=(await ctx.startRendering()).getChannelData(0)
     peaks.push(samples.reduce((a,v)=>Math.max(a,Math.abs(v)),0))
   }
   return peaks
 },require('fs').readFileSync('sound.js','utf8'))
 console.log('Picos de áudio',levels)
 assert(levels.every(n=>n>0&&n<1))
 await p.click('#enter')
 for(const name of ['Karambit','Butterfly','Baioneta']){
   await p.click('#solo')
   await p.waitForFunction(()=>!!document.pointerLockElement)
   await p.keyboard.press('m')
   await p.click('#knifeTab')
   await p.getByRole('button',{name,exact:true}).click()
   await p.waitForTimeout(700)
   if(name==='Butterfly')await p.screenshot({path:'menu-facas.png'})
   assert.equal(await p.locator('#blades [aria-pressed=true]').innerText(),name)
   assert(await p.locator('#blades img').evaluateAll(images=>images.length===3&&images.every(i=>i.naturalWidth)))
   await p.click('#resume')
   await p.waitForFunction(()=>!!document.pointerLockElement)
   await p.keyboard.press('3')
   await p.waitForFunction(name=>document.querySelector('#ammo').textContent.includes(name),name)
   if(name==='Baioneta'){
     await p.waitForTimeout(130)
     await p.screenshot({path:'baioneta-saque.png'})
   }
   await p.waitForTimeout(630)
   await p.screenshot({path:name+'-idle.png'})
   await p.keyboard.press('f')
   await p.waitForTimeout(820)
   assert(await p.locator('#ammo img').evaluate(el=>el.naturalWidth>0))
   await p.screenshot({path:name+'.png'})
   await p.keyboard.press('Escape');await p.waitForSelector('#lobby')
 }
 for(const [name,dx] of [['AK-47',0],['M4A4',-177],['M4A1-S',177],['AWP',-355],['Desert Eagle',355]]){
   await p.click('#solo')
   await p.waitForFunction(()=>!!document.pointerLockElement)
   await p.evaluate(dx=>document.dispatchEvent(new MouseEvent('mousemove',{movementX:dx})),dx)
   await p.waitForFunction(name=>document.querySelector('#pickup').textContent.includes(name),name)
   await p.keyboard.press('e')
   await p.waitForFunction(name=>document.querySelector('#ammo').textContent.includes(name),name)
   await p.waitForTimeout(390);await p.keyboard.press('f');await p.waitForTimeout(650)
   await p.screenshot({path:require('path').join(process.env.TEMP,'cs-'+name+'.png')})
   await p.mouse.down();await p.waitForTimeout(220);await p.mouse.up()
   console.log(await p.innerText('#ammo'))
   await p.keyboard.press('Escape');await p.waitForSelector('#lobby')
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})()

