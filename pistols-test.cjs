const {chromium}=require('playwright'),proc=require('child_process').spawn(process.execPath,['server.cjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'3199'}})
;(async()=>{
let browser
try{
browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
const bench=process.argv.includes('--bench')
const p=await browser.newPage({viewport:bench?{width:1920,height:1080}:{width:960,height:600}})
const errors=[]
p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
p.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(m.type()==='error')console.log(m.text().slice(0,120),m.location().url.slice(0,120))})
await p.addInitScript(()=>{
 const original=window.createImageBitmap
 window.createImageBitmap=async function(blob,...rest){
 try{return await original.call(this,blob,...rest)}catch(error){console.error('decode '+blob.size+' '+blob.type+' '+error);throw error}
 }
})
await p.goto('http://127.0.0.1:3199')
await p.click('#enter')
await p.click('#choices button:first-child')

for(const [name,dx,cap] of [['Glock-18',-532,20],['USP-S',532,12]]){
 await p.click('#free')
 await p.waitForFunction(()=>!!document.pointerLockElement)
 await p.evaluate(dx=>document.dispatchEvent(new MouseEvent('mousemove',{movementX:dx})),dx)
 await p.waitForFunction(name=>document.querySelector('#pickup').textContent.includes(name),name)
 await p.keyboard.press('e')
 await p.waitForFunction(name=>document.querySelector('#ammo').textContent.includes(name),name)
 await p.waitForTimeout(1200)
 await p.screenshot({path:name+'-idle.png'})
 await p.mouse.click(480,300)
 await p.waitForFunction(n=>document.querySelector('#ammo').textContent.includes((n-1)+' / '+n),cap)
 if(name==='Glock-18'){
   await p.mouse.click(480,300,{button:'right'})
   await p.waitForSelector('#ammo img[alt="Rajada"]')
   await p.waitForTimeout(200)
   await p.mouse.click(480,300)
   await p.waitForFunction(()=>document.querySelector('#ammo').textContent.includes('16 / 20'))
   await p.screenshot({path:'glock-burst.png'})
   await p.mouse.click(480,300,{button:'right'})
   await p.waitForSelector('#ammo img[alt="Tiro individual"]')
 }
 await p.keyboard.press('r')
 await p.waitForFunction(()=>document.body.dataset.knifeMove==='reload')
 await p.waitForTimeout(850)
 await p.screenshot({path:name+'-reload.png'})
 await p.waitForFunction(n=>document.querySelector('#ammo').textContent.includes(n+' / '+n),cap)
 await p.keyboard.press('f')
 await p.waitForTimeout(900)
 await p.screenshot({path:name+'-inspect.png'})
 await p.keyboard.press('v')
 await p.waitForTimeout(350)
 await p.screenshot({path:name+'-world.png'})
 console.log(name,await p.innerText('#ammo'))
 await p.keyboard.press('Escape');await p.waitForSelector('#lobby')
}
require('node:assert/strict').deepEqual(errors,[])
}finally{await browser?.close();proc.kill()}
})()
