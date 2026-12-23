const fs=require('fs'),path=require('path'),{crc32}=require('zlib'),{createHash}=require('crypto')
const root='data/assets-locais/',cache=root+'catalog/'
fs.mkdirSync(cache,{recursive:true})
const files=new Set(fs.readdirSync(root)),entries=new Map(),types={}
for(const file of ['pak01_dir.vpk','maps/3084291314_dir.vpk','aim/maps/aim_map.vpk']){
 const b=fs.readFileSync(root+file)
 if(b.readUInt32LE()!==0x55aa1234||b.readUInt32LE(4)!==2)throw Error(file)
 let i=28
 function str(){const end=b.indexOf(0,i);if(end<0)throw Error(file);const v=b.toString('utf8',i,end);i=end+1;return v}
 for(let ext;ext=str();)for(let dir;dir=str();)for(let base;base=str();){
   const key=(dir===' '?'':dir+'/')+base+'.'+ext
   const id=b.readUInt16LE(i+6),n=b.readUInt16LE(i+4)
   const part=id===32767?file:file.replace('_dir.', '_'+String(id).padStart(3,'0')+'.')
   const available=part.includes('/')?fs.existsSync(root+part):files.has(part)
   const t=types[ext]??={count:0,available:0}
   t.count++;if(available)t.available++
   entries.set(key,{file,part,available,crc:b.readUInt32LE(i),offset:b.readUInt32LE(i+8)+(id===32767?28+b.readUInt32LE(8):0),size:b.readUInt32LE(i+12),pre:b.subarray(i+18,i+18+n)})
   i+=18+n
 }
}
function embedGlbTextures(file,outputRoot){
 const result=require('child_process').spawnSync(process.execPath,[path.join(__dirname,'gltf-textures.cjs'),file,outputRoot],{encoding:'utf8',windowsHide:true})
 if(result.status!==0)throw Error(result.stderr||result.stdout||'Could not embed GLB textures: '+file)
}
const [cmd,query='']=process.argv.slice(2)
if(cmd==='find'){
 let n=0
 for(const [key,r] of entries)if(key.includes(query)&&(!process.argv[4]||key.endsWith(process.argv[4]))){console.log(key,r.part,r.available);if(++n===100)break}
 process.exit()
}
if(cmd==='convert'){
 const r=entries.get(query)
 if(!r?.available||!query.endsWith('_c')||query.includes('..'))throw Error('Unavailable resource '+query)
 const out=cache+r.crc+'-'+path.basename(query)
 const result=out+'/files.json'
 if(fs.existsSync(result)){
   const cached=JSON.parse(fs.readFileSync(result))
   if(cached.every(([f,h])=>fs.existsSync(f)&&hash(fs.readFileSync(f))===h)){
     for(const [f] of cached)if(f.endsWith('.glb'))embedGlbTextures(f,out)
     fs.writeFileSync(result,JSON.stringify(cached.map(([f])=>[f,hash(fs.readFileSync(f))])))
     console.log(result);process.exit()
   }
 }
 fs.mkdirSync(out,{recursive:true})
 const run=require('child_process').spawnSync(root+'vrf/Source2Viewer-CLI.exe',['-i',root+r.file,'-f',query,'-o',out,'-q',.../\.v(mdl|map|nmclip)_c$/.test(query)?['--gltf_export_format','glb','--gltf_export_materials']:['-d']],{encoding:'utf8',windowsHide:true})
 fs.writeFileSync(out+'/report.log',run.stdout+'\n'+run.stderr)
 const outputs=fs.readdirSync(out,{recursive:true}).filter(f=>!['report.log','files.json'].includes(f)&&fs.statSync(out+'/'+f).isFile()).map(f=>out+'/'+f)
 if(run.status||!outputs.length||/Exception|failed to process/.test(run.stderr))throw Error(out+'/report.log')
 for(const file of outputs)if(file.endsWith('.glb'))embedGlbTextures(file,out)
 fs.writeFileSync(result,JSON.stringify(outputs.map(f=>[f,hash(fs.readFileSync(f))])))
 console.log(result);process.exit()
}
function hash(b){return createHash('sha256').update(b).digest('hex')}
const deps=[...require('./data/assets-locais/dependencias.json').resources,...require('./data/assets-locais/inventario.json')]
function resolve(key,seen=new Set()){
 if(seen.has(key))return []
 seen.add(key)
 const r=entries.get(key)
 if(!r?.available)return [{path:key,available:false}]
 const ref=deps.find(x=>x.name===key)
 if(!ref)return []
 return ref.refs.flatMap(({path})=>[{path,available:!!entries.get(path)?.available},...resolve(path,seen)])
}
function verify(r){
 const fd=fs.openSync(root+r.part,'r')
 let crc=crc32(r.pre),done=0
 try{
   const chunk=Buffer.allocUnsafe(Math.min(r.size,128*1024))
   while(done<r.size){
     const n=fs.readSync(fd,chunk,0,Math.min(chunk.length,r.size-done),r.offset+done)
     if(!n)throw Error('Truncated '+r.part)
     crc=crc32(chunk.subarray(0,n),crc);done+=n
   }
   return crc===r.crc
 }finally{fs.closeSync(fd)}
}
const records=[]
const manifest=require('./data/assets-locais/assets.json')
for(const f of files)if(/^weapon_.*glb$/.test(f))manifest['/'+f]='../'+f
for(const f of fs.readdirSync(root+'hands',{recursive:true}))if(/^(idle1|draw2?|light_miss[12]|lookat0[123])_(bayonet|butterfly|karambit)\.glb$/.test(path.basename(f)))manifest['/'+path.basename(f)]='../hands/'+f
for(const [url,relative] of Object.entries(manifest)){
 const name=path.basename(url),visual=path.join(process.env.LOCALAPPDATA,'ClutchScore','visual',name)
 const converted=url.startsWith('/local/')&&name.endsWith('.glb')&&fs.existsSync(visual)?visual:path.normalize(root+'arena/'+relative)
 let key=relative.replaceAll('\\','/').replace('../hands/','').replace(/\.(wav|mp3)$/,'.vsnd_c').replace(/\.svg$/,'.vsvg_c').replace(/\.png$/,'.vtex_c').replace(/\.vpcf$/,'.vpcf_c').replace(/\.glb$/,relative.includes('animation')?'.vnmclip_c':'.vmdl_c')
 if(['ctm_sas.glb','tm_phoenix.glb'].includes(name))key='agents/models/'+name.slice(0,-4)+'/'+key
 if(name==='aim_map.glb')key='maps/aim_map.vmap_c'
 if(!entries.has(key)){
   const matches=[...entries.keys()].filter(k=>k.endsWith('/'+path.basename(key)))
   if(matches.length===1)key=matches[0]
 }
 const origin=entries.get(key),ref=deps.find(x=>x.name===key)
 const a={url,converted:path.relative(process.cwd(),converted),source:origin?key:null,type:path.extname(key),part:origin?.part,available:origin?.available,crc:origin?.crc,dependencies:ref?[...new Map(resolve(key).map(d=>[d.path,d])).values()]:null}
 try{
   if(origin?.available)a.crcOK=verify(origin)
   if(a.crcOK===false)throw Error('Source CRC mismatch')
   const b=fs.readFileSync(converted)
   a.sha256=hash(b);a.bytes=b.length
   if(!b.length)throw Error('empty')
   if(name.endsWith('.glb')){
     if(b.toString('ascii',0,4)!=='glTF'||b.readUInt32LE(8)!==b.length)throw Error('GLB header')
     const j=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)))
     a.missingTextures=j.extras?.missingTextures||[];a.meshes=j.meshes?.length||0;a.clips=j.animations?.length||0;a.skins=j.skins?.length||0
     if(!a.meshes&&!a.clips)throw Error('no geometry or clips')
     for(const v of j.bufferViews||[])if((v.byteOffset||0)+v.byteLength>j.buffers[v.buffer].byteLength)throw Error('buffer bounds')
     if(j.images?.some(x=>x.uri))throw Error('external texture')
   }
   if(name.endsWith('.svg')&&!b.toString().includes('<svg'))throw Error('invalid SVG')
   a.validation=/\.(glb|svg)$/.test(name)?'structure':'hash only'
 }catch(e){a.error=e.message}
 records.push(a)
}
const conversions=[]
for(const dir of fs.readdirSync(cache)){
 const file=cache+dir+'/report.log'
 if(!fs.existsSync(file))continue
 const report=fs.readFileSync(file,'utf8')
 const missing=[...new Set(report.match(/pak01_\d+\.vpk/g)||[])]
 const ok=fs.existsSync(cache+dir+'/files.json')
 conversions.push({dir,ok,missing,report:file})
}
fs.writeFileSync('ASSET_REGISTRY.json',JSON.stringify({types,records,conversions},null,2))
if(records.some(x=>x.error))process.exitCode=1
console.log(entries.size,records.length,records.filter(x=>x.source).length,records.filter(x=>x.error).map(a=>a.url))
