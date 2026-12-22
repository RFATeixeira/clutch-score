import {assetURL} from './model-source.js'
import * as T from 'three'
import {clone} from 'three/addons/utils/SkeletonUtils.js'

export async function loadAgents(loader,actors,hero){
 const load=name=>loader.loadAsync(assetURL('/local/'+name+'.glb'))
 const states=['idle','run_n','walk_n','idle_crouch','crouch_n','jump_n']
 const clips=await Promise.all(['rifle','pistol','knife'].map(type=>
   Promise.all(states.map(state=>load('world_'+state+'_'+type)))))
 function equip(actor,model){
   model.rotation.y=Math.PI
   model.traverse(node=>{
     if(node.name.includes('firstperson'))node.visible=false
     if(node.isMesh){node.castShadow=true;node.frustumCulled=false
       node.material.roughness=.84
       node.material.roughnessMap=null
       node.material.metalness=.08}
   })
   const mixer=new T.AnimationMixer(model)
   const poses=clips.map(pair=>pair.map(({animations})=>{
     const clip=animations[0].clone()
     clip.tracks=clip.tracks.filter(t=>model.getObjectByName(t.name.split('.')[0]))
     if(!clip.tracks.length)throw Error('Incompatible animation '+clip.name)
     const action=mixer.clipAction(clip)
     action.weight=0
     return action.play()
   }))
   const hand=model.getObjectByName('hand_R')
   const grip=new T.Vector3()
   actor.agent=model
   actor.add(model)
   let previous
   actor.animateAgent=(dt,speed,player)=>{
     const gun=actor.guns.find(g=>g?.visible)
     const type=gun===actor.guns[3]?2:[11,13,14].some(id=>gun===actor.guns[id])?1:0
     const state=player&&!player.ground?5:player?.duck?(speed>.2?4:3):speed<.2?0:speed<3.4?2:1
     const current=poses[type][state]
     if(current!==previous){
       current.reset()
       if(state===5){
         current.setLoop(T.LoopOnce,1)
         current.clampWhenFinished=true
         current.setDuration(.8)
       }
       previous=current
     }
     const mix=dt?1-Math.exp(-dt*25):1
     poses.forEach(set=>set.forEach(action=>{
       action.weight+=((action===current?1:0)-action.weight)*mix
       if(action!==current&&action.weight<.001)action.weight=0
     }))
     actor.userData.pose=states[state]
     mixer.update(dt)
     if(!gun)return
     actor.worldToLocal(hand.getWorldPosition(grip))
     const offset=gun.userData.grip
     if(offset)gun.position.copy(offset)
     else gun.position.set(0,type===2?.065:.115,.042)
     gun.position.applyQuaternion(gun.quaternion).add(grip)
   }
   actor.animateAgent(0,0)
 }
 await Promise.all(['ctm_sas','tm_phoenix'].map(async(name,i)=>{
   const {scene}=await load(name)
   if(!i)equip(hero,clone(scene))
   equip(actors[i],scene)
 }))
}
