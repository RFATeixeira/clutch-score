const fs=require('node:fs'),path=require('node:path')
// Private sidecar for file:// and client-side import. Never included in dist.
const base=path.join(__dirname,'data','assets-locais')
if(fs.existsSync(path.join(base,'assets.json'))){
 const manifest=JSON.parse(fs.readFileSync(path.join(base,'assets.json')))
 const files={}
 for(const [url,file] of Object.entries(manifest)){
   if(!/\.(glb|svg|json)$/.test(url)||/palm_tree|barrel|wood_crate|world_idle_ak/.test(url))continue
   files[url]=path.join('arena',file)
 }
 for(const name of fs.readdirSync(base))if(/^weapon_.*\.glb$/.test(name))files['/'+name]=name
 for(const file of fs.readdirSync(path.join(base,'hands'),{recursive:true})){
   const name=path.basename(file)
   if(/^(idle1|draw2?|light_miss[12]|lookat0[123])_(bayonet|butterfly|karambit)\.glb$/.test(name))files['/'+name]=path.join('hands',file)
 }
 const out=path.join(base,'offline-models.js')
 if(!fs.existsSync(out)||Object.values(files).some(f=>fs.statSync(path.join(base,f)).mtimeMs>fs.statSync(out).mtimeMs)||fs.statSync(__filename).mtimeMs>fs.statSync(out).mtimeMs){
   fs.writeFileSync(out,'window.clutchModels={\n')
   let first=true
   for(const [url,file] of Object.entries(files)){
     fs.appendFileSync(out,(first?'':',\n')+JSON.stringify(url)+':"'+fs.readFileSync(path.join(base,file)).toString('base64')+'"')
     first=false
   }
   fs.appendFileSync(out,'\n}')
 }
}
