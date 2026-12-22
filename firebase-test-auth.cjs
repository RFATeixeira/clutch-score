const crypto=require('node:crypto')
const http=require('node:http')
const {once}=require('node:events')

async function startFirebaseCertServer(){
 const {privateKey,publicKey}=crypto.generateKeyPairSync('rsa',{modulusLength:2048})
 const kid='clutch-score-test-key'
 const publicPem=publicKey.export({type:'spki',format:'pem'})
 const server=http.createServer((req,res)=>{
   res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'public, max-age=300'})
   res.end(JSON.stringify({[kid]:publicPem}))
 })
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 const url='http://127.0.0.1:'+server.address().port+'/certs'
 function createToken(steamId,claims={}){
   const now=Math.floor(Date.now()/1000)
   const header=Buffer.from(JSON.stringify({alg:'RS256',kid,typ:'JWT'})).toString('base64url')
   const payload=Buffer.from(JSON.stringify({
     aud:'clutch-score',
     iss:'https://securetoken.google.com/clutch-score',
     sub:steamId,
     iat:now,
     exp:now+3600,
     auth_time:now,
     firebase:{sign_in_provider:'custom'},
     ...claims
   })).toString('base64url')
   const input=header+'.'+payload
   return input+'.'+crypto.sign('RSA-SHA256',Buffer.from(input),privateKey).toString('base64url')
 }
 return {
   url,
   createToken,
   close:()=>new Promise((resolve,reject)=>server.close(error=>error?reject(error):resolve()))
 }
}

module.exports={startFirebaseCertServer}
