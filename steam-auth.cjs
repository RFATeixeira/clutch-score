const crypto = require('node:crypto')

const SESSION_ISSUER = 'clutch-score'
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60
const STEAM_ID = /^765\d{14}$/

function createSessionToken(steamId, secret, now = Date.now()) {
  if (!STEAM_ID.test(steamId) || typeof secret !== 'string' || secret.length < 32)
    throw new Error('Steam session configuration is invalid.')
  const header = Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url')
  const payload = Buffer.from(JSON.stringify({
    iss:SESSION_ISSUER,
    sub:steamId,
    iat:Math.floor(now/1000),
    exp:Math.floor(now/1000)+SESSION_TTL_SECONDS
  })).toString('base64url')
  const input = header+'.'+payload
  const signature = crypto.createHmac('sha256',secret).update(input).digest('base64url')
  return input+'.'+signature
}

function verifySessionToken(token, secret, now = Date.now()) {
  if(typeof token!=='string'||typeof secret!=='string'||secret.length<32)return null
  const parts=token.split('.')
  if(parts.length!==3||parts.some(part=>!part))return null
  let header,payload
  try{
    header=JSON.parse(Buffer.from(parts[0],'base64url').toString('utf8'))
    payload=JSON.parse(Buffer.from(parts[1],'base64url').toString('utf8'))
  }catch{return null}
  if(header.alg!=='HS256'||header.typ!=='JWT'||payload.iss!==SESSION_ISSUER||
     !STEAM_ID.test(payload.sub)||!Number.isSafeInteger(payload.exp)||
     payload.exp<=Math.floor(now/1000)||!Number.isSafeInteger(payload.iat)||
     payload.iat>Math.floor(now/1000))return null
  const expected=crypto.createHmac('sha256',secret).update(parts[0]+'.'+parts[1]).digest()
  let received
  try{received=Buffer.from(parts[2],'base64url')}catch{return null}
  if(received.length!==expected.length||!crypto.timingSafeEqual(received,expected))return null
  return {steamId:payload.sub}
}

function steamIdFromOpenId(params) {
  if(params.get('openid.ns')!=='http://specs.openid.net/auth/2.0'||
     params.get('openid.mode')!=='id_res'||
     params.get('openid.op_endpoint')!=='https://steamcommunity.com/openid/login')return null
  const claimed=params.get('openid.claimed_id')
  const identity=params.get('openid.identity')
  const match=typeof claimed==='string'&&claimed.match(/^https:\/\/steamcommunity\.com\/openid\/id\/(765\d{14})$/)
  if(!match||identity!==claimed)return null
  return match[1]
}

module.exports={createSessionToken,verifySessionToken,steamIdFromOpenId,SESSION_TTL_SECONDS}
