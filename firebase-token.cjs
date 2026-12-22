const crypto=require('node:crypto')

const CERT_URL='https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
const STEAM_ID=/^765\d{14}$/
const certCache=new Map()

async function loadCerts(url,refresh=false){
 const cached=certCache.get(url)
 if(!refresh&&cached&&cached.expiresAt>Date.now())return cached.keys
 const response=await fetch(url,{signal:AbortSignal.timeout(8000)})
 if(!response.ok)throw Error('Firebase public-key endpoint returned '+response.status+'.')
 const keys=await response.json()
 if(!keys||typeof keys!=='object'||Array.isArray(keys)||
    Object.values(keys).some(value=>typeof value!=='string'))
   throw Error('Firebase public-key response is invalid.')
 const maxAge=response.headers.get('cache-control')?.match(/max-age=(\d+)/i)
 const ttl=maxAge?Math.min(Number(maxAge[1]),3600)*1000:300000
 certCache.set(url,{keys,expiresAt:Date.now()+ttl})
 return keys
}

async function verifyFirebaseIdToken(token,projectId,certUrl=CERT_URL,now=Date.now()){
 if(typeof token!=='string'||token.length>8192||typeof projectId!=='string')return null
 const parts=token.split('.')
 if(parts.length!==3||parts.some(part=>!part||!/^[A-Za-z0-9_-]+$/.test(part)))return null
 let header,payload,signature
 try{
   header=JSON.parse(Buffer.from(parts[0],'base64url').toString('utf8'))
   payload=JSON.parse(Buffer.from(parts[1],'base64url').toString('utf8'))
   signature=Buffer.from(parts[2],'base64url')
 }catch{return null}
 if(!header||typeof header!=='object'||Array.isArray(header)||
    !payload||typeof payload!=='object'||Array.isArray(payload))return null
 const nowSeconds=Math.floor(now/1000)
 if(header.alg!=='RS256'||typeof header.kid!=='string'||
    payload.aud!==projectId||payload.iss!=='https://securetoken.google.com/'+projectId||
    typeof payload.sub!=='string'||!STEAM_ID.test(payload.sub)||
    !Number.isSafeInteger(payload.exp)||payload.exp<=nowSeconds||
    !Number.isSafeInteger(payload.iat)||payload.iat>nowSeconds+60||
    payload.exp-payload.iat>3600||!Number.isSafeInteger(payload.auth_time)||
    payload.auth_time>payload.iat||payload.auth_time>nowSeconds+60||
    payload.firebase?.sign_in_provider!=='custom')return null
 let keys=await loadCerts(certUrl)
 let cert=keys[header.kid]
 if(!cert){
   keys=await loadCerts(certUrl,true)
   cert=keys[header.kid]
 }
 if(!cert)return null
 const signed=Buffer.from(parts[0]+'.'+parts[1])
 if(!crypto.verify('RSA-SHA256',signed,cert,signature))return null
 return {steamId:payload.sub}
}

module.exports={verifyFirebaseIdToken}
