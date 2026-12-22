const assert=require('node:assert/strict')
const {verifyFirebaseIdToken}=require('./firebase-token.cjs')
const {startFirebaseCertServer}=require('./firebase-test-auth.cjs')

;(async()=>{
 const certs=await startFirebaseCertServer()
 try{
   const steamId='76561198000000000'
   const token=certs.createToken(steamId)
   assert.deepEqual(await verifyFirebaseIdToken(token,'clutch-score',certs.url),{steamId})
   assert.equal(await verifyFirebaseIdToken(token,'other-project',certs.url),null)
   assert.equal(await verifyFirebaseIdToken(certs.createToken('not-steam'), 'clutch-score',certs.url),null)
   assert.equal(await verifyFirebaseIdToken(certs.createToken(steamId,{exp:1}), 'clutch-score',certs.url),null)
   const parts=token.split('.')
   parts[2]=(parts[2][0]==='A'?'B':'A')+parts[2].slice(1)
   const altered=parts.join('.')
   assert.equal(await verifyFirebaseIdToken(altered,'clutch-score',certs.url),null)
   console.log('Firebase ID token signature, audience, issuer and Steam UID checks OK')
 }finally{await certs.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
