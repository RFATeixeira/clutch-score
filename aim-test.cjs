const {chromium}=require('playwright'),proc=require('child_process').spawn(process.execPath,['server.cjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'3195'}})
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
await p.goto('http://127.0.0.1:3195')
await p.click('#enter')
await p.click('#choices button:last-child')
await p.screenshot({path:'aim-menu.png'})
await p.click('#free')
await p.waitForFunction(()=>!!document.pointerLockElement)
await p.waitForTimeout(1200)
await p.screenshot({path:'aim-preview.png'})
if(bench){
 await p.keyboard.press('e')
 await p.waitForFunction(()=>document.querySelector('#ammo').textContent.includes('AK-47'))
 await p.waitForTimeout(850)
 await p.screenshot({path:'hud-ak.png'})
 await p.keyboard.press('F3')
 const result=await p.evaluate(async()=>{
  const gl=document.querySelector('body>canvas').getContext('webgl2')
  const ext=gl.getExtension('WEBGL_debug_renderer_info')
  const frames=[]
  const frame=()=>new Promise(requestAnimationFrame)
  const start=await frame()
  let previous=start
  while(previous-start<5500||frames.length<10){
    const now=await frame()
    frames.push(now-previous);previous=now
  }
  const ms=(previous-start)/frames.length
  frames.sort((a,b)=>a-b)
  return {gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,count:frames.length,ms,fps:1000/ms,p95:frames[Math.floor(.95*frames.length)],stats:document.querySelector('#stats').innerText}
 })
 console.log(result)
 require('fs').writeFileSync('benchmark.json',JSON.stringify(result,null,2))
 await p.screenshot({path:'hud-debug.png'})
 await p.keyboard.press('F3')
 await p.mouse.down()
 await p.waitForFunction(()=>document.body.dataset.knifeMove==='shoot1')
 await p.screenshot({path:'ak-disparo.png'})
 await p.mouse.up()
 await p.keyboard.press('r')
 await p.waitForFunction(()=>document.body.dataset.knifeMove==='reload')
 await p.waitForTimeout(840)
 await p.screenshot({path:'ak-recarga.png'})
 await p.waitForFunction(()=>document.body.dataset.knifeMove==='idle'&&document.querySelector('#ammo').textContent.includes('30 / 30'))
 await p.keyboard.press('f')
 await p.waitForFunction(()=>document.body.dataset.knifeMove.startsWith('lookat'))
 await p.waitForTimeout(600)
 await p.screenshot({path:'ak-inspecao.png'})
}
if(process.argv.includes('--poses')){
 await p.keyboard.press('v')
 await p.waitForTimeout(420)
 await p.screenshot({path:'agent-standing.png'})
 await p.keyboard.down('c');await p.waitForTimeout(500)
 await p.screenshot({path:'agent-duck.png'})
 await p.keyboard.up('c')
 await p.keyboard.press('Space',{delay:75})
 await p.waitForTimeout(220)
 await p.screenshot({path:'agent-jump.png'})
}
if(process.argv.includes('--settings')){
 await p.keyboard.press('m')
 await p.click('#av summary')
 await p.locator('#masterVol').fill('35')
 await p.locator('#scale3d').fill('75')
 await p.locator('#shadows').uncheck()
 await p.locator('#aimSize').fill('140')
 await p.click('#resume')
 await p.waitForFunction(()=>document.querySelector('body>canvas').width===innerWidth*.75)
 await p.screenshot({path:'hud-custom.png'})
}
require('node:assert/strict').deepEqual(errors,[])
}finally{await browser?.close();proc.kill()}
})()
