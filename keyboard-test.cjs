const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')

async function run(){
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
 try{
   for(const fallback of [false,true]){
     const page=await browser.newPage()
     page.setDefaultTimeout(6000)
     if(fallback)await page.addInitScript(()=>Object.defineProperty(navigator,'keyboard',{value:undefined}))
     await page.goto(pathToFileURL(__dirname+'/index.html').href)
     await page.waitForFunction(()=>!document.querySelector('#enter').disabled)
     await page.click('#enter')
     assert.equal(await page.locator('#create').isDisabled(),true)
     assert.equal(await page.locator('#join').isDisabled(),false)
     await page.click('#free')
     await page.waitForFunction(()=>!!document.pointerLockElement)
     if(!fallback)await page.waitForFunction(()=>document.fullscreenElement&&document.querySelector('#keyWarning').hidden)
     assert.equal(await page.isVisible('#keyWarning'),fallback)
     await page.evaluate(()=>{
       window.addEventListener('keydown',e=>{
         if(e.code==='KeyW'&&e.ctrlKey)window.ctrlWPrevented=e.defaultPrevented
       })
     })
     await page.keyboard.down('Control')
     await page.keyboard.down('w')
     await page.waitForTimeout(250)
     await page.keyboard.up('w')
     await page.keyboard.up('Control')
     assert(await page.evaluate(()=>window.ctrlWPrevented))
     assert(await page.isVisible('#match'))
     const guarded=()=>page.evaluate(()=>!window.dispatchEvent(new Event('beforeunload',{cancelable:true})))
     assert(await guarded())
     await page.keyboard.press('Escape')
     await page.waitForFunction(()=>!document.pointerLockElement&&!document.fullscreenElement&&document.querySelector('#match').hidden)
     assert.equal(await guarded(),false)
     await page.close()
   }
   console.log('Ctrl+W, fallback e saída com Esc OK')
 }finally{await browser.close()}
}
run().catch(err=>{console.error(err);process.exitCode=1})
