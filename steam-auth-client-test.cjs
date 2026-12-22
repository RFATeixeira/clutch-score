const assert=require('node:assert/strict')
const {webcrypto}=require('node:crypto')
const {createSteamPkce,consumeSteamCode}=require('./steam-auth-client.cjs')

;(async()=>{
 const {verifier,challenge}=await createSteamPkce(webcrypto)
 assert.match(verifier,/^[A-Za-z0-9_-]{43}$/)
 const digest=await webcrypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))
 const expected=Buffer.from(digest).toString('base64url')
 assert.equal(challenge,expected)
 const replaced=[]
 const code=consumeSteamCode(
   {hash:'#steam_code=one-time-code&theme=dark',pathname:'/',search:'?from=steam'},
   {state:{keep:true},replaceState:(state,title,url)=>replaced.push({state,title,url})}
 )
 assert.equal(code,'one-time-code')
 assert.deepEqual(replaced,[{state:{keep:true},title:'',url:'/?from=steam#theme=dark'}])
 console.log('Steam PKCE verifier/challenge and one-time fragment cleanup OK')
})().catch(error=>{console.error(error);process.exitCode=1})
