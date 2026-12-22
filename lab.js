import {loadFirearms,updateRig,rigScene} from './local-hands.js'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import sim from './sim.cjs'
const $=id=>document.getElementById(id),main=document.querySelector('main')
const renderer=new T.WebGLRenderer({antialias:true}),camera=new T.PerspectiveCamera(48,1,.003,300)
const controls=new OrbitControls(camera,renderer.domElement),loader=new GLTFLoader()
const chart=document.createElement('canvas'),ctx=chart.getContext('2d')
main.append(renderer.domElement,chart)
onresize=()=>{const w=main.clientWidth,h=innerHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();chart.width=w;chart.height=h}
onresize()
let catalog,scene,mixer,materials=[],generation=0,rigReady,rigId=8,rigStart,rigMode=false
function options(id,values){
 $(id).replaceChildren(...values.map(([label,value])=>new Option(label,value)))
 $(id).hidden=!values.length
}
function texture(){
 const m=materials[$('mat').value],c=$('tex').getContext('2d')
 c.clearRect(0,0,240,160)
 if(m?.map?.image)c.drawImage(m.map.image,0,0,240,160)
 $('tex').hidden=!m?.map
}
function release(){
 const resources=new Set()
 if(!rigMode)scene?.traverse(o=>{
   if(o.geometry)resources.add(o.geometry)
   for(const m of [o.material].flat().filter(Boolean)){
     resources.add(m)
     for(const t of Object.values(m))if(t?.isTexture)resources.add(t)
   }
 })
 resources.forEach(r=>{r.image?.close?.();r.dispose()})
 rigMode=false;mixer=scene=null;materials=[];options('mat',[]);texture()
}
async function view(){
 const n=++generation
 release()
 const mode=$('mode').value
 $('deps').textContent=''
 chart.hidden=!['Movement','Weapon'].includes(mode)
 renderer.domElement.hidden=!chart.hidden
 if(!chart.hidden)return measure(mode)
 camera.fov=48;camera.updateProjectionMatrix()
 if(mode==='Viewmodel'){
   $('info').textContent='Carregando armas...'
   rigReady??=loadFirearms(()=>{})
   await rigReady
   if(n!==generation)return
   rigId=Number($('asset').value)
   updateRig(rigId,0,0,10,0,sim.guns[rigId].reload,0)
   scene=rigScene();rigMode=true
   camera.position.set(0,0,0);camera.quaternion.identity();camera.fov=74;camera.updateProjectionMatrix()
   rigStart=performance.now()
   $('info').textContent='Extensão do teste: '+sim.guns[rigId].name+' + weapon_arms. Ciclo de saque, disparo, recarga e inspeção.'
   return
 }
 const item=catalog.find(a=>a.url===$('asset').value)
 $('info').textContent='Carregando...'
 $('deps').textContent=[item.source||'Origem desconhecida',...(item.dependencies?.map(d=>(d.available?'OK ':'AUSENTE ')+d.path)??['Sem inventário de dependências'])].join('\n')
 const model=await loader.loadAsync(item.url)
 if(n!==generation)return
 const obj=model.scene
 scene=new T.Scene()
 const sun=new T.DirectionalLight(0xffe6cb,2.2)
 sun.position.set(-3,6,4)
 scene.add(obj,sun,new T.HemisphereLight(0xf5fbff,0xdbcabd,1.65))
 let joints=[],nodes=[]
 obj.traverse(o=>{
   if(o.isBone)joints.push(o.name)
   if(/muzzle|hand_|attach|wpn|grip|clip/i.test(o.name))nodes.push(o.name)
   if(o.isMesh){
     if(o.material.name==='sky_aim_map')o.visible=false
     o.material.wireframe=$('wire').checked
     if(!materials.includes(o.material))materials.push(o.material)
   }
 })
 options('mat',materials.map((m,i)=>[m.name+' | '+['map','normalMap','roughnessMap','metalnessMap','aoMap'].filter(k=>m[k]).join(', '),i]))
 texture()
 if($('bones').checked)scene.add(new T.SkeletonHelper(obj))
 if(item.url.endsWith('/aim_map.glb')){
   obj.position.set(-284*.0254,-112*.0254,-244*.0254)
   if($('coll').checked)for(const a of sim.arena(3)){
     const h=new T.Box3Helper(new T.Box3().setFromCenterAndSize(new T.Vector3(a.x,a.y+a.h/2,a.z),new T.Vector3(a.w,a.h,a.d)),a.t==='Respawn'?0xff3355:0x92ff55)
     scene.add(h)
   }
 }
 const bounds=new T.Box3().setFromObject(obj,true)
 const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3())
 const dist=Math.max(.2,size.length()*1.25)
 controls.target.copy(center)
 camera.position.copy(center).addScaledVector(new T.Vector3(1,.5,.9).normalize(),dist)
 if(item.url.endsWith('/aim_map.glb')){controls.target.set(0,0,0);camera.position.set(0,30,22)}
 controls.update()
 let state='Estático'
 if($('clip').value){
   const anim=await loader.loadAsync($('clip').value)
   if(n!==generation)return
   const clip=anim.animations[0]
   clip.tracks=clip.tracks.filter(t=>obj.getObjectByName(t.name.split('.')[0]))
   if(!clip.tracks.length)throw Error('Sem trilhas compatíveis')
   mixer=new T.AnimationMixer(obj);mixer.clipAction(clip).play()
   state=clip.tracks.length+' trilhas | '+clip.duration.toFixed(2)+' s'
 }
 $('info').textContent=[state,'Extensão em m '+size.toArray().map(x=>x.toFixed(3)).join(' × '),materials.length+' materiais | '+joints.length+' ossos','Nós '+nodes.join(', ')].join('\n')
}
function execute(){view().catch(e=>{$('info').textContent=e.message;console.error(e)})}
function select(){
 const modes=[null,'/weapon_arms.glb',null,null,'/local/ctm_sas.glb','/local/aim_map.glb']
 const i=$('mode').selectedIndex
 const models=catalog.filter(a=>a.meshes)
 options('asset',models.map(a=>[a.url.split('/').pop(),a.url]))
 $('asset').value=modes[i]||'/local/weapon_rif_ak47.glb'
 options('clip',[['Sem animação',''],...catalog.filter(a=>a.clips).map(a=>[a.url.split('/').pop(),a.url])])
 if(i===4)$('clip').value='/local/world_run_n_rifle.glb'
 if([1,2,3].includes(i)){$('asset').hidden=true;$('clip').hidden=true}
 if(i===1)options('asset',[8,9,10,11,12,13,14].map(id=>[sim.guns[id].name,id]))
 controls.enabled=![1,2,3].includes(i)
 chart.hidden=true;renderer.domElement.hidden=false
 execute()
}
function measure(mode){
 const g=sim.game(sim.arena(3),true),p=g.players[0],moving=mode==='Movement'
 p.gun=p.kit[0]=8;p.delay=0
 const points=[]
 let peak=0,stop=0
 for(let n=0;n<240;n++){
   sim.step(g,[moving?{f:n<60?1:n<70?-1:0,jump:n===100}:{fire:true},{}],1/60)
   const speed=Math.hypot(p.vx,p.vz)
   if(n>=60&&!stop&&speed<.5)stop=n-59
   peak=Math.max(peak,p.y)
   points.push([speed,p.y])
 }
 const w=chart.width,h=chart.height
 ctx.fillStyle='#17202b';ctx.fillRect(0,0,w,h)
 ctx.font='15px system-ui';ctx.fillStyle='white'
 ctx.fillText(moving?'Velocidade (verde) e altura (azul)  /  4 s':'AK-47   /   trajetória angular por disparo',30,38)
 ctx.strokeStyle='#34404f'
 for(let i=0;i<11;i++){
   ctx.beginPath();ctx.moveTo(w*i/10,60);ctx.lineTo(w*i/10,h);ctx.moveTo(0,60+(h-60)*i/10);ctx.lineTo(w,60+(h-60)*i/10);ctx.stroke()
 }
 if(moving){
   for(const k of [0,1]){
     ctx.strokeStyle=k?'#64caff':'#ceff52';ctx.lineWidth=2;ctx.beginPath()
     points.forEach((a,i)=>ctx.lineTo(i*w/240,h-20-a[k]*(h-100)/6));ctx.stroke()
   }
 }else{
   g.events.forEach(({origin,end},i)=>{
     const dx=end[0]-origin[0],dy=end[1]-origin[1],dz=end[2]-origin[2]
     const x=w/2+Math.atan2(dz,dx)*w*5,y=h*.84-Math.atan2(dy,dx)*h*4
     ctx.fillStyle=i?'#ceff52':'#ff936b';ctx.fillText(i+1,x,y)
   })
 }
 $('info').textContent='Amostras: '+points.length+' a 60 Hz\n'+(moving?'Pico '+Math.max(...points.map(a=>a[0])).toFixed(2)+' m/s\nAltura '+peak.toFixed(3)+' m\nContramovimento até 0,5 m/s: '+Math.round(stop*1000/60)+' ms':g.events.length+' disparos em 4 s')
}
let last=0
renderer.setAnimationLoop(t=>{if(scene){
 if(rigMode){
   const phase=((t-rigStart)/1000)%8
   const duration=sim.guns[rigId].reload
   updateRig(rigId,Math.min((t-last)/1000,.1),phase>5&&phase<7?7-phase:0,phase<1?10:phase-1,phase>=1.6?Math.max(0,1.6+duration-phase):0,duration,0)
 }
 mixer?.update(Math.min((t-last)/1000,.1));renderer.render(scene,camera)}last=t})
$('mode').onchange=select
for(const id of ['asset','clip','bones','coll','wire'])$(id).onchange=execute
$('run').onclick=execute
$('mat').onchange=texture
fetch('/catalog').then(r=>r.json()).then(list=>{catalog=list;select()}).catch(e=>$('info').textContent=e.message)
