import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
const $=id=>document.getElementById(id), V=T.Vector3, scene=new T.Scene(), renderer=new T.WebGLRenderer({antialias:true}), canvas=renderer.domElement
document.body.append(canvas)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
scene.background=new T.Color(0x9bcee0)
const sun=new T.DirectionalLight(0xffebc8,2.35)
sun.position.set(-12,19,-9);sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:.1,far:65})
sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.025
scene.add(sun,new T.HemisphereLight(0xfff6ee,0xe7bfad,1.65))
const cam=new T.OrthographicCamera(-20,20,15,-15,.1,300), fps=new T.PerspectiveCamera(74,1,.04,180), orbit=new OrbitControls(cam,canvas)
orbit.mouseButtons={LEFT:null,MIDDLE:T.MOUSE.PAN,RIGHT:T.MOUSE.ROTATE}
orbit.maxPolarAngle=1.51;orbit.minZoom=.35;orbit.maxZoom=7
function resize(){let a=innerWidth/innerHeight,h=Math.max(14,23/a);Object.assign(cam,{left:-h*a,right:h*a,top:h,bottom:-h});fps.aspect=a;for(let c of [cam,fps])c.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}
onresize=resize;resize()
function home(top=false){orbit.target.set(0,0,0);cam.position.set(...top?[0,50,.001]:[24,28,36]);cam.zoom=top?.92:.78;orbit.update()}
home();$('home').onclick=()=>home();$('topView').onclick=()=>home(true)
const colors={Areia:'#d9ad72',Ocre:'#d68846',Cal:'#f1d5a1',Tijolo:'#af5735',Madeira:'#995932',Oliva:'#828848',Azul:'#426978',Pedra:'#978473'}
const mats={},cube=new T.BoxGeometry(),edge=new T.EdgesGeometry(cube),ink=new T.LineBasicMaterial({color:0x39291f,transparent:true,opacity:.52})
for(let [name,color] of Object.entries(colors)){
 let c=document.createElement('canvas');c.width=c.height=64
 let g=c.getContext('2d');g.fillStyle=color;g.fillRect(0,0,64,64)
 for(let i=0;i<1150;i++){g.fillStyle=Math.random()<.5?'#592a1416':'#ffffda21';g.fillRect(Math.random()*64|0,Math.random()*64|0,1+Math.random()*3|0,1+Math.random()*2|0)}
 if(name==='Madeira'||name==='Tijolo')for(let i=0;i<8;i++){g.fillStyle='#44261170';g.fillRect(0,i*8,64,1);if(name==='Tijolo')for(let x=i%2*8;x<64;x+=16)g.fillRect(x,i*8,1,8)}
 let map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.NearestFilter;map.minFilter=T.NearestMipmapLinearFilter
 mats[name]=new T.MeshLambertMaterial({map})
 // Project each face in meters so resizing never stretches a texel.
 mats[name].onBeforeCompile=s=>s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
 vec3 p=position*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));
 vMapUv=(abs(normal.y)>.5?p.xz:abs(normal.x)>.5?p.zy:p.xy)*.5;`)
}
function mat(k){return mats[k]??=new T.MeshLambertMaterial({color:k})}
function box(parent,x,y,z,w,h,d,m,outline=true){
 let o=new T.Mesh(cube,mat(m));o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=o.receiveShadow=true
 if(outline)o.add(new T.LineSegments(edge,ink))
 parent.add(o);return o
}
const floorMesh=box(scene,0,-.31,0,32,.6,24,'Areia')
box(scene,0,-.75,0,230,.2,230,'Pedra',false)
const types={Parede:['▥',5,3.6,.5,'Ocre'],Caixa:['◇',1.6,1.6,1.6,'Madeira'],Barril:['◉',.9,1.25,.9,'Azul'],Bloco:['▰',3,1,2,'Cal'],Palmeira:['✳',1,5,1,'Oliva'],Respawn:['⚑',.8,1.8,.8,'Azul']}
let slot='Pátio do Sol',storageKey='clutch-v1',timer
function notify(msg){$('tip').hidden=false;$('tip').textContent=msg;clearTimeout(timer);timer=setTimeout(()=>$('tip').hidden=true,1800)}
let data=[],selected=-1,objects=[],past=[],future=[],playing=false,drag=null
function add(t,x,z,w=types[t][1],h=types[t][2],d=types[t][3],m=types[t][4],y=0){data.push({t,x,z,w,h,d,m,y})}
const wall=(x,z,w,d,h=3.8,m='Ocre')=>add('Parede',x,z,w,h,d,m)
wall(0,-11.7,32,.6,5);wall(-15.7,0,.6,22.8,4,'Cal');wall(15.7,0,.6,22.8,2);wall(0,11.7,32,.6,1)
wall(-9.7,-6,11.4,.7,4.8);wall(7.7,-6,15.4,.7,4.8,'Cal');add('Bloco',-2,-6,4,1.5,.7,'Ocre',3.3)
wall(-8,-2.825,.6,5.65);wall(6,-1.825,.6,7.65,3,'Tijolo');wall(-9,5,9,.6,1.35,'Cal');wall(5,6,8,.6,2.4);wall(9,3.85,.6,3.7,2.4)
for(let [x,z,y=0] of [[-5,-4],[-5,-2.35],[-5,-4,1.6],[3,1],[4.65,1],[3,1,1.6],[11,-4],[-11,3],[-8,7]])add('Caixa',x,z,1.6,1.6,1.6,x>0?'Oliva':'Madeira',y)
for(let [x,z] of [[-3,4],[-2,4],[-2.5,3],[2,-5],[3,-5],[10,5]])add('Barril',x,z)
for(let [x,z] of [[-13,-3],[13,-3],[12,9],[-13,9]])add('Palmeira',x,z)
add('Respawn',0,8)
const root=new T.Group();scene.add(root)
const props3d={}
function model(a){
 let g=new T.Group(),{t,x,y,z,w,h,d,m}=a
 g.position.set(x,y,z)
 let b=(...args)=>box(g,...args)
 if(props3d[t]&&playing){
   const mesh=props3d[t].clone()
   const bounds=new T.Box3().setFromObject(mesh),size=bounds.getSize(new V())
   if(t==='Barril'){
     mesh.scale.set(w/size.x,h/size.y,d/size.z)
     const center=bounds.getCenter(new V()).multiply(mesh.scale)
     mesh.position.set(-center.x,h/2-center.y,-center.z)
   }else if(t==='Caixa'){
     mesh.scale.set(w/size.x,h/size.y,d/size.z)
     mesh.position.y=h/2
     mesh.traverse(o=>{if(o.isMesh&&!mesh.userData.textured)o.material=m==='Oliva'?mats.Oliva:mats.Madeira})
   }else mesh.scale.setScalar(h/size.y)
   g.add(mesh)
   if(t==='Caixa'&&!mesh.userData.textured){
     const band=m==='Oliva'?'#424936':'#714728'
     for(const side of [-1,1]){
       b(0,h/2+side*(h/2-.045),0,w+.01,.09,d+.01,band,false)
       for(const edge of [-1,1])b(side*(w/2-.05),h/2,edge*(d/2-.05),.115,h,.115,band,false)
       const brace=b(0,h/2,side*d/2,Math.hypot(w-.18,h-.2),.11,.03,band,false)
       brace.rotation.z=side*Math.atan2(h-.2,w-.18)
     }
   }
 }else if(t==='Barril'){
 for(let [v,r,l,k] of [[.5,.5,1,m],[.08,.52,.07,'#30333b'],[.92,.52,.07,'#30333b'],[.5,.52,.05,'#30333b']]){
 let o=new T.Mesh(new T.CylinderGeometry(r*w/1.04,r*w/1.04,l*h,12),mat(k));o.position.y=v*h;o.castShadow=o.receiveShadow=true;g.add(o)}
 }else if(t==='Palmeira'){
 b(0,h/2,0,w*.48,h,d*.48,'Madeira')
 for(let i=0;i<10;i++){let u=i*2.4,o=b(Math.sin(u),h-.15+i%2*.35,Math.cos(u),.75,.23,2.55,i%2?m:'#445a30');o.rotation.order='YXZ';o.rotation.set(i%2?-.15:.35,u,0)}
 }else if(t==='Respawn'){
 b(0,.05,0,1.1,.1,1.1,'#45dbca');b(0,.95,0,.07,1.8,.07,'#314957');b(.35,1.55,0,.7,.5,.08,'#24f5dc')
 }else{
 b(0,h/2,0,t==="Bloco"?w:w-.06,h,t==="Bloco"?d:d-.06,m)
 if(t==='Parede'){
 b(0,h-.09,0,w,.18,d,'Cal')
 b(0,.15,0,w-.02,.3,d-.02,'Pedra')
 }else if(t==='Caixa'){
 for(let s of [-1,1]){
 b(0,h/2+s*(h/2-.07),0,w,.14,d,'#694328')
 for(let r of [-1,1])b(s*(w/2-.075),h/2,r*(d/2-.075),.15,h,.15,'#67442b')
 }
 }
 }
 return g
}
const outline=new T.Box3Helper(new T.Box3(),0xceff45), handles=new T.Group();scene.add(outline,handles)
for(let i=0;i<4;i++){let o=box(handles,0,0,0,.42,.42,.42,'#bbff24');o.userData.i=i}
function mark(){
 let a=data[selected];outline.visible=!!a&&!playing;handles.visible=outline.visible&&['Parede','Bloco'].includes(a.t)
 if(!outline.visible)return
 outline.box.setFromObject(objects[selected]).expandByScalar(.05)
 handles.children.forEach((o,i)=>o.position.set(a.x+(i<2?(i?1:-1)*a.w/2:0),a.y+a.h+.15,a.z+(i>=2?(i===3?1:-1)*a.d/2:0)))
}
let aimScene
function rebuild(){
 floorMesh.visible=!aimScene||index!==3
 if(!floorMesh.visible){
   root.clear();objects=[aimScene];root.add(aimScene);mark();return
 }
 for(let g of objects)g.traverse(o=>{if(o.geometry?.type==='CylinderGeometry')o.geometry.dispose()})
 root.clear();objects=data.map((a,i)=>{let g=model(a);g.traverse(o=>o.userData.index=i);root.add(g);return g});mark();panel()
}
const state=()=>JSON.stringify(data)
function record(old){if(old!==state()){past.push(old);if(past.length>80)past.shift();future=[];persist()}}
function persist(){if(!editing)return;try{localStorage.setItem(storageKey,state())}catch{notify('Sem espaço local. Salve o JSON.')}}
const eps=1e-6
function extent(a,k){
 if(a.t==='Respawn')return k==='x'?1.4:1.1
 return k==='x'?a.w:a.d
}
function shapes(a){
 if(a.t!=='Palmeira')return [a]
 return [a,{x:a.x,z:a.z,y:a.y+a.h-.6,w:4.7,d:4.7,h:1.15}]
}
function intersects(a,b){
 return shapes(a).some(p=>shapes(b).some(q=>overlaps(p,q)))
}
function overlaps(a,b){
 return a.y<b.y+b.h-eps&&b.y<a.y+a.h-eps&&
 ['x','z'].every(k=>Math.abs(a[k]-b[k])<(extent(a,k)+extent(b,k))/2-eps)
}
function occupied(a){return data.some((b,i)=>i!==selected&&intersects(a,b))}
function slide(item,k,target){
 let other=k==='x'?'z':'x',dir=Math.sign(target-item[k])
 if(!dir)return
 for(let a of shapes(item))for(let obj of data)if(obj!==item)for(let b of shapes(obj)){
 if(a===b||a.y>=b.y+b.h-eps||b.y>=a.y+a.h-eps||Math.abs(a[other]-b[other])>=(extent(a,other)+extent(b,other))/2-eps)continue
 let limit=b[k]-dir*(extent(a,k)+extent(b,k))/2
 if((limit-a[k])*dir>=-eps&&(target-limit)*dir>eps)target=limit
 }
 item[k]=target
}
function place(a){
 let {x,z}=a
 for(let r=0;r<=64;r++){
 for(let j=-r;j<=r;j++)for(let [u,v] of [[j,r],[j,-r],[r,j],[-r,j]]){
 a.x=x+u*.25;a.z=z+v*.25
 if(Math.abs(a.x)+extent(a,'x')/2<=16&&Math.abs(a.z)+extent(a,'z')/2<=12&&!occupied(a))return true
 }
 }
 return false
}
function edit(fn){
 let old=state(),count=data.length,prev=selected;fn()
 let a=data[selected]
 if(a&&(data.length>count?!place(a):occupied(a))){
 data=JSON.parse(old);selected=prev;notify('Espaço ocupado. Ajuste a posição ou a altura.')
 }else record(old)
 rebuild()
}
function historyMove(from,to){if(!from.length)return;to.push(state());data=JSON.parse(from.pop());selected=-1;persist();rebuild()}
$('undo').onclick=()=>historyMove(past,future);$('redo').onclick=()=>historyMove(future,past)
const snap=n=>Math.round(n*4)/4,clamp=T.MathUtils.clamp
function rotate(){let a=data[selected];if(a)edit(()=>{[a.w,a.d]=[a.d,a.w]})}
function remove(){if(selected>=0)edit(()=>{data.splice(selected,1);selected=-1})}
function panel(){
 let a=data[selected],p=$('props')
 p.innerHTML='<small>PROPRIEDADES</small>'
 if(!a){p.innerHTML+='<h3>'+slot+'</h3>'+data.length+' elementos<hr>Selecione um objeto para editar.<br><br>Arraste os cubos verdes para esticar paredes e blocos.<hr>Grade de 25 cm';return}
 p.innerHTML+='<h3>'+a.t+' #'+(selected+1)+'</h3>'
 for(let [k,n] of Object.entries({x:'Posição X',z:'Posição Z',y:'Elevação',w:'Largura',h:'Altura',d:'Fundo'})){
 if('whd'.includes(k)&&['Respawn','Palmeira','Barril'].includes(a.t))continue
 let l=document.createElement('label');l.innerHTML=n+'<input type="number" step=".25" value="'+(+a[k].toFixed(3))+'">';p.append(l)
 l.lastChild.onchange=e=>edit(()=>a[k]=clamp(+e.target.value,'xz'.includes(k)?-16:k==='y'?0:.3,32))
 }
 if(a.t!=='Respawn'){
 let s=document.createElement('select');for(let k in colors)s.add(new Option(k,k));s.value=a.m;p.append(s);s.onchange=()=>edit(()=>a.m=s.value)
 }
 for(let [name,fn] of [['Girar 90°',rotate],['Duplicar',()=>edit(()=>{selected=data.push({...a,x:a.x+1,z:a.z+1})-1})],['Remover',remove]]){
 let btn=document.createElement('button');btn.textContent=name;btn.onclick=fn;p.append(btn)
 }
}
for(let t in types){let btn=document.createElement('button');btn.innerHTML='<b>'+types[t][0]+'</b> '+t;$('items').append(btn);btn.onclick=()=>edit(()=>{add(t,snap(orbit.target.x),snap(orbit.target.z));selected=data.length-1})}
const ray=new T.Raycaster(),plane=new T.Plane(new V(0,1,0),0)
function point(e){ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},cam);return ray.ray.intersectPlane(plane,new V())}
canvas.addEventListener('pointerdown',e=>{
 if(!editing||playing||e.button!==0)return
 point(e)
 orbit.mouseButtons.LEFT=e.altKey||(!ray.intersectObject(root).length&&!(handles.visible&&ray.intersectObjects(handles.children,false).length))?T.MOUSE.ROTATE:null
},true)
function turn(angle){
 let offset=cam.position.clone().sub(orbit.target).applyAxisAngle(new V(0,1,0),angle)
 cam.position.copy(orbit.target).add(offset);orbit.update()
}
function focus(){
 let a=data[selected];if(!a){notify('Selecione um objeto para centralizar');return}
 let center=new V(a.x,a.y+a.h/2,a.z)
 cam.position.add(center.clone().sub(orbit.target));orbit.target.copy(center);orbit.update()
}
$('focus').onclick=focus
$('left').onclick=()=>turn(-Math.PI/4);$('right').onclick=()=>turn(Math.PI/4)
canvas.onpointerdown=e=>{
 if(!editing||playing)return
 if(e.button!==0||orbit.mouseButtons.LEFT===T.MOUSE.ROTATE)return
 let start=point(e),i=handles.visible?ray.intersectObjects(handles.children,false)[0]?.object.userData.i:undefined
 if(i===undefined)selected=ray.intersectObject(root)[0]?.object.userData.index??-1
 mark();panel()
 if(selected>=0&&start){drag={start,i,a:{...data[selected]},old:state()};canvas.setPointerCapture(e.pointerId)}
}
canvas.onpointermove=e=>{
 if(!drag)return
 let p=point(e);if(!p)return
 let {start,i,a}=drag,obj=data[selected];p.sub(start)
 if(i===undefined){
 for(let k of ['x','z'])slide(obj,k,clamp(a[k]+snap(p[k]),-200,200))
 objects[selected].position.set(obj.x,obj.y,obj.z);mark();panel()
 }else{
 let k=i<2?'x':'z',s=i<2?'w':'d',sign=i%2?1:-1
 let size=clamp(a[s]+sign*snap(p[k]),.3,32)
 let next={...a,[s]:size,[k]:a[k]+sign*(size-a[s])/2}
 if(occupied(next)){notify('Limite de colisão');return}
 Object.assign(obj,next);rebuild()
 }
}
canvas.onlostpointercapture=canvas.onpointerup=()=>{if(drag)record(drag.old);drag=null}
$('save').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([state()],{type:'application/json'}));a.download=slot+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
$('openMap').onclick=()=>$('file').click()
function parse(raw){let d=JSON.parse(raw);if(!Array.isArray(d)||d.length>1500||!d.every(a=>Object.hasOwn(types,a.t)&&Object.hasOwn(colors,a.m)&&['x','y','z','w','h','d'].every(k=>Number.isFinite(a[k])&&Math.abs(a[k])<=200&&(!'whd'.includes(k)||a[k]>0))))throw Error()
 // Upgrade only unchanged joints from the first demo layout.
 const legacy=[[1,-15.7,0,.6,24],[2,15.7,0,.6,24],[4,-10,-6,12,.7],[5,8,-6,16,.7],[7,-8,-3,.6,6],[8,6,-2,.6,8],[11,9,4,.6,4]]
 if(d.length>=32&&legacy.every(([i,x,z,w,depth])=>{let a=d[i];return a.t==='Parede'&&a.x===x&&a.z===z&&a.w===w&&a.d===depth})){
 let demo=JSON.parse(original)
 for(let [i] of legacy)for(let k of ['x','z','w','d'])d[i][k]=demo[i][k]
 }
 return d}
$('file').onchange=async e=>{try{let d=parse(await e.target.files[0].text());edit(()=>{data=d;selected=-1});home()}catch{alert('Mapa inválido. Use um JSON do editor.')}e.target.value=''}

import sim from './sim.cjs'
import {initModels,assetURL} from './model-source.js'
import {makeBlade,names as bladeNames,setFinish} from './blades.js'
import {collapse} from './ragdoll.js'
import {makeImpacts} from './impacts.js'
import {initializeApp} from 'firebase/app'
import {getAuth,onAuthStateChanged,signInWithCustomToken,signOut} from 'firebase/auth'
import {doc,getFirestore,runTransaction,serverTimestamp} from 'firebase/firestore'
import {firebaseConfig} from './firebase-config.js'
import {consumeSteamCode,createSteamPkce} from './steam-auth-client.cjs'
const steamCallbackCode=consumeSteamCode()
const firebaseApp=initializeApp(firebaseConfig),auth=getAuth(firebaseApp),db=getFirestore(firebaseApp)
const STEAM_AUTH_URL='https://steam-auth.r-teixeira.workers.dev'
const impacts=makeImpacts(scene)
let selectedBlade=0,rag=null
try{selectedBlade=Number(localStorage.getItem('clutch-blade'))||0}catch{}
if(!bladeNames[selectedBlade])selectedBlade=0
import {createSound} from './sound.js'
let sound,inspect=0,lastGun=-1,cycle=0,deathAge=0,stepDistance=0,attackAge=10,reloadTap=false
let dropTap=false,useTap=false,feedTime=0,localBlocks=[],isLan=false
const original=state(),serverBase=(window.CLUTCH_SERVER_URL||location.origin).replace(/\/+$/,''),api=path=>serverBase+path,online=['http:','https:'].includes(location.protocol),arenas=sim.names.map((_,i)=>sim.arena(i))
let steamUser=null,authReady=false,steamLoginBusy=!!steamCallbackCode,steamExchangeSucceeded=false,steamExchangePromise=null,resolveAuthReady
const authStateReady=new Promise(resolve=>resolveAuthReady=resolve)
let secondary=false,tapped=false,editing=false,index=0,adminToken='',socket=null,connectionPending=false,connectionRequiresSteam=false,connectionGeneration=0,match=null,me=0,third=false,yaw=0,pitch=0,gun=0,firing=false,zoom=0,hurtTime=0,round=0,acc=0,audio
const keys=new Set(),menuCam=new T.PerspectiveCamera(38,1,.03,100)
const ui=(id,visible)=>$(id).hidden=!visible
const text=(id,str)=>{if($(id).textContent!==str)$(id).textContent=str}
let sensitivity=1,scoped=.45
function setSense(value,scope,feedback=false){
 sensitivity=clamp(Math.round(value*100)/100||1,.1,4)
 scoped=clamp(Math.round(scope*100)/100||.45,.1,2)
 $('sense').value=sensitivity;$('scoped').value=scoped
 text('senseVal',sensitivity.toFixed(2)+'×');text('scopeVal',scoped.toFixed(2)+'×')
 try{localStorage.setItem('cs-mouse',JSON.stringify([sensitivity,scoped]))}catch{}
 if(feedback)notify('Sensibilidade '+sensitivity.toFixed(2)+'×')
}
try{setSense(...JSON.parse(localStorage.getItem('cs-mouse')||'[1,0.45]'))}catch{setSense(1,.45)}
const settings=$('mouse')
const viewDefaults={fov:74,weaponX:0,weaponY:0,weaponZ:0}
const view={...viewDefaults}
function setView(id,value){
 const input=$(id)
 input.value=Number.isFinite(value)?value:viewDefaults[id]
 const n=view[id]=input.valueAsNumber
 const sign=n>0?'+':''
 const label=id==='weaponZ'?(n===0?'Neutra':Math.abs(n)+' cm '+(n<0?'mais perto':'mais longe')):
   id==='weaponX'||id==='weaponY'?sign+n+' cm':n+'°'
 text(id+'Val',label)
 input.setAttribute('aria-valuetext',label)
 try{localStorage.setItem('cs-'+id,n)}catch{}
}
for(const id in view){
 let value=viewDefaults[id]
 try{value=Number(localStorage.getItem('cs-'+id)??value)}catch{}
 setView(id,value)
 $(id).oninput=()=>setView(id,$(id).valueAsNumber)
}
$('defaults').onclick=()=>{
 setSense(1,.45)
 for(const id in viewDefaults)setView(id,viewDefaults[id])
}
$('sense').oninput=$('scoped').oninput=()=>setSense(+$('sense').value,+$('scoped').value)
let previewDrag=false,previousThird=false
function openSettings(){
 if(settings.open)return
 settingsTab(false)
 settings.classList.toggle('live',playing)
 text('viewState',playing?(socket?'ONLINE · AO VIVO':'PRÉVIA AO VIVO'):'SALVO NO NAVEGADOR')
 text('resume',playing?'Voltar ao jogo':'Concluir')
 text('viewHelp',playing?
   (socket?'A partida continua. ':'')+'Arraste na arena para testar. Com a AWP, use o botão direito para testar a luneta. M para voltar.':
   'Na partida, pressione M para ajustar e testar. Ajuste a distância para aproximar a arma.')
 if(playing){
   previousThird=third
   third=false
   keys.clear();gun=null;inspect=0
   firing=tapped=useTap=dropTap=reloadTap=false;zoom=0
 }
 settings.showModal()
 if(playing&&document.pointerLockElement)document.exitPointerLock()
}
function closeSettings(){
 previewDrag=false;zoom=0
 settings.close()
 if(playing){
   third=previousThird
   if(!document.pointerLockElement)lock()
 }
}
$('settings').onclick=openSettings
settings.onsubmit=e=>{e.preventDefault();closeSettings()}
settings.oncancel=e=>{e.preventDefault();closeSettings()}
settings.oncontextmenu=e=>e.preventDefault()
settings.onpointerdown=e=>{
 if(!playing||!$('knifePanel').hidden||e.target!==settings||![0,2].includes(e.button))return
 const rect=settings.getBoundingClientRect()
 if(e.clientX>=rect.left&&e.clientX<=rect.right&&e.clientY>=rect.top&&e.clientY<=rect.bottom)return
 e.preventDefault()
 settings.setPointerCapture(e.pointerId)
 previewDrag=true
 zoom=e.button===2&&sim.sniper(match.players[me].gun)?1:0
}
settings.onlostpointercapture=settings.onpointercancel=settings.onpointerup=()=>{
 if(previewDrag){previewDrag=false;zoom=0}
}
const desc=['Pátio aberto com arcos e cobertura baixa.','Contêineres e corredores de curta distância.','Passagens estreitas entre torres de concreto.','Duelo de longa distância entre caixas de madeira.']
const display=(parent,x,y,z,w,h,d,c)=>box(parent,x,y,z,w,h,d,c,false)
const worldModels=new Map(),knifeMeshes=[]
function worldWeapon(id){
 const root=new T.Group()
 root.flash=new T.Group()
 if(id===3){
   root.blades=bladeNames.map((_,i)=>makeBlade(i))
   root.add(...root.blades)
   root.choose=(idx,draw=0,time=0)=>{
     root.blades.forEach((blade,i)=>blade.visible=i===idx)
     root.blades[idx].animate(draw,time)
   }
   root.choose(0)
 }else{
   root.flash=new T.Mesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffdb83}))
   root.flash.scale.set(.075,.075,.147).multiplyScalar([10,14].includes(id)?.19:1)
   root.flash.visible=false
 }
 function update(){
   if(id===3){
     knifeMeshes.forEach((mesh,i)=>{
       const blade=root.blades[i]
       if(!blade.userData.local){blade.install(mesh);blade.userData.local=true}
     })
   }else if(!root.userData.local&&worldModels.has(id)){
     const model=worldModels.get(id).clone()
     const bounds=new T.Box3().setFromObject(model)
     root.clear()
     root.add(model,root.flash)
     root.userData.local=true
     root.userData.grip=worldModels.get(id).userData.grip
     root.flash.position.copy(worldModels.get(id).userData.tip)
     root.userData.ground=-bounds.min.x
     root.userData.center=-bounds.getCenter(new V()).z
   }
 }
 root.refresh=update
 update()
 return root
}
function refreshWorld(){
 for(const actor of [...actors,hero]){
   actor.guns.forEach(g=>g.refresh())
   actor.animateAgent?.(0,0)
 }
 pickups.children.forEach(g=>g.children[0].refresh())
}
const pickups=new T.Group(),pool=sim.guns.map(()=>[])
scene.add(pickups)
function showDrops(p){
 const focus=sim.nearest({drops:match.drops,blocks:localBlocks},p,yaw,pitch)
 const used=pool.map(()=>0)
 pickups.visible=true
 pickups.children.forEach(g=>g.visible=false)
 for(let d of match.drops){
   let idx=used[d.id]++,g=pool[d.id][idx]
   if(!g){
     g=pool[d.id][idx]=new T.Group()
     const model=worldWeapon(d.id)
     model.rotation.z=Math.PI/2;model.position.z=sim.slot(d.id)===0?.27:.13
     g.add(model)
     g.marker=new T.Mesh(new T.RingGeometry(.42,.435,32),new T.MeshBasicMaterial({color:0xceff52,side:T.DoubleSide}))
     g.marker.rotation.x=-Math.PI/2;g.marker.position.y=-.071
     g.add(g.marker);pickups.add(g)
   }
   const model=g.children[0],land=d.flight?smooth(d.flight.t/.46):1
   if(d.id===3)model.choose(d.blade??0)
   model.rotation.z=land*Math.PI/2
   model.position.z=land*(model.userData.center??(sim.slot(d.id)===0?.27:.13))
   g.visible=true;g.position.set(d.x,d.y+(model.userData.ground??.083)+.006,d.z)
   g.marker.position.y=d.y+.012-g.position.y
   g.rotation.set((1-land)*Math.sin(land*Math.PI)*1.3,d.angle+land*Math.PI/2,0,'YXZ')
   g.marker.visible=d===focus&&!d.flight
 }
 ui('pickup',!!focus&&!!document.pointerLockElement&&!inspect&&!zoom)
 if(focus)showLabel('pickup',focus.id,focus.blade,'E  ·  Pegar '+itemName(focus.id,focus.blade)+'   ['+(sim.slot(focus.id)+1)+']')
}
function playerModel(){
 const g=new T.Group()
 g.guns=sim.guns.map((_,id)=>{
   const w=worldWeapon(id)
   w.rotation.y=.26;w.visible=id===11;g.add(w)
   return w
 })
 scene.add(g)
 return g
}
const rim=new T.DirectionalLight(0xffe7cf,1.15);rim.position.set(-4,4,6);scene.add(rim)
const actors=[playerModel(),playerModel()],hero=playerModel()
let showHands=false
const gunCam=new T.PerspectiveCamera(74,1,.01,5)
hero.guns[11].visible=false;hero.guns[8].visible=true
const sprites={8:'ak47',9:'m4a1',10:'m4a1_silencer',11:'deagle',12:'awp',13:'glock',14:'usp_silencer'}
const knifeSprites=['knife_karambit','knife_butterfly','bayonet']
const knifeModels=[]
import {loadFirearms,loadRig,updateRig,rigScene,viewMuzzle,viewBarrel,restBarrel} from './local-hands.js'
import {loadAgents} from './agents.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
let firstFrameReady=false
async function loadEquipment(){
 await initModels()
 const loader=new GLTFLoader()
 const local=assetURL('/local/ak47.svg').startsWith('/')
 if(local)document.body.classList.add(['localhost','127.0.0.1'].includes(location.hostname)?'localHud':'onlineHud')
 text('modelStatus','Carregando personagens e equipamentos…')
 setupKnives()
 const artwork=[...Object.values(sprites),...knifeSprites].map(name=>assetURL('/local/'+name+'.svg'))
 if(local)for(const name of ['scope_circle_png','scope_lens_tga','scope_line_blur_tga'])artwork.push(assetURL('/local/'+name+'.png'))
 const images=artwork.map(src=>{
   const img=new Image()
   img.src=src
   return img.decode()
 })
 const guns=loadFirearms((id,model)=>{worldModels.set(id,model);refreshWorld()})
 const characters=loadAgents(loader,actors,hero)
 const knives=['karambit','butterfly','bayonet'].map(async(name,i)=>{
   const model=await loader.loadAsync(assetURL('/weapon_knife_'+name+'.glb'))
   knifeModels[i]=model.scene
   const mesh=model.scene.getObjectByProperty('isMesh',true)
   knifeMeshes[i]=mesh;refreshWorld()
   setFinish(model.scene,finishes[i])
   $('blades').children[i].dataset.local='true'
   await loadRig(i,name,model.scene)
   $('blades').children[i].dataset.rig='true'
 })
 const props=[]
 const aimButton=$('choices').children[3]
 aimButton.disabled=true
 props.push(loader.loadAsync(assetURL('/local/aim_map.glb')).then(({scene:level})=>{
   level.position.set(-284*.0254,-112*.0254,-244*.0254)
   const sky=[]
   level.traverse(o=>{
     if(!o.isMesh)return
     if(o.material.name==='sky_aim_map'){sky.push(o);return}
     o.castShadow=!o.material.transparent
     o.receiveShadow=true
   })
   sky.forEach(o=>o.removeFromParent())
   batchStatic(level)
   aimScene=level
   aimButton.disabled=false
 }).catch(error=>{console.error(error);aimButton.title='Mapa ausente no pacote local'}))
 if(local)
 for(const [type,file] of [['Barril','plastic_barrel_1'],['Caixa','italy_wood_crate_1'],['Palmeira','palm_tree_01']]){
   props.push(loader.loadAsync(assetURL('/local/'+file+'.glb')).then(({scene:asset})=>{
     let n=0
     asset.traverse(o=>{
       if(!o.isMesh)return
       o.castShadow=o.receiveShadow=true
       if(o.material.map){
         asset.userData.textured=true
         o.material.map.anisotropy=4
         if(type==='Palmeira'){
           o.material.side=T.DoubleSide
           o.material.alphaTest=.45
           o.material.transparent=false
         }
         return
       }
       o.material=type==='Caixa'?mats.Madeira:new T.MeshLambertMaterial({color:n++?0x61883d:0x827052,side:T.DoubleSide})
     })
     props3d[type]=asset
   }))
 }
 const tasks=[hud.load(),guns,characters,...knives,...props,Promise.all(images)]
 let done=0
 await Promise.all(tasks.map(async task=>{
   await task
   const fraction=++done/(tasks.length+1)
   $('loadBar').style.transform='scaleX('+fraction+')'
   text('loadCount',Math.round(fraction*100)+'%')
 }))
 text('modelStatus','Preparando a arena…')
}
function itemName(id,blade=0){return id===3?'Faca · '+bladeNames[blade]:sim.guns[id].name}
function icon(id,blade=0){
 const img=new Image();img.src=assetURL('/local/'+(id===3?knifeSprites[blade]:sprites[id])+'.svg');img.alt='';img.className='gunIcon';return img
}
function showLabel(key,id,blade,label){
 const el=$(key),signature=id+'-'+blade+'-'+label
 if(el.dataset.signature===signature&&el.firstElementChild)return
 el.dataset.signature=signature;el.replaceChildren(icon(id,blade),label)
}
const finish=$('finish')
const finishes=bladeNames.map((_,i)=>{
 let index=0
 try{index=Number(localStorage.getItem('clutch-finish-'+i))}catch{}
 if(!finish.options[index])index=0
 return index
})
finish.selectedIndex=finishes[selectedBlade]
finish.onchange=()=>{
 const index=finishes[selectedBlade]=finish.selectedIndex
 if(knifeModels[selectedBlade])setFinish(knifeModels[selectedBlade],index)
 try{localStorage.setItem('clutch-finish-'+selectedBlade,index)}catch{}
}
function setupKnives(){
bladeNames.forEach((name,i)=>{
 const button=document.createElement('button')
 button.type='button'
 button.setAttribute('aria-label',name)
 button.append(icon(3,i),name);button.setAttribute('aria-pressed',i===selectedBlade)
 button.onclick=()=>{
   selectedBlade=i;finish.selectedIndex=finishes[i]
   if(playing&&!socket){
     const player=match.players[me]
     player.blade=player.preference=i
   }
   Array.from($('blades').children).forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
   try{localStorage.setItem('clutch-blade',i)}catch{}
 }
 $('blades').append(button)
})
}
function settingsTab(knives){
 $('knifePanel').hidden=!knives
 $('viewPanel').hidden=knives
 $('defaults').hidden=knives
 $('viewTab').setAttribute('aria-selected',!knives)
 $('knifeTab').setAttribute('aria-selected',knives)
 previewDrag=false;zoom=0
}
$('viewTab').onclick=()=>settingsTab(false)
$('knifeTab').onclick=()=>settingsTab(true)
for(const tab of [$('knifeTab'),$('viewTab')]){
 tab.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight'].includes(e.key))return
   e.preventDefault()
   const next=tab===$('viewTab')?$('knifeTab'):$('viewTab')
   next.click();next.focus()
 }
}
$('settings').disabled=true
$('retryLoad').onclick=()=>location.reload()
const reverseGrip=new T.Quaternion().setFromEuler(new T.Euler(.08,-1.61,Math.PI-.13,'YXZ')).premultiply(new T.Quaternion().setFromAxisAngle(new V(0,0,1),-.54))
const inspectGrip=new T.Quaternion().setFromAxisAngle(new V(0,0,1),-.34)
  .multiply(new T.Quaternion(-.5,-.5,-.5,.5))

function preview(i){
 index=i;data=structuredClone(arenas[i]);selected=-1;rebuild()
 if(i!==3)floorMesh.material=mat(['Areia','Pedra','Cal'][i])
 objects.forEach((o,j)=>o.visible=data[j].t!=='Respawn')
 Array.from($('choices').children).forEach((b,j)=>b.classList.toggle('active',i===j));text('desc',desc[i])
}
sim.names.forEach((n,i)=>{let b=document.createElement('button');b.textContent=n;b.onclick=()=>{if(!socket)preview(i)};$('choices').append(b)})
function menu(){
 editing=playing=false;orbit.enabled=false;hero.visible=true;showHands=false;actors.forEach(a=>a.visible=false)
 ui('match',false);ui('cross',false);ui('ui',false);ui('menu',true);ui('roomWait',false);preview(index)
}
function syncAccount(){
 const loggedIn=authReady&&!!auth.currentUser,canPlay=loggedIn&&!!steamUser
 text('steamState',!authReady?'Verificando sessão…':canPlay?'Steam conectado. Você pode criar ou entrar em salas.':
   'Visitante: pode entrar em sala com código; Steam é necessária para criar uma sala.')
 text('steamLabel',steamLoginBusy?'Conectando…':'Entrar com Steam')
 $('steam').disabled=steamLoginBusy
 $('create').disabled=!canPlay
 $('join').disabled=false
 $('logout').hidden=!loggedIn
 $('loginLogout').hidden=!loggedIn
}
async function ensurePlayerProfile(user){
 if(!/^765\d{14}$/.test(user.uid))throw Error('O SteamID recebido não é válido.')
 const reference=doc(db,'players',user.uid)
 await runTransaction(db,async transaction=>{
   const snapshot=await transaction.get(reference)
   if(snapshot.exists()){
     const existing=snapshot.data().steamId
     if(existing&&existing!==user.uid)throw Error('O perfil Steam existente não corresponde ao usuário.')
     return
   }
   transaction.set(reference,{steamId:user.uid,createdAt:serverTimestamp()})
 })
}
onAuthStateChanged(auth,user=>{
 steamUser=user&&/^765\d{14}$/.test(user.uid)?user:null
 authReady=true
 resolveAuthReady()
 syncAccount()
 if(!user&&connectionRequiresSteam&&!playing&&(socket||connectionPending))disconnect()
 if(steamUser){
   if(firstFrameReady&&(!steamCallbackCode||steamExchangeSucceeded))lobby(true)
   ensurePlayerProfile(steamUser).catch(error=>{
     console.warn('Player profile initialization failed:',error.code||error.name||'unknown')
     text('authStatus','Login concluído, mas não foi possível preparar o perfil. Tente novamente mais tarde.')
   })
 }else if(user){
   text('authStatus','A conta atual não é Steam. Saia dela antes de conectar sua conta Steam.')
 }
})
async function exchangeSteamCallback(){
 if(!steamCallbackCode||steamExchangePromise)return steamExchangePromise
 steamExchangePromise=(async()=>{
   try{
     await authStateReady
     const verifier=sessionStorage.getItem('steam_verifier')
     if(!verifier)throw Error('A verificação do login expirou. Tente entrar novamente.')
     const response=await fetch(STEAM_AUTH_URL+'/exchange',{
       method:'POST',
       headers:{'Content-Type':'application/json'},
       body:JSON.stringify({code:steamCallbackCode,verifier}),
       signal:AbortSignal.timeout(15000)
     })
     let result
     try{result=await response.json()}catch{throw Error('Resposta inválida do serviço de autenticação Steam.')}
     if(!response.ok)throw Error(typeof result.error==='string'?result.error:'Não foi possível concluir o login Steam.')
     if(typeof result.token!=='string'||typeof result.steamId!=='string'||!/^765\d{14}$/.test(result.steamId))
       throw Error('Resposta incompleta do serviço de autenticação Steam.')
     if(auth.currentUser&&auth.currentUser.uid!==result.steamId)
       throw Error('Já existe outra conta conectada. Saia dela antes de entrar com esta conta Steam.')
     const credential=await signInWithCustomToken(auth,result.token)
     if(credential.user.uid!==result.steamId){
       await signOut(auth)
       throw Error('A identidade Steam retornada não corresponde à conta autenticada.')
     }
     steamExchangeSucceeded=true
     text('authStatus','Login Steam concluído.')
     if(firstFrameReady)lobby(true)
   }catch(error){
     console.warn('Steam sign-in failed:',error.code||error.name||'unknown')
     text('authStatus',error.message||'Não foi possível entrar com Steam.')
   }finally{
     try{sessionStorage.removeItem('steam_verifier')}catch{}
     steamLoginBusy=false
     syncAccount()
   }
 })()
 return steamExchangePromise
}
function lobby(on){ui('login',!on);ui('lobby',on);ui('roomWait',false);ui('credit',!on);if(on)syncAccount()}
$('enter').onclick=()=>lobby(true)
$('steam').onclick=async()=>{
 if(steamLoginBusy)return
 steamLoginBusy=true;syncAccount();text('authStatus','Preparando login Steam…')
 try{
   const {verifier,challenge}=await createSteamPkce()
   sessionStorage.setItem('steam_verifier',verifier)
   location.assign(STEAM_AUTH_URL+'/login?challenge='+encodeURIComponent(challenge))
 }catch(error){
   steamLoginBusy=false;syncAccount()
   text('authStatus','Não foi possível iniciar o login Steam. Verifique o navegador e tente novamente.')
   console.warn('Steam login initiation failed:',error.name||'unknown')
 }
}
async function logout(){
 try{await signOut(auth);lobby(false);text('authStatus','Sessão encerrada.')}
 catch(error){console.warn('Firebase sign-out failed:',error.code||error.name||'unknown');text('authStatus','Não foi possível encerrar a sessão. Tente novamente.')}
}
$('logout').onclick=$('loginLogout').onclick=logout
if(steamCallbackCode)void exchangeSteamCallback()
$('help').onclick=()=>$('keys').showModal()
$('admin').onclick=()=>{
 if(!online){text('guide','Inicie o servidor com npm start e abra http://127.0.0.1:3080 para usar o editor.');$('secret').disabled=true}
 $('auth').showModal()
}
$('cancel').onclick=()=>$('auth').close()
$('check').onsubmit=async e=>{
 e.preventDefault();if(!online)return
 adminToken=$('secret').value;$('secret').value=''
 try{
 let r=await fetch(api('/admin'),{method:'POST',headers:{Authorization:'Bearer '+adminToken}})
 if(!r.ok)throw Error()
 $('auth').close();editArena(index===3?0:index)
 }catch{adminToken='';text('guide','Acesso negado. Confira a chave do terminal.')}
}
function editArena(i){
 if(!adminToken)return
 if(editing)persist()
 preview(i);storageKey='x1-draft-'+i;slot=sim.names[i]
 try{if(localStorage[storageKey])data=parse(localStorage[storageKey])}catch{}
 past=[];future=[];editing=orbit.enabled=true;hero.visible=false;ui('menu',false);ui('ui',true)
 rebuild();home();$('library').close()
}
$('maps').onclick=()=>{
 $('mapList').replaceChildren()
 sim.names.slice(0,3).forEach((n,i)=>{let b=document.createElement('button');b.textContent=n;b.onclick=()=>editArena(i);$('mapList').append(b)})
 $('library').showModal()
}
$('publish').onclick=async()=>{
 let i=index,raw=state()
 try{
 let r=await fetch(api('/arena/'+i),{method:'POST',body:raw,headers:{Authorization:'Bearer '+adminToken}})
 if(r.ok)arenas[i]=JSON.parse(raw)
 notify(await r.text())
 }catch{notify('Servidor indisponível')}
}
$('exitEdit').onclick=()=>{persist();adminToken='';menu();lobby(true)}
menu()
async function loadArenas(){
 if(!online)return
 try{
   const response=await fetch(api('/arenas'),{signal:AbortSignal.timeout(8000)})
   if(!response.ok)throw Error('Arena server returned '+response.status)
   const maps=await response.json()
   maps.slice(0,3).forEach((a,i)=>arenas[i]=parse(JSON.stringify(a)))
   preview(index)
 }catch{text('net','Servidor indisponível. Treino local liberado.')}
}
Promise.all([loadEquipment(),loadArenas()]).then(()=>{
 firstFrameReady=true
 if(steamUser&&(!steamCallbackCode||steamExchangeSucceeded))lobby(true)
}).catch(error=>{
 console.error(error)
 text('modelStatus','Falha ao carregar o jogo. Verifique os arquivos locais.')
 ui('retryLoad',true)
})
function control(){
 let k=s=>+keys.has(s)
 let alt=secondary,fire=firing||tapped,reload=reloadTap,use=useTap,drop=dropTap,request=gun
 secondary=tapped=reloadTap=dropTap=useTap=false;gun=null
 return {ready:!!document.pointerLockElement||settings.open,blade:selectedBlade,inspect,yaw,pitch,gun:request,use,drop,fire,secondary:alt,zoom:!!zoom,f:k('KeyW')-k('KeyS'),r:k('KeyD')-k('KeyA'),duck:k('ControlLeft')||k('ControlRight')||k('KeyC'),slow:k('ShiftLeft'),jump:k('Space'),reload}
}
function resetRound(){
 $('killMark').hidden=true
 hud.reset()
 impacts.clear()
 rag?.dispose();rag=null
 remotePose=null;round=match.round;let p=match.players[me];yaw=p.yaw;pitch=-.028;gun=null;secondary=tapped=reloadTap=dropTap=useTap=false;zoom=0;hurtTime=0;firing=false
 inspect=cycle=deathAge=stepDistance=0;lastGun=-1;attackAge=10
}
let lockSession=0,gameFullscreen=false,keyboardCaptured=false
function confirmExit(event){
 if(!playing)return
 event.preventDefault()
 event.returnValue=true
}
function unlockMovement(){
 lockSession++
 if(keyboardCaptured)navigator.keyboard?.unlock?.()
 keyboardCaptured=false
 if(gameFullscreen&&document.fullscreenElement===document.documentElement)
   document.exitFullscreen().catch(()=>{})
 gameFullscreen=false
}
async function lock(){
 const session=++lockSession
 // Pointer lock needs the same click, before fullscreen consumes its activation.
 canvas.requestPointerLock?.()?.catch(()=>{})
 ui('keyWarning',true)
 if(!navigator.keyboard?.lock||!document.fullscreenEnabled)return
 try{
   if(!document.fullscreenElement){
     gameFullscreen=true
     await document.documentElement.requestFullscreen()
   }
   if(session!==lockSession||!playing){
     if(!playing&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})
     return
   }
   await navigator.keyboard.lock(['KeyW','KeyA','KeyS','KeyD'])
   if(session!==lockSession||!playing||!document.fullscreenElement){
     if(!playing||!document.fullscreenElement)navigator.keyboard.unlock()
     return
   }
   keyboardCaptured=true
   ui('keyWarning',false)
 }catch{
   if(playing&&session===lockSession)ui('keyWarning',true)
 }
}
document.addEventListener('fullscreenchange',()=>{
 if(!document.fullscreenElement&&playing){
   unlockMovement()
   ui('keyWarning',true)
 }
})
function soundInit(){if(window.AudioContext){audio??=new AudioContext();sound??=createSound(audio);sound.volume(+$('masterVol').value/100);audio.resume()}}
const targetBoard=new T.Group(),woodPanel=new T.Group()
scene.add(targetBoard,woodPanel)
targetBoard.visible=woodPanel.visible=false
display(targetBoard,0,.35,0,.16,.7,.16,'#404953')
display(targetBoard,0,1.063,0,.69,.71,.13,'#f0e8cd')
display(targetBoard,0,1.62,0,.43,.4,.13,'#ed5732')
for(const side of [-1,1]){
 display(targetBoard,0,1.08,side*.075,.34,.34,.026,'#e34e26')
 display(targetBoard,0,1.08,side*.095,.16,.16,.024,'#fff1c1')
 display(targetBoard,0,1.62,side*.075,.15,.15,.026,'#302f34')
}
display(woodPanel,0,.97,0,1.22,1.94,.12,'Madeira')
function toggleTarget(){
 const mode=[3,2,0,1][match.target]
 if(!sim.targetMode(match,mode)){notify('Afaste-se da área de treino para alternar o alvo.');return}
 impacts.clear()
 const q=match.players[1]
 targetBoard.position.set(q.x,q.y,q.z)
 targetBoard.rotation.y=Math.abs(match.starts[0].x-q.x)>Math.abs(match.starts[0].z-q.z)?Math.PI/2:0
 woodPanel.visible=!!match.panel
 if(match.panel){
   const a=match.panel
   woodPanel.position.set(a.x,a.y,a.z);woodPanel.rotation.y=targetBoard.rotation.y
 }
}
function start(id=0,free=false,roundLimit=5){
 try{match=sim.game(data,free,roundLimit)}catch(e){alert(e.message);return}
 localBlocks=match.blocks;feedTime=0;isLan=!!socket;$('feed').replaceChildren()
 me=id;playing=true;rebuild();orbit.enabled=false;hero.visible=false;third=false;acc=0;keys.clear();resetRound()
 window.addEventListener('beforeunload',confirmExit)
 ui('keyWarning',true)
 for(let k of ['menu','ui','tip'])ui(k,false)
 ui('match',true);ui('cross',true);mark()
 objects.forEach((o,j)=>o.visible=data[j].t!=='Respawn')
 document.activeElement.blur();if(!socket){soundInit();lock()}
}
function disconnect(){
 connectionGeneration++;connectionPending=false
 connectionRequiresSteam=false
 let s=socket;socket=null;s?.close();text('net','');$('free').disabled=$('solo').disabled=$('admin').disabled=false
}
function leave(){
 if(settings.open){previewDrag=false;settings.close()}
 impacts.clear()
 targetBoard.visible=woodPanel.visible=false
 rag?.dispose();rag=null
 pickups.visible=false;playing=false;disconnect();if(document.pointerLockElement)document.exitPointerLock()
 window.removeEventListener('beforeunload',confirmExit)
 unlockMovement()
 firing=false;zoom=0;keys.clear()
 if(editing){orbit.enabled=true;actors.forEach(a=>a.visible=false);showHands=false;ui('match',false);ui('cross',false);ui('ui',true);rebuild()}
 else{menu();lobby(true)}
}
$('solo').onclick=$('play').onclick=()=>start()
$('free').onclick=()=>start(0,true)
$('back').onclick=()=>{disconnect();lobby(false)}
async function connect(create,roundLimit=5){
 if(!online){text('net','Para jogar em rede, execute Iniciar-LAN.cmd e use o endereço do servidor.');return}
 if(connectionPending||socket)return
 const user=auth.currentUser
 const canAuthenticate=authReady&&!!steamUser&&user===steamUser
 if(create&&!canAuthenticate){text('net','Entre com Steam para criar uma sala.');return}
 disconnect();soundInit()
 connectionPending=true
 connectionRequiresSteam=!!canAuthenticate
 const generation=connectionGeneration
 $('free').disabled=$('solo').disabled=$('admin').disabled=true
 let token
 try{if(canAuthenticate)token=await user.getIdToken()}
 catch(error){
   if(generation===connectionGeneration){connectionPending=false;connectionRequiresSteam=false;$('free').disabled=$('solo').disabled=$('admin').disabled=false}
   console.warn('Firebase ID token request failed:',error.code||error.name||'unknown')
   text('net','Não foi possível validar a sessão Steam. Tente entrar novamente.')
   return
 }
 if(generation!==connectionGeneration||canAuthenticate&&auth.currentUser!==user){
   if(generation===connectionGeneration){connectionPending=false;$('free').disabled=$('solo').disabled=$('admin').disabled=false}
   text('net','A sessão Steam mudou. Tente novamente.')
   return
 }
 connectionPending=false
 const endpoint=new URL(serverBase)
 endpoint.protocol=endpoint.protocol==='https:'?'wss:':'ws:'
 let s=socket=new WebSocket(endpoint)
 const request=create?
   {create:true,map:index,rounds:roundLimit,token}:
   {join:$('code').value.toUpperCase().trim(),token}
 s.onopen=()=>s.send(JSON.stringify(request))
 s.onmessage=e=>{
 if(s!==socket)return
 let m=JSON.parse(e.data)
 if(m.error){disconnect();text('net',m.error)}
 if(m.code){
   text('roomCode',m.code);text('roomWaitInfo',sim.names[index]+' · '+m.rounds+' rounds')
   ui('lobby',false);ui('roomWait',true);ui('credit',false)
 }
 if(m.start&&m.index===3&&!aimScene){socket.close();notify('Mapa ausente no pacote local');return}
 if(m.start){arenas[m.index]=m.map;preview(m.index);ui('roomWait',false);start(m.i,false,m.rounds);match.waiting=true}
 if(Number.isFinite(m.pong))latency=Math.round(performance.now()-m.pong)
 if(m.snap){match=m.snap;match.blocks=localBlocks;if(round!==match.round)resetRound();events()}
 if(m.left&&!playing){disconnect();lobby(true);text('net','A sala foi encerrada.')}
 }
 s.onclose=()=>{if(s===socket){
   if(playing&&!match.over)leave()
   else{
     disconnect()
     if(!playing&&!$('roomWait').hidden)lobby(true)
     text('net','Sala encerrada.')
   }
 }}
}
$('create').onclick=()=>{
 if(!authReady||!steamUser||auth.currentUser!==steamUser){text('net','Entre com Steam para criar uma sala.');return}
 text('roomMap',sim.names[index]+' · '+$('roundLimit').value+' rounds')
 $('roomSetup').showModal()
}
$('cancelRoom').onclick=()=>$('roomSetup').close()
$('confirmRoom').onclick=()=>{
 const rounds=Number($('roundLimit').value)
 $('roomSetup').close()
 connect(true,rounds)
}
$('roundLimit').onchange=()=>text('roomMap',sim.names[index]+' · '+$('roundLimit').value+' rounds')
$('join').onclick=()=>connect(false)
document.onpointerlockchange=()=>{
 if(!document.pointerLockElement&&playing&&!settings.open&&(!socket||match.over))leave()
}
canvas.onmousedown=e=>{
 if(!playing||settings.open)return
 if(!document.pointerLockElement){lock();return}
 if(!match.players[me].hp)return
 inspect=0
 if(e.button===0)tapped=firing=true
 const p=match.players[me]
 if(e.button===2&&p.hp&&p.gun!==3&&!p.reload){
   const w=sim.guns[p.gun]
   if(w.zoomLevels)zoom=(zoom+1)%(w.zoomLevels+1)
   else if(w.burstMode)secondary=true
 }
}
onmouseup=e=>{
 if(e.button===0)firing=false
 if(e.button===2&&playing&&!sim.sniper(match.players[me].gun))zoom=0
}
canvas.oncontextmenu=e=>e.preventDefault()
function aim(e){
 const scale=.0022*sensitivity*(zoom?scoped:1)
 yaw-=e.movementX*scale
 pitch=clamp(pitch-e.movementY*scale,-1.48,1.48)
}
settings.onpointermove=e=>{if(previewDrag&&playing&&match.players[me].hp)aim(e)}
document.onmousemove=e=>{if(playing&&!settings.open&&match.players[me].hp&&document.pointerLockElement)aim(e)}
onkeydown=e=>{
 if(settings.open){
   if(e.code==='Escape'||playing&&e.code==='KeyM'){
     e.preventDefault()
     if(!e.repeat)closeSettings()
   }
   return
 }
 if(playing&&e.code==='KeyM'){
   e.preventDefault()
   if(!e.repeat)openSettings()
   return
 }
 if($('library').open||e.target.tagName==='INPUT'||e.target.tagName==='SELECT'||drag)return
 if(playing){
 e.preventDefault();keys.add(e.code)
 if(e.code==='Enter'&&match.over)return leave()
 if(e.code==='Escape'){
   if(match.over||!socket)return leave()
   notify('A sala online só termina quando a partida acabar.')
   return
 }
 if(!match.players[me].hp)return
 if(match.free&&e.code==='KeyT'&&!e.repeat)toggleTarget()
 if(e.code==='BracketLeft'||e.code==='BracketRight')setSense(sensitivity+(e.code==='BracketLeft'?-.05:.05),scoped,true)
 if(e.code==='KeyV'&&!e.repeat)third=!third
 if(/^Digit[123]$/.test(e.code)){gun=match.players[me].kit[Number(e.code.at(-1))-1];reloadTap=false;inspect=0;zoom=0}
 if(e.code==='KeyG'&&!e.repeat){dropTap=true;reloadTap=false;inspect=0;zoom=0;firing=tapped=false}
 if(e.code==='KeyE'&&!e.repeat){useTap=true;reloadTap=false;inspect=0;zoom=0}
 if(e.code==='KeyR'&&!e.repeat){reloadTap=true;inspect=0;zoom=0}
 if(e.code==='KeyF'&&!e.repeat&&!match.players[me].reload&&(!firing||match.wait)){
   inspect=2.25;zoom=0;sound?.action('inspect')
 }
 return
 }
 if(!editing)return
 if(e.code==='KeyQ'||e.code==='KeyE')turn((e.code==='KeyQ'?-1:1)*Math.PI/18)
 if(e.code==='KeyF')focus()
 if(e.code==='Delete')remove()
 if(e.code==='KeyR')rotate()
 if(e.ctrlKey&&e.code==='KeyZ')$('undo').click()
 if(e.ctrlKey&&e.code==='KeyY')$('redo').click()
}
onkeyup=e=>keys.delete(e.code);onblur=()=>{keys.clear();previewDrag=firing=false;zoom=0}
// In camera space, rotate the entire arm rig around the grip, keeping the
// barrel axis on the center ray. The overlay camera carries the inverse pose.
const handOffset=new V(),barrelRotation=new T.Quaternion()
function alignWeapon(p){
 if(settings.open&&!$('knifePanel').hidden){
   gunCam.fov=fps.fov
   gunCam.quaternion.identity()
   gunCam.position.set(0,0,0)
   gunCam.setViewOffset(innerWidth,innerHeight,-settings.getBoundingClientRect().right/2,0,innerWidth,innerHeight)
   gunCam.updateMatrixWorld()
   return
 }
 if(gunCam.view?.enabled)gunCam.clearViewOffset()
 gunCam.fov=fps.fov
 gunCam.aspect=fps.aspect
 gunCam.updateProjectionMatrix()
 handOffset.set(view.weaponX/100,view.weaponY/100,-view.weaponZ/100)
 barrelRotation.identity()
 const rest=restBarrel(p.gun)
 if(rest){
   const {tip,axis}=rest
   const pivot=tip.clone().addScaledVector(axis,-(sim.slot(p.gun)===1?.19:p.gun===12?.95:.59))
   // Use the same convergence distance everywhere, even alongside a wall.
   const target=new V(0,0,-18).sub(pivot).sub(handOffset).normalize()
   barrelRotation.setFromUnitVectors(axis,target)
   handOffset.add(pivot).sub(pivot.applyQuaternion(barrelRotation))
 }
 gunCam.quaternion.copy(barrelRotation).invert()
 gunCam.position.copy(handOffset).negate().applyQuaternion(gunCam.quaternion)
 gunCam.updateMatrixWorld()
}
function shotOrigin(e,mine){
 if(!mine||third&&!(zoom&&sim.sniper(e.gun)))return actors[e.i].guns[e.gun].flash.getWorldPosition(new V())
 const point=viewMuzzle(e.gun)??actors[me].guns[e.gun].flash.position.clone()
 return fps.localToWorld(gunCam.worldToLocal(point))
}
function rowKill(mine,e){
 if(!mine)return
 const mark=$('killMark')
 mark.src=hud.hudURL(e.zone===0&&e.gun!==3?'kill_pip_headshot':'kill_pip_default')
 mark.hidden=false
 mark.animate([{transform:'translateY(10px)',opacity:0},{transform:'translateY(0)',opacity:1}],{duration:190})
}
function events(){
 for(let e of match.events){
 let mine=e.i===me
 const solids=[floorMesh,...objects].filter(o=>o.visible)
 if(woodPanel.visible)solids.push(woodPanel)
 const muzzle=e.gun===3?null:shotOrigin(e,mine)
 impacts.shot(e,solids,match.free&&match.target!==3,muzzle)
 if(mine){
   attackAge=0;inspect=0
   if(sim.sniper(e.gun))zoom=0
 }
 else if(e.dmg)hurtTime=.38
 if(e.kill){
   rowKill(mine,e)
   const rival=match.free?'Alvo':isLan?'Rival':'Bot'
   const row=hud.notice(e,mine,rival)
   $('feed').prepend(row);feedTime=5
   while($('feed').children.length>3)$('feed').lastChild.remove()
 }
 actors[e.i].flash=.1;actors[e.i].swing=e.gun===3?.42:0
 sound?.shot(e,mine,match.players[me])
 }
 match.events=[]
}
function smooth(x){
 x=clamp(x,0,1);return x*x*(3-2*x)
}
let lastDraw=-1
function animateWeapon(p,w,dt,t){
 const id=p.gun,knife=id===3
 const drawing=lastGun!==id||lastDraw!==p.drawId
 if(drawing){
   lastDraw=p.drawId
   sound?.cancelReload()
   cycle=0;attackAge=10;lastGun=id
   sound?.action('draw',id)
 }
 if(p.reload||!p.hp)inspect=0
 const phase=p.reload?1-p.reload/w.reload:0
 for(let [at,name] of [[.14,'out'],[.61,'in'],[.81,'bolt']]){
   if(cycle<at&&phase>=at)sound?.action(name,id)
 }
 cycle=phase
 const stride=Math.min(1,Math.hypot(p.vx,p.vz)/5)
 const bob=p.ground?stride*Math.sin(t*.014):0
 if(p.ground&&p.hp&&stride>.62){
   stepDistance+=Math.hypot(p.vx,p.vz)*dt
   if(stepDistance>1.96){stepDistance=0;sound?.action('step')}
 }
 const previewKnife=settings.open&&!$('knifePanel').hidden
 showHands=!actors[me].visible&&p.hp>0&&!(zoom&&sim.sniper(id)&&!p.reload)
 if(previewKnife)updateRig(selectedBlade,dt,0,10,0,1,0)
 else updateRig(knife?p.blade:id,dt,inspect,attackAge,p.reload,w.reload,bob,drawing)
 inspect=Math.max(0,inspect-dt);attackAge+=dt
}
let pingAt=0,latency=0
for(const id of ['masterVol','aimColor','aimSize','scale3d','shadows']){
 const input=$(id),key='clutch-av-'+id
 const apply=()=>{
   if(id==='masterVol')sound?.volume(+input.value/100)
   if(id==='aimColor')$('cross').style.setProperty('--reticle',input.value)
   if(id==='aimSize')$('cross').style.scale=input.value/100
   if(id==='scale3d')renderer.setPixelRatio(Math.min(devicePixelRatio,1.6)*input.value/100)
   if(id==='shadows')renderer.shadowMap.enabled=input.checked
 }
 try{
   const stored=localStorage.getItem(key)
   if(stored!==null){if(id==='shadows')input.checked=stored==='true';else input.value=stored}
 }catch(error){console.warn(error)}
 input.oninput=()=>{apply();try{localStorage.setItem(key,id==='shadows'?input.checked:input.value)}catch(error){console.warn(error)}}
 apply()
}
import {createHUD} from './hud.js'
const hud=createHUD({$,text,icon,itemName,assetURL,sim})
function frame(dt,t){
 acc=settings.open&&!socket?0:Math.min(.12,acc+dt)
 if(socket){
 if(socket.readyState===1&&t-pingAt>1500){pingAt=t;socket.send(JSON.stringify({ping:performance.now()}))}
 if(socket.readyState===1&&acc>=1/60){socket.send(JSON.stringify(control()));acc=0}
 }else{
 while(acc>=1/60&&document.pointerLockElement&&!settings.open){sim.step(match,[control(),isLan||match.free?{}:sim.bot(match)],1/60);acc-=1/60;if(round!==match.round)resetRound()}
 events()
 }
 const p=match.players[me],w=sim.guns[p.gun]
 impacts.update(dt,fps)
 showDrops(p)
 if(match.wait){
   if(deathAge<.48&&deathAge+dt>=.48)sound?.action('fall')
   deathAge+=dt
 }
 const fall=smooth(deathAge/.54)
 actors.forEach((a,i)=>{
 let b=match.players[i]
 if(match.free&&i===1){
   targetBoard.visible=match.target!==3&&b.hp>0
   if(match.target!==3){a.visible=false;return}
 }
 if(b.body){
   a.visible=false
   a.position.set(b.x,b.y,b.z);a.rotation.set(0,b.yaw,0)
   rag??=collapse(a,b.body,localBlocks,scene)
   rag.update(dt)
   return
 }
 // Smooth only the remote visual pose. Hits remain authoritative.
 a.position.set(b.x,b.y,b.z)
 if(socket&&i!==me){
   if(!remotePose||remotePose.distanceToSquared(a.position)>4)remotePose=a.position.clone()
   else remotePose.lerp(a.position,1-Math.exp(-dt*38))
   a.position.copy(remotePose)
 }
 a.rotation.set(0,b.yaw,0);a.scale.y=1
 a.visible=i!==me
 if(b.gun===3){
   const phase=i===me?inspect:b.inspect||0,draw=smooth(b.delay/sim.guns[b.gun].deploy)
   a.guns[3].choose(b.blade,draw,phase)
 }
 a.guns.forEach((g,j)=>{
   g.visible=j===b.gun;g.flash.visible=a.flash>0
   const r=b.reload&&j===b.gun?1-b.reload/sim.guns[j].reload:0
   g.rotation.z=0
   g.rotation.x=b.pitch+b.rise+.14*Math.max(0,a.flash||0)*10-.55*Math.sin(Math.PI*r)
   g.rotation.y=.26+b.drift+(a.swing?Math.sin(a.swing/.42*Math.PI)*1.2:0)
   if(j===3&&b.blade===0){
     const time=i===me?inspect:b.inspect||0
     g.quaternion.copy(reverseGrip).slerp(inspectGrip,smooth(time/.45)*smooth((2.25-time)/.4))
     g.rotateZ(-.7*Math.sin((a.swing||0)/.42*Math.PI))
   }
 })
 a.swing=Math.max(0,(a.swing||0)-dt)
 a.animateAgent?.(dt,Math.hypot(b.vx,b.vz),b)
 a.flash=(a.flash||0)-dt
 })
 fps.position.set(p.x,sim.eye(p),p.z);fps.rotation.set(clamp(pitch+p.rise,-1.54,1.54),yaw+p.drift,0,'YXZ')
 if(p.reload||!p.hp||!sim.sniper(p.gun))zoom=0
 const sniperView=zoom&&sim.sniper(p.gun)
 ui('awpScope',sniperView)
 const zoomFov=zoom===2?10:25
 fps.fov=zoom?T.MathUtils.radToDeg(2*Math.atan(Math.tan(view.fov*Math.PI/360)*Math.tan(zoomFov*Math.PI/360)/Math.tan(74*Math.PI/360))):view.fov
 fps.updateProjectionMatrix()
 if(!p.hp){
   const pull=smooth(deathAge/.3)
   const back=new V(Math.sin(yaw),.32,Math.cos(yaw)).normalize()
   ray.set(fps.position,back)
   const obstacle=ray.intersectObjects(objects.filter(o=>o.visible),true).find(h=>h.object.isMesh)
   fps.position.addScaledVector(back,pull*clamp((obstacle?.distance??4)-.2,0,3.3))
   fps.position.y+=.22*fall
   fps.rotation.x=T.MathUtils.lerp(pitch,-Math.atan2(fps.position.y-p.y-.28,Math.max(.45,Math.hypot(fps.position.x-p.x,fps.position.z-p.z))),pull)
   fps.rotation.z=.16*Math.sin(Math.PI*clamp(deathAge/.75,0,1))
 }else if(third&&!sniperView){
 let dir=fps.getWorldDirection(new V()).negate();ray.set(fps.position,dir)
 let hit=ray.intersectObjects(objects.filter(o=>o.visible),true).find(h=>h.object.isMesh)
 let dist=Math.min(3,(hit?.distance??10)-.22)
 if(dir.y<0)dist=Math.min(dist,(fps.position.y-.15)/-dir.y)
 if(dist>1){actors[me].visible=true;fps.position.addScaledVector(dir,dist);fps.position.y+=.38;fps.rotation.x-=.38/18}
 }
 animateWeapon(p,w,dt,t)
 ui('cross',!!p.hp&&!inspect&&!sim.sniper(p.gun))
 hud.updateHud(p,w,match,me,index,localBlocks,isLan)
 text('roundProgress',`ROUND ${match.round}/${match.roundLimit}`)
 text('result',match.waiting&&document.pointerLockElement?'Aguardando adversário…':match.over?(match.winner===null?'EMPATE':match.winner===me?'VITÓRIA':'DERROTA')+'  ·  Enter para voltar':match.wait>0?(match.winner===me?'Rodada vencida':'Rodada perdida')+'  ·  '+Math.ceil(match.wait)+' s':'')
 ui('hint',!document.pointerLockElement&&!settings.open)
 $('blood').style.opacity=Math.max(0,hurtTime*2)
 feedTime-=dt;if(feedTime<=0&&$('feed').childElementCount)$('feed').replaceChildren()
 hurtTime-=dt
}
import {batchStatic} from './static-map.js'
import {diagnostics} from './diagnostics.js'
const report=diagnostics(renderer,$('stats'))
let last=0
renderer.setAnimationLoop(t=>{
 let dt=Math.min(.1,(t-last)/1000);last=t
 if(!firstFrameReady)return
 renderer.info.reset()
 rim.visible=!playing&&!editing;if(playing)frame(dt,t)
 else if(!editing){
 let a=innerWidth/innerHeight
 menuCam.aspect=a;menuCam.updateProjectionMatrix()
 menuCam.position.set(0,1.42,8.1);menuCam.lookAt(0,1.25,6)
 hero.position.set(.315*a,.009*Math.sin(t*.002),6);hero.rotation.y=Math.PI-.85+Math.sin(t*.0006)*.07
 }
 renderer.render(scene,playing?fps:editing?cam:menuCam)
 if(!$('loading').hidden){
   $('loadBar').style.transform='scaleX(1)'
   text('loadCount','100%')
   $('settings').disabled=$('enter').disabled=$('menu').inert=false
   ui('loading',false)
 }
 if(playing&&showHands&&rigScene()){
 alignWeapon(match.players[me])
 renderer.autoClear=false;renderer.clearDepth();renderer.render(rigScene(),gunCam);renderer.autoClear=true
 }
 if(playing)report(t,match,me,socket,latency);else $('stats').hidden=true
})















