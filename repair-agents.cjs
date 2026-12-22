const fs=require('fs')
for(const agent of ['ctm_sas','tm_phoenix']){
 const file='data/assets-locais/arena/'+agent+'.glb'
 const {j,bin}=require('./data/assets-locais/aim/glb.cjs')(file)
 const removed=[]
 const keep=j.images.map((img,i)=>{
   const v=j.bufferViews[img.bufferView]
   const b=bin.subarray(v.byteOffset,v.byteOffset+v.byteLength)
   if(b.length!==68||b.toString('hex',52,56)!=='efa34599')return true
   removed.push(img.name);return false
 })
 const ids=new Map()
 const images=j.images.filter((img,i)=>{if(!keep[i])return false;ids.set(i,ids.size);return true})
 const tex=new Map()
 const textures=j.textures.filter((t,i)=>{if(!ids.has(t.source))return false;t.source=ids.get(t.source);tex.set(i,tex.size);return true})
 for(const m of j.materials)for(const obj of [m,m.pbrMetallicRoughness].filter(Boolean))for(const [k,v] of Object.entries(obj)){
   if(!k.endsWith('Texture')||v?.index==null)continue
   if(tex.has(v.index))v.index=tex.get(v.index)
   else delete obj[k]
 }
 if(!removed.length)continue
 console.log(agent,removed)
 Object.assign(j,{images,textures,extras:{...j.extras,missingTextures:removed}})
 let json=Buffer.from(JSON.stringify(j));json=Buffer.concat([json,Buffer.alloc((-json.length)&3,32)])
 const words=(...a)=>Buffer.from(new Uint32Array(a).buffer)
 fs.writeFileSync(file,Buffer.concat([words(0x46546c67,2,28+bin.length+json.length,json.length,0x4e4f534a),json,words(bin.length,0x004e4942),bin]))
}

