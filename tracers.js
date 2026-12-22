import * as T from 'three'
const assetURL=path=>['localhost','127.0.0.1'].includes(location.hostname)?path:'/web-assets'+path

// Read the single-particle MoveBetweenPoints / RenderTrails subset used by the
// local VPCFs. Distances in the extracted files are Source units (inches).
const unit=.0254
function profile(source,textures){
 const value=(key,s=source)=>{
   const m=s.match(new RegExp(key+'\\s*=\\s*([0-9.]+)'))
   if(!m)throw Error('Missing tracer field '+key)
   return Number(m[1])
 }
 const literal=(key,s)=>value('m_flLiteralValue',s.split(key+' =')[1])
 const layers=source.split('_class = "C_OP_RenderTrails"').slice(1).map(s=>{
   const path=s.match(/m_hTexture = resource:"([^"]+)"/)[1]
   const map=textures[path]
   if(!map)throw Error(path)
   return {map,length:value('m_flMaxLength',s)*unit,fade:value('m_flLengthFadeInTime',s),
     min:value('m_flMinSize',s),max:value('m_flMaxSize',s),radius:literal('m_flRadiusScale',s)*unit}
 })
 if(layers.length!==2||value('m_nSequenceMin')!==4)throw Error('Unsupported tracer sequence')
 const color=key=>{
   const rgb=source.match(new RegExp(key+' = \\[ (\\d+), (\\d+), (\\d+)'))
   return rgb?new T.Color().setRGB(...rgb.slice(1).map(x=>x/255),T.SRGBColorSpace):new T.Color(0xffffff)
 }
 return {layers,speed:literal('m_flSpeedMin',source)*unit,lo:color('m_ColorMin'),hi:color('m_ColorMax'),
   start:value('m_flStartFadeInTime'),peak:value('m_flEndFadeInTime'),out:value('m_flStartFadeOutTime')}
}

export function makeTracers(scene){
 const profiles={},active=[],plane=new T.PlaneGeometry()
 async function load(){
   const loader=new T.TextureLoader()
   const textures={
     'materials/effects/spark.vtex':await loader.loadAsync(assetURL('/local/spark.png')),
     'materials/particle/sparks/sparks.vtex':await loader.loadAsync(assetURL('/local/sparks_seq4.png'))
   }
   for(const t of Object.values(textures))t.colorSpace=T.SRGBColorSpace
   await Promise.all(['pistol','assrifle','rifle'].map(async name=>{
     const res=await fetch(assetURL('/local/weapon_tracers_'+name+'.vpcf'))
     if(res.ok)profiles[name]=profile(await res.text(),textures)
   }))
 }
 if(location.protocol!=='file:')load().catch(console.warn)
 function fire(id,start,end){
   const p=profiles[[11,13,14].includes(id)?'pistol':id===12?'rifle':'assrifle']
   if(!p||!start||start.distanceTo(end)<.05)return
   const dir=end.clone().sub(start),distance=dir.length()
   const color=p.lo.clone().lerp(p.hi,Math.random())
   const meshes=p.layers.map(({map})=>{
     const m=new T.Mesh(plane,new T.MeshBasicMaterial({map,color,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
     m.visible=false;scene.add(m);return m
   })
   active.push({start,dir:dir.normalize(),distance,p,meshes,time:0})
 }
 function remove(i){
   for(const m of active[i].meshes){scene.remove(m);m.material.dispose()}
   active.splice(i,1)
 }
 function update(dt,camera){
   for(let i=active.length-1;i>=0;i--){
     const a=active[i],{p,start,dir,distance}=a
     const duration=distance/p.speed
     if(a.time>=duration){remove(i);continue}
     // Sample the exposed interval so a short flight still renders for one frame.
     const t=(a.time+Math.min(duration,a.time+dt))/2,u=t/duration
     a.time+=dt
     const alpha=T.MathUtils.smoothstep(u,p.start,p.peak)*(1-T.MathUtils.smoothstep(u,p.out,1))
     a.meshes.forEach((m,j)=>{
       const layer=p.layers[j],head=p.speed*t
       const length=Math.min(head,layer.length*Math.min(1,t/layer.fade))
       m.position.copy(start).addScaledVector(dir,head-length/2)
       const view=camera.position.clone().sub(m.position)
       const depth=view.length()
       const right=new T.Vector3().crossVectors(dir,view).normalize()
       m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right,dir,right.clone().cross(dir)))
       m.scale.set(2*T.MathUtils.clamp(layer.radius,depth*layer.min,depth*layer.max),length,1)
       m.material.opacity=alpha;m.visible=alpha>0
     })
   }
 }
 return {fire,update,clear(){while(active.length)remove(active.length-1)}}
}
