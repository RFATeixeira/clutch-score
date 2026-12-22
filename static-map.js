// Merge index lists only when every attribute, transform and material matches.
// Keep transparent draws separate so Three can sort each one.
export function batchStatic(root){
 const groups=new Map(),ids=new WeakMap()
 let serial=0
 function id(obj){
   if(!ids.has(obj))ids.set(obj,++serial)
   return ids.get(obj)
 }
 root.updateMatrixWorld(true)
 root.traverse(o=>{
   if(!o.isMesh||o.isSkinnedMesh||o.children.length||o.material.transparent||o.morphTargetInfluences)return
   const g=o.geometry
   if(!g.index||g.groups.length||g.drawRange.start||g.drawRange.count!==Infinity)return
   const attrs=Object.keys(g.attributes).sort().map(k=>k+id(g.attributes[k]))
   const key=[id(o.material),o.matrixWorld.elements,...attrs].join('|')
   if(!groups.has(key))groups.set(key,[])
   groups.get(key).push(o)
 })
 for(const list of groups.values()){
   if(list.length<2)continue
   const indices=[]
   for(const mesh of list){
     const idx=mesh.geometry.index
     for(let i=0;i<idx.count;i++)indices.push(idx.getX(i))
   }
   const first=list[0],geometry=new first.geometry.constructor()
   for(const [key,a] of Object.entries(first.geometry.attributes))geometry.setAttribute(key,a)
   geometry.setIndex(indices)
   geometry.boundingSphere=first.geometry.boundingSphere?.clone()??null
   geometry.computeBoundingSphere()
   first.geometry=geometry
   for(const extra of list.slice(1))extra.removeFromParent()
 }
}
