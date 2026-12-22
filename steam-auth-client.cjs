function base64Url(bytes){
 let binary=''
 for(const byte of bytes)binary+=String.fromCharCode(byte)
 return btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
}

async function createSteamPkce(webCrypto=globalThis.crypto){
 const verifierBytes=webCrypto.getRandomValues(new Uint8Array(32))
 const verifier=base64Url(verifierBytes)
 const digest=await webCrypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))
 return {verifier,challenge:base64Url(new Uint8Array(digest))}
}

function consumeSteamCode(locationObject=globalThis.location,historyObject=globalThis.history){
 const fragment=new URLSearchParams(locationObject.hash.slice(1))
 const code=fragment.get('steam_code')
 if(!code)return null
 fragment.delete('steam_code')
 const suffix=fragment.toString()
 historyObject.replaceState(historyObject.state,'',
   locationObject.pathname+locationObject.search+(suffix?'#'+suffix:''))
 return code
}

module.exports={base64Url,createSteamPkce,consumeSteamCode}
