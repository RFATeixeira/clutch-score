import {assetURL} from './model-source.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'

const loader=new GLTFLoader(), rigs=[]
let arms, current
export async function loadRig(i,name,knife){
 arms??=loader.loadAsync(assetURL('/weapon_arms.glb'))
 const firearm=i>=8
 const moves=firearm?['idle','draw','shoot1','reload','lookat01']:['idle1','draw','light_miss1','light_miss2','lookat01']
 if(i===1)moves.push('lookat02','lookat03','draw2')
 const [base,...files]=await Promise.all([arms,...moves.map(m=>loader.loadAsync(assetURL((firearm?'/local/':'/')+(i===14&&m==='draw'?'draw_silenced':m)+'_'+name+'.glb')))])
 const scene=new T.Scene(), body=clone(base.scene)
 scene.add(body,new T.HemisphereLight(0xffffff,0xd9d9fa,1.8))
 const sun=new T.DirectionalLight(0xffead4,1.6)
 sun.position.set(-3,4,1);scene.add(sun)
 body.rotation.y=Math.PI
 body.position.set(0,.015,-.045)
 // Convert the clip's independent weapon root into the local frame of wpn.
 const mount=new T.Group()
 mount.quaternion.set(.5,.5,.5,.5)
 body.getObjectByName('wpn').add(mount)
 mount.add(knife)
 body.traverse(o=>{if(o.isMesh)o.frustumCulled=false})
 const flash=new T.PointLight(0xff9944,0,1.3)
 flash.position.set(.12,-.06,-.6);scene.add(flash)
 const mixer=new T.AnimationMixer(body), actions={}
 files.forEach((f,k)=>{
   const clip=f.animations[0]
   clip.tracks=clip.tracks.filter(t=>body.getObjectByName(t.name.split('.')[0]))
   if(!clip.tracks.length)throw Error(name+' / '+moves[k])
   actions[moves[k]]=mixer.clipAction(clip)
 })
 rigs[i]={flash,scene,mixer,actions,inspections:0,hits:0,draws:0}
}
export function updateRig(i,dt,inspect,attack,reload,duration,bob,redraw=false){
 const r=rigs[i],fresh=redraw||current!==r
 if(fresh){
   current?.mixer.stopAllAction()
   delete document.body.dataset.knifeMove
 }
 current=r
 if(!r)return
 const {actions,mixer}=r
 let move
 const idle=i>=8?actions.idle:actions.idle1
 r.flash.intensity=i>=8&&attack<.065?.45:0
 r.scene.position.y=.004*bob
 if(fresh)move=i===1&&r.draws++%2?'draw2':'draw'
 else if(reload>r.reload&&actions.reload)move='reload'
 else if(!reload&&r.action===actions.reload&&r.reload>0)move='idle'
 else if(attack<r.attack)move=i>=8?'shoot1':r.hits++%2?'light_miss2':'light_miss1'
 else if(inspect>r.inspect)move='lookat0'+(1+r.inspections++%(i===1?3:1))
 else if(!reload&&r.action!==idle&&r.action.time>=r.action.getClip().duration-.09)move=i>=8?'idle':'idle1'
 r.reload=reload;r.inspect=inspect;r.attack=attack
 if(move){
   const a=actions[move]
   if(fresh)mixer.stopAllAction()
   else if(r.action!==a)r.action.fadeOut(.08)
   a.reset().setEffectiveWeight(1).setEffectiveTimeScale(1)
   if(move==='reload')a.setEffectiveTimeScale(a.getClip().duration/duration)
   a.setLoop(a===idle?T.LoopRepeat:T.LoopOnce,Infinity)
   a.clampWhenFinished=true
   if(!fresh&&r.action!==a)a.fadeIn(.08)
   a.play();r.action=a
   document.body.dataset.knifeMove=move
 }
 mixer.update(dt)
}
export function rigScene(){return current?.scene}
export function restBarrel(id){return rigs[id]?.rest}
export function viewBarrel(id){
 if(current!==rigs[id]||!current?.muzzle)return null
 return current.muzzle.getWorldDirection(new T.Vector3())
}
export function viewMuzzle(id){
 if(current!==rigs[id]||!current?.muzzle)return null
 return current.muzzle.getWorldPosition(new T.Vector3())
}
export async function loadFirearms(register){
 const guns=['rif_ak47','rif_m4a4','rif_m4a1_silencer','pist_deagle','snip_awp','pist_glock18','pist_usp_silencer']
 await Promise.all(guns.map(async (file,k)=>{
  const [gun,mag]=await Promise.all(['','_mag'].map(s=>loader.loadAsync(assetURL('/local/weapon_'+file+s+'.glb'))))
  const metal=new T.MeshStandardMaterial({color:[0x373a3c,0x343c41,0x23292e,0xa3a7ac,0x526141,0x34383b,0x36393b][k],roughness:.56,metalness:.32})
  gun.scene.traverse(o=>{
   if(o.name.includes('body_legacy'))o.visible=false
   if(!o.isMesh)return
   if(o.material.map){
     o.material.metalness=Math.min(o.material.metalness,.27)
     o.material.map.anisotropy=4
     return
   }
   const geo=o.geometry, pos=geo.attributes.position
   const colors=new T.BufferAttribute(new Float32Array(pos.count*3),3)
   const steel=new T.Color(0x272d34),wood=new T.Color(0x965137)
   for(let v=0;v<pos.count;v++){
     const y=pos.getY(v),z=pos.getZ(v)
     let c=metal.color
     if(k===0&&((z<-.09&&y<.05)||(z>.26&&z<.42&&y<.066)))c=wood
     if(k===4&&(y>.19||z>.62))c=steel
     if(k===3&&y<.013)c=steel
     if((k===1||k===2)&&z>.5)c=steel
     colors.setXYZ(v,c.r,c.g,c.b)
   }
   geo.setAttribute('color',colors)
   o.material=new T.MeshStandardMaterial({vertexColors:true,roughness:.54,metalness:.33})
  })
  mag.scene.traverse(o=>{if(o.isMesh&&!o.material.map)o.material=metal})
  const clip=gun.scene.getObjectByName(k===5?'magazine':'clip')
  metal.color.set(0x36383b)
  mag.scene.quaternion.set(.5,.5,.5,.5)
  clip.add(mag.scene)
  // Snapshot the bind pose before the first-person mixer moves the bones.
  const world=new T.Group()
  gun.scene.updateMatrixWorld(true)
  gun.scene.traverseVisible(o=>{
    if(!o.isMesh)return
    const mesh=new T.Mesh(o.geometry,o.material)
    mesh.applyMatrix4(o.matrixWorld)
    world.add(mesh)
  })
  const anchor=gun.scene.getObjectByName('weapon').getWorldPosition(new T.Vector3())
  // The exported meshes face +Z. Locate the bore at the frontmost ring.
  const tip=new T.Vector3(),point=new T.Vector3()
  const front=new T.Box3().setFromObject(world).max.z
  let count=0
  for(const mesh of world.children){
    const attr=mesh.geometry.attributes.position
    for(let i=0;i<attr.count;i++){
      point.fromBufferAttribute(attr,i).applyMatrix4(mesh.matrixWorld)
      if(point.z>=front-.002){tip.add(point);count++}
    }
  }
  if(count)tip.divideScalar(count)
  else tip.set(0,anchor.y,front)
  const muzzle=new T.Object3D()
  muzzle.position.copy(tip)
  gun.scene.add(muzzle)
  gun.scene.getObjectByName("weapon").attach(muzzle)
  world.userData.tip=tip.sub(anchor).multiply(new T.Vector3(-1,1,-1))
  world.rotation.y=Math.PI
  world.position.set(anchor.x,-anchor.y,anchor.z)
  const grip=gun.scene.getObjectByName('ag1_hand_r').getWorldPosition(new T.Vector3())
  world.userData.grip=grip.sub(anchor).multiply(new T.Vector3(1,-1,1))
  register(8+k,world)
  await loadRig(8+k,['ak','m4a4','m4a4','deagle','awp','glock','pistol'][k],gun.scene)
  const rig=rigs[8+k]
  rig.muzzle=muzzle
  // Calibrate the neutral pose once. Sampling a firing pose here would
  // counter-rotate the camera and cancel the weapon's own recoil clip.
  rig.actions.idle.play()
  rig.mixer.update(0)
  rig.rest={tip:muzzle.getWorldPosition(new T.Vector3()),axis:muzzle.getWorldDirection(new T.Vector3())}
  rig.mixer.stopAllAction()
 }))
 document.body.dataset.firearms='ready'
}
