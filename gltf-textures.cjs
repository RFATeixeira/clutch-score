const fs=require('node:fs')
const path=require('node:path')

async function embedTextures(file,outputRoot){
 const source=fs.readFileSync(file)
 if(source.toString('ascii',0,4)!=='glTF'||source.readUInt32LE(4)!==2||source.readUInt32LE(8)!==source.length)throw Error('Invalid GLB '+file)
 const chunks=[]
 for(let offset=12;offset<source.length;){
  const length=source.readUInt32LE(offset),type=source.readUInt32LE(offset+4)
  if(offset+8+length>source.length)throw Error('Invalid GLB chunk '+file)
  chunks.push({type,data:source.subarray(offset+8,offset+8+length)})
  offset+=8+length
 }
 const json=chunks.find(x=>x.type===0x4e4f534a),bin=chunks.find(x=>x.type===0x004e4942)
 if(!json)throw Error('Missing GLB JSON '+file)
 const doc=JSON.parse(json.data.toString('utf8').trimEnd())
 const external=(doc.images||[]).filter(image=>image.uri)
 if(!external.length)return 0
 if(!bin||doc.buffers?.length!==1||doc.buffers[0].uri)throw Error('Cannot embed GLB textures '+file)
 const sharp=require('sharp')
 const allowedRoot=path.resolve(outputRoot)+path.sep
 let binary=Buffer.from(bin.data),cursor=binary.length
 if(doc.buffers[0].byteLength>binary.length)throw Error('Invalid GLB buffer '+file)
 if(!doc.bufferViews)doc.bufferViews=[]
 for(const image of external){
  const texture=path.resolve(path.dirname(file),decodeURIComponent(image.uri))
  if(!texture.startsWith(allowedRoot))throw Error('Texture escapes conversion output: '+image.uri)
  const bytes=await sharp(texture).resize({width:2048,height:2048,fit:'inside',withoutEnlargement:true}).webp({quality:90,alphaQuality:100,effort:5}).toBuffer()
  const offset=(cursor+3)&~3
  if(offset>cursor)binary=Buffer.concat([binary,Buffer.alloc(offset-cursor)])
  const sourceIndex=doc.images.indexOf(image)
  image.bufferView=doc.bufferViews.length
  image.mimeType='image/webp'
  delete image.uri
  doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length})
  binary=Buffer.concat([binary,bytes])
  cursor=offset+bytes.length
  for(const textureDef of doc.textures||[]){
   if(textureDef.source!==sourceIndex)continue
   if(!textureDef.extensions)textureDef.extensions={}
   textureDef.extensions.EXT_texture_webp={source:sourceIndex}
   delete textureDef.source
  }
 }
 for(const key of ['extensionsUsed','extensionsRequired']){
  if(!doc[key])doc[key]=[]
  if(!doc[key].includes('EXT_texture_webp'))doc[key].push('EXT_texture_webp')
 }
 doc.buffers[0].byteLength=cursor
 const jsonBytes=Buffer.from(JSON.stringify(doc),'utf8')
 const jsonPadded=Buffer.concat([jsonBytes,Buffer.alloc((4-jsonBytes.length%4)%4,0x20)])
 const binPadded=Buffer.concat([binary,Buffer.alloc((4-binary.length%4)%4)])
 const rebuilt=[]
 for(const chunk of chunks){
  const data=chunk.type===0x4e4f534a?jsonPadded:chunk.type===0x004e4942?binPadded:chunk.data
  const header=Buffer.alloc(8)
  header.writeUInt32LE(data.length,0);header.writeUInt32LE(chunk.type,4)
  rebuilt.push(header,data)
 }
 const header=Buffer.alloc(12),length=12+rebuilt.reduce((total,part)=>total+part.length,0)
 header.write('glTF',0);header.writeUInt32LE(2,4);header.writeUInt32LE(length,8)
 fs.writeFileSync(file,Buffer.concat([header,...rebuilt]))
 return external.length
}

if(require.main===module){
 const [file,outputRoot]=process.argv.slice(2)
 if(!file||!outputRoot)throw Error('Usage: node gltf-textures.cjs <glb> <conversion-root>')
 embedTextures(file,outputRoot).then(count=>{
  if(count)console.log('Embedded '+count+' WebP textures in '+path.basename(file))
 }).catch(error=>{
  console.error(error.message)
  process.exitCode=1
 })
}

module.exports=embedTextures
