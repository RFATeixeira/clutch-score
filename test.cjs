const {chromium}=require('playwright'),assert=require('node:assert');
(async()=>{
const b=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
let p=await b.newPage({viewport:{width:1280,height:800}}),errors=[]
p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await p.goto(require('url').pathToFileURL(process.cwd()+'/index.html').href)
await p.waitForTimeout(1000);console.log(errors)
await p.screenshot({path:'preview.png'})
p.setDefaultTimeout(6000)
await p.click('#items button');await p.locator('input[type=number]').nth(3).fill('7');await p.keyboard.press('Tab')
let map=()=>p.evaluate(()=>JSON.parse(localStorage['clutch-v1']))
assert.equal((await map()).at(-1).w,7)
await p.click('#undo');assert.equal((await map()).at(-1).w,5)
await p.click('#topView')
await p.mouse.move(640,400);await p.mouse.down();await p.mouse.move(701,400,{steps:4});await p.mouse.up()
assert((await map()).at(-1).x>1)
const down=p.waitForEvent('download');await p.click('#save');let file=await (await down).path()
await p.click('#undo');await p.setInputFiles('#file',file);await p.waitForFunction(()=>JSON.parse(localStorage['clutch-v1']).at(-1).x>1)
await p.click('#maps');assert.equal(await p.locator('#mapList button').count(),8)
await p.click('#library form button')
const block=(x,z)=>({t:'Bloco',x,z,w:2,h:2,d:2,m:'Cal',y:0})
await p.setInputFiles('#file',{name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify([block(0,0),block(4,0)]))})
await p.waitForFunction(()=>JSON.parse(localStorage['clutch-v1']).length===2)
await p.click('#topView')
await p.mouse.move(640,400);await p.mouse.down();await p.mouse.move(880,400);await p.mouse.up()
assert.equal((await map())[0].x,2)
await p.locator('#props input').first().fill('4');await p.keyboard.press('Tab')
assert.equal((await map())[0].x,2)
await p.getByText('Duplicar',{exact:true}).click()
let arr=await map();assert.equal(arr.length,3)
for(let a of arr.slice(0,2))assert(Math.abs(a.x-arr[2].x)>=2||Math.abs(a.z-arr[2].z)>=2)
await p.click('#home')
let shot=()=>p.screenshot({clip:{x:450,y:250,width:380,height:250}})
const before=await shot()
await p.mouse.move(330,260);await p.mouse.down();await p.mouse.move(470,280,{steps:4});await p.mouse.up()
assert(!(await shot()).equals(before))
await p.click('#maps')
let chooser=p.waitForEvent('filechooser');await p.locator('#mapList button').nth(1).click();await (await chooser).setFiles(file)
await p.waitForSelector('#library',{state:'hidden'})
assert.equal((await map()).length,3)
await p.click('#play');await p.keyboard.down('w');await p.waitForTimeout(400);await p.keyboard.up('w');await p.keyboard.press('v')
assert.match(await p.innerText('#hud'),/3ª/);await p.keyboard.press('Escape');await p.waitForSelector('#play');assert.deepEqual(errors,[]);console.log('OK')
}finally{await b.close()}
})()




