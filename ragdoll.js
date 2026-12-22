import * as T from 'three'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {World,Body,Box,Vec3,ConeTwistConstraint} from 'cannon-es'

// Keep the skin, bone hierarchy and pose from the last live animation frame.
// Rigid bodies drive the skeleton, never the individual pieces of clothing.
export function collapse(actor,state,blocks,scene){
 const world=new World({gravity:new Vec3(0,-12,0),allowSleep:true})
 world.solver.iterations=18
 world.defaultContactMaterial.friction=.72
 const root=new T.Group(),model=clone(actor.agent),links=[]
 root.name='ragdoll'
 root.position.copy(actor.position)
 root.quaternion.copy(actor.quaternion)
 root.scale.copy(actor.scale)
 root.add(model);scene.add(root)
 root.updateMatrixWorld(true)
 const bone=name=>model.getObjectByName(name)
 const pos=name=>bone(name).getWorldPosition(new T.Vector3())
 const vec=p=>new Vec3(p.x,p.y,p.z)
 const up=new T.Vector3(0,1,0)
 function surface(x,y,z,w,h,d){
   world.addBody(new Body({mass:0,position:new Vec3(x,y,z),shape:new Box(new Vec3(w/2,h/2,d/2))}))
 }
 surface(0,-.5,0,52,1,36)
 for(const b of blocks)if(Math.abs(b.x-state.x)<b.w/2+8&&Math.abs(b.z-state.z)<b.d/2+8)
   surface(b.x,b.y+b.h/2,b.z,b.w,b.h,b.d)
 function segment(name,start,end,width,depth,mass){
   const joint=bone(name),axis=end.clone().sub(start)
   const center=start.clone().lerp(end,.5)
   const body=new Body({mass,position:vec(center),linearDamping:.33,angularDamping:.64,
     shape:new Box(new Vec3(width/2,axis.length()/2,depth/2))})
   const orient=new T.Quaternion().setFromUnitVectors(up,axis.normalize())
   body.quaternion.copy(orient)
   body.velocity.set(state.vx*.65,state.vy*.5,state.vz*.65)
   world.addBody(body)
   const inverse=orient.invert()
   const offset=pos(name).sub(center).applyQuaternion(inverse)
   const rotation=inverse.multiply(joint.getWorldQuaternion(new T.Quaternion()))
   links.push({joint,body,offset,rotation})
   return body
 }
 function connect(a,b,point,axis,angle,twistAngle){
   const anchor=vec(point),dir=vec(axis.normalize())
   world.addConstraint(new ConeTwistConstraint(a,b,{
     pivotA:a.pointToLocalFrame(anchor),pivotB:b.pointToLocalFrame(anchor),
     axisA:a.vectorToLocalFrame(dir),axisB:b.vectorToLocalFrame(dir),
     collideConnected:false,angle,twistAngle
   }))
 }
 const hip=pos('pelvis'),neck=pos('neck_0'),skull=pos('head_0')
 const back=neck.clone().sub(hip).normalize()
 const torso=segment('pelvis',hip.clone().addScaledVector(back,-.1),neck,.39,.3,30)
 const head=segment('head_0',neck,skull.clone().addScaledVector(back,.19),.225,.25,5)
 connect(torso,head,neck,back,.58,.42)
 const legs=[]
 for(const side of ['L','R']){
   const limb=key=>key+'_'+side
   const thigh=pos(limb('leg_upper')),knee=pos(limb('leg_lower')),ankle=pos(limb('ankle'))
   const shoulder=pos(limb('arm_upper')),elbow=pos(limb('arm_lower')),wrist=pos(limb('hand'))
   const lower=ankle.clone().sub(knee).normalize(),fore=wrist.clone().sub(elbow).normalize()
   const upperLeg=segment(limb('leg_upper'),thigh,knee,.154,.17,8)
   const shin=segment(limb('leg_lower'),knee,ankle.addScaledVector(lower,.09),.135,.16,4)
   const upperArm=segment(limb('arm_upper'),shoulder,elbow,.115,.13,3)
   const arm=segment(limb('arm_lower'),elbow,wrist.addScaledVector(fore,.11),.105,.115,2)
   connect(torso,upperLeg,thigh,knee.clone().sub(thigh),1.08,.56)
   connect(upperLeg,shin,knee,lower,1.2,.12)
   connect(torso,upperArm,shoulder,elbow.clone().sub(shoulder),1.7,.88)
   connect(upperArm,arm,elbow,fore,1.35,.26)
   arm.velocity.x+=side==='L'?-.9:.9
   legs.push(shin)
 }
 const hit=[head,torso,legs[0]][state.zone]||torso
 const power=hit===torso?35:12
 hit.applyImpulse(new Vec3(state.dx*power,3,state.dz*power),new Vec3(.07,.09,.02))
 torso.applyImpulse(new Vec3(state.dx*23,4,state.dz*23),new Vec3(.115,.19,0))
 const q=new T.Quaternion(),parent=new T.Quaternion()
 let age=0
 return {
   update(dt){
     if(age>=4)return
     age+=dt;world.step(1/120,dt,12)
     for(const {joint,body,offset,rotation} of links){
       q.copy(body.quaternion)
       if(body===torso){
         joint.position.copy(offset).applyQuaternion(q).add(body.position)
         joint.parent.worldToLocal(joint.position)
       }
       // Keep bind lengths intact, even if the constraint solver has residual error.
       joint.parent.getWorldQuaternion(parent).invert()
       joint.quaternion.copy(parent).multiply(q).multiply(rotation).normalize()
     }
   },
   dispose(){
     scene.remove(root)
     const skeletons=new Set()
     model.traverse(node=>{if(node.isSkinnedMesh)skeletons.add(node.skeleton)})
     for(const skeleton of skeletons)skeleton.dispose()
   }
 }
}
