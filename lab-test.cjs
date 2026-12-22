const {chromium}=require('playwright'),proc=require('child_process').spawn(process.execPath,['lab-server.cjs'],{stdio:'inherit',windowsHide:true})
;(async()=>{
let b
try{
 b=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
 const p=await b.newPage({viewport:{width:1024,height:640}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,110))})
 await p.goto('http://127.0.0.1:3196')
 await p.waitForFunction(()=>document.querySelector('#asset').options.length>0)
 for(const name of process.argv.length>2?process.argv.slice(2):['Asset','Viewmodel','Movement','Weapon','Character','Map']){
 await p.selectOption('#mode',{label:name})
 await p.waitForFunction(()=>/Extensão|Amostras/.test(document.querySelector('#info').innerText),null,{timeout:12000}).catch(async e=>{console.log(await p.innerText('#info'));throw e})
 await p.waitForTimeout(300)
 console.log(name,(await p.innerText('#info')).slice(0,120))
 await p.screenshot({path:'lab-'+name+'.png'})
 const chart=name==='Movement'||name==='Weapon'
 require('assert/strict').equal(await p.locator('main canvas:visible').count(),1)
 require('assert/strict').equal(await p.locator('main canvas').last().isVisible(),chart)
 if(name==='Viewmodel')for(const label of ['Glock-18','USP-S']){
   await p.selectOption('#asset',{label})
   await p.waitForFunction(label=>document.querySelector('#info').textContent.includes(label),label)
   await p.waitForTimeout(1000)
   await p.screenshot({path:'lab-'+label+'.png'})
 }
 if(name==='Character')await p.check('#bones')
 if(name==='Map'){
   await p.check('#coll')
   await p.waitForFunction(()=>document.querySelector('#info').innerText.includes('materiais'))
   await p.screenshot({path:'lab-collision.png'})
 }
 }
 require('assert/strict').deepEqual(errors,[])
}finally{await b?.close();proc.kill()}
})()
