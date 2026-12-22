const local=['localhost','127.0.0.1'].includes(location.hostname)
const file=location.protocol==='file:'
const models=new Map()
export const assetURL=path=>models.get(path)??(local||file?path:'/web-assets'+path)
function unpack(files){
 for(const [key,data] of Object.entries(files)){
   if(!/^\/(local\/)?[a-z0-9_]+\.(glb|svg|json)$/i.test(key))continue
   const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(data):Uint8Array.from(atob(data),c=>c.charCodeAt(0))
   const type=key.endsWith('.json')?'application/json':key.endsWith('.svg')?'image/svg+xml':'model/gltf-binary'
   models.set(key,URL.createObjectURL(new Blob([bytes],{type})))
 }
 if(!models.has('/weapon_arms.glb'))throw Error('Pacote incompleto')
}
export async function initModels(){
 if(local){
   try{if((await fetch('/local/knife_karambit.svg')).ok)return}catch{}
 }
 if(location.protocol==='file:'){
   const script=document.createElement('script')
   script.src='data/assets-locais/offline-models.js'
   await new Promise(done=>{script.onload=script.onerror=done;document.head.append(script)})
   script.remove()
   if(window.clutchModels){unpack(window.clutchModels);delete window.clutchModels;return}
 }
 if(!local&&location.protocol!=='file:')return
 const input=document.getElementById('modelFile')
 input.parentElement.hidden=false
 document.getElementById('modelStatus').textContent='Selecione o pacote local de modelos para continuar.'
 await new Promise(resolve=>{
   input.onchange=async()=>{
     const file=input.files[0]
     if(!file)return
     try{
       const text=await file.text()
       unpack(JSON.parse(text.replace(/^window\.clutchModels=/,'')))
       input.parentElement.hidden=true
       resolve()
     }catch{input.value='';document.getElementById('modelStatus').textContent='Arquivo de modelos inválido.'}
   }
 })
}
