import * as T from 'three'
export const names=['Karambit','Butterfly','Baioneta']
const tau=2*Math.PI
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
export function makeBlade(id){
 const root=new T.Group(),pivot=new T.Group()
 const wing=new T.Group(),blade=new T.Group()
 root.add(pivot);pivot.position.set(0,-.065,-.07)
 if(id===1){pivot.add(wing,blade);wing.position.z=blade.position.z=-.126}
 root.install=mesh=>{
   const geo=mesh.geometry,idx=geo.index,skin=geo.attributes.skinIndex
   const parts=new Map()
   for(let i=0;i<idx.count;i+=3){
     const joint=skin.getX(idx.getX(i))
     const parent=id!==1?pivot:joint===3?blade:joint>=4?wing:pivot
     if(!parts.has(parent))parts.set(parent,[])
     parts.get(parent).push(idx.getX(i),idx.getX(i+1),idx.getX(i+2))
   }

   const material=mesh.material
   material.metalness=0.18
   material.roughness=.82
   for(const [parent,indices] of parts){
     const shape=geo.clone()
     shape.setIndex(indices)
     const part=new T.Mesh(shape,material)
     part.rotation.x=-Math.PI/2
     if(id===0)part.rotateY(Math.PI)
     if(id===1)part.rotateOnWorldAxis(new T.Vector3(0,0,1),-.97)
     part.scale.setScalar([1.56,1.68,1.7][id])
     part.position.set(id===0?.011:0,[.017,-.021,0][id],[0,-.066,-.067][id]-(parent===pivot?0:parent.position.z))

     parent.add(part)

   }

 }
 root.animate=(draw,time)=>{
   const f=time>0?1-time/2.25:0
   const spin=smooth(f/.34),turn=smooth((f-.61)/.34)
   pivot.rotation.set(0,0,0)
   if(id===0){
     // Keep the ring centred on the finger throughout the turn.
     const a=tau*(spin+turn-draw)
     pivot.rotation.x=a
     pivot.position.set(0,-.042-.023*Math.cos(a)+.1*Math.sin(a),.03-.023*Math.sin(a)-.1*Math.cos(a))
   }else if(id===1){
     const flip=spin-turn-draw
     // One handle remains in the palm; the other and the blade share the hinge.
     wing.rotation.x=-tau*flip;blade.rotation.x=-Math.PI*Math.sin(Math.PI*flip)
     wing.position.x=.05*Math.sin(Math.PI*flip)**2
     blade.position.x=-.039*Math.sin(Math.PI*flip)**2
   }else{
     // Spin around the centre of the handle, then settle into the closed grip.
     pivot.rotation.x=-tau*draw
   }
 }
 return root
}


// Finishes only change the material on the imported geometry.
export function setFinish(model,index){
 model.traverse(o=>{
   if(!o.isMesh)return
   const m=o.material
   if(!m.userData.base)m.userData.base={map:m.map,color:m.color.clone()}
   m.map=index?finishMap(index):m.userData.base.map
   m.color.copy(index?new T.Color(0xffffff):m.userData.base.color)
   m.needsUpdate=true
 })
}
const maps=[]
function finishMap(i){
 if(maps[i])return maps[i]
 const colors=[null,['#311269','#ea42c6','#32ffeb'],['#470e20','#ff4821','#ffdf65'],['#102b83','#26c9fc','#ddffff']]
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=128
 const ctx=canvas.getContext('2d'),gradient=ctx.createLinearGradient(0,0,512,100)
 colors[i].forEach((color,j)=>gradient.addColorStop(j/2,color))
 ctx.fillStyle=gradient;ctx.fillRect(0,0,512,128)
 for(let j=-8;j<26;j++){
   ctx.beginPath()
   for(let x=0;x<=512;x+=4)ctx.lineTo(x,j*8+16*Math.sin(x/42+j*.14)+7*Math.cos(x/19+j*.3))
   ctx.strokeStyle=j%3?'#ffffff55':'#16073366'
   ctx.lineWidth=j%3?1.5:4;ctx.stroke()
 }
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 return maps[i]=map
}
