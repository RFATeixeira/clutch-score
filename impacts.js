import {makeTracers} from './tracers.js'
﻿import * as T from 'three'

// Shared, bounded buffers for debris and surface marks, including long Freeplay sessions.
export function makeImpacts(scene){
 const ray=new T.Raycaster(),dummy=new T.Object3D(),color=new T.Color()
 const spray=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),480)
 spray.frustumCulled=false;spray.count=0
 const particles=[],marks=[]
 const tex=document.createElement('canvas');tex.width=tex.height=64
 const ctx=tex.getContext('2d')
 for(const [r,c] of [[30,'#c5ad8a'],[22,'#574437'],[15,'#191718']]){
   ctx.fillStyle=c;ctx.beginPath()
   for(let i=0;i<19;i++){
     const a=i*Math.PI*2/19,l=r*(.7+Math.random()*.35)
     ctx.lineTo(32+Math.cos(a)*l,32+Math.sin(a)*l)
   }
   ctx.closePath();ctx.fill()
 }
 const map=new T.CanvasTexture(tex);map.colorSpace=T.SRGBColorSpace
 const holes=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
   map,transparent:true,alphaTest:.12,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2
 }),128)
 holes.frustumCulled=false;holes.count=0
 scene.add(spray,holes)
 const forward=new T.Vector3(0,0,1)
 function mark(hit,n){
   dummy.position.copy(hit.point).addScaledVector(n,.002)
   dummy.quaternion.setFromUnitVectors(forward,n)
   dummy.rotateZ(Math.random()*6.28)
   dummy.scale.setScalar(.095+Math.random()*.047);dummy.updateMatrix()
   if(marks.length===128)marks.shift()
   marks.push(dummy.matrix.clone())
   marks.forEach((m,i)=>holes.setMatrixAt(i,m))
   holes.count=marks.length;holes.instanceMatrix.needsUpdate=true
 }
 function burst(at,axis,blood=false,metal=false){
   const palette=blood?[0xa80e1c,0x780818,0xd92625,0x941425]:metal?[0xffad47,0xffdd91,0xffeeac]:[0xe7c390,0x916442,0xb4966e]
   for(let i=0;i<(blood?32:13);i++){
     const v=new T.Vector3().randomDirection()
     v.multiplyScalar(.42+Math.random()*(blood?2.3:1.65)).addScaledVector(axis,Math.random()*2.3)
     v.y+=.68
     if(particles.length>=480)particles.shift()
     particles.push({p:at.clone(),v,c:palette[i%palette.length],size:(blood?.064:.028)*(.5+Math.random()),life:blood?.49:.32})
   }
 }
 const tracers=makeTracers(scene)
 function shot(e,solids,training,muzzle){
   const from=new T.Vector3().fromArray(e.origin),end=new T.Vector3().fromArray(e.end)
   const dir=end.clone().sub(from),dist=dir.length()
   if(e.gun===3&&dist>1.7)return
   dir.normalize()
   if(e.gun!==3)tracers.fire(e.gun,muzzle,end)
   if(e.dmg){
     burst(end,dir.clone().negate(),!training,training)
     if(!e.through)return
   }
   if(e.gun===3)return
   ray.set(from,dir);ray.far=dist+.35
   const hit=ray.intersectObjects(solids,true).find(h=>h.object.isMesh&&h.face)
   if(!hit)return
   const normal=hit.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(hit.object.matrixWorld))
   mark(hit,normal)
   burst(hit.point,normal)
 }
 function update(dt,camera){
   tracers.update(dt,camera)
   let count=0
   for(let i=particles.length-1;i>=0;i--){
     const a=particles[i]
     a.life-=dt
     if(a.life<=0||a.p.y<-.01){particles.splice(i,1);continue}
     a.v.y-=10*dt;a.p.addScaledVector(a.v,dt)
     dummy.position.copy(a.p)
     dummy.quaternion.setFromUnitVectors(forward,a.v.clone().normalize())
     const size=a.size*Math.min(1,a.life*7)
     dummy.scale.set(size,size,size*1.8);dummy.updateMatrix()
     spray.setMatrixAt(count,dummy.matrix);spray.setColorAt(count++,color.setHex(a.c))
   }
   spray.count=count;spray.instanceMatrix.needsUpdate=true
   if(spray.instanceColor)spray.instanceColor.needsUpdate=true
 }
 function clear(){tracers.clear();particles.length=marks.length=spray.count=holes.count=0}
 return {shot,update,clear}
}

