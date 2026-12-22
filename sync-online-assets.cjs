const fs=require('node:fs')
const path=require('node:path')

const base=path.resolve(__dirname,'data','assets-locais')
const manifestPath=path.join(base,'assets.json')
if(!fs.existsSync(manifestPath))throw Error('Local asset manifest is missing: '+manifestPath)
const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'))
const outputRoot=path.join(__dirname,'web-assets')
const entries=require('./online-assets.cjs')
const handRoot=path.join(base,'hands')
const handFiles=[]
for(const relative of fs.readdirSync(handRoot,{recursive:true})){
 const file=path.join(handRoot,relative)
 if(fs.statSync(file).isFile())handFiles.push(file)
}

function sourceFor(url){
 if(manifest[url])return path.resolve(base,'arena',manifest[url])
 const relative=url.replace(/^\/+/,'')
 const direct=path.resolve(base,relative)
 if(fs.existsSync(direct))return direct
 const matches=handFiles.filter(file=>path.basename(file)===path.basename(relative))
 if(matches.length===1)return matches[0]
 return null
}

let total=0
for(const url of entries){
 if(!/^\/(?:local\/)?[A-Za-z0-9_.-]+\.(?:glb|svg|json|png|vpcf|wav|mp3)$/i.test(url))
   throw Error('Unsupported online asset path: '+url)
 const source=sourceFor(url)
 if(!source||!fs.existsSync(source))throw Error('Missing local asset for '+url)
 const relative=url.replace(/^\/+/,'')
 const destination=path.resolve(outputRoot,relative)
 if(!destination.startsWith(outputRoot+path.sep))throw Error('Unsafe output path: '+url)
 fs.mkdirSync(path.dirname(destination),{recursive:true})
 if(/\.(svg|vpcf)$/i.test(relative))
   fs.writeFileSync(destination,fs.readFileSync(source,'utf8').replace(/[ \t]+$/gm,''))
 else fs.copyFileSync(source,destination)
 total+=fs.statSync(destination).size
}
console.log('Copied '+entries.length+' selected assets ('+total+' bytes) to web-assets/.')
