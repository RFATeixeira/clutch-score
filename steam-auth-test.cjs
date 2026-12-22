const assert=require('node:assert/strict')
const {createSessionToken,verifySessionToken,steamIdFromOpenId}=require('./steam-auth.cjs')
const secret='test-session-secret-with-at-least-32-characters'
const steamId='76561198000000000'
const token=createSessionToken(steamId,secret,1_800_000_000_000)
assert.deepEqual(verifySessionToken(token,secret,1_800_000_001_000),{steamId})
assert.equal(verifySessionToken(token,'a-different-secret-with-at-least-32-chars',1_800_000_001_000),null)
assert.equal(verifySessionToken(token,secret,1_800_700_000_000),null)
assert.throws(()=>createSessionToken('not-a-steam-id',secret))
const openId=new URLSearchParams({
 'openid.ns':'http://specs.openid.net/auth/2.0',
 'openid.mode':'id_res',
 'openid.op_endpoint':'https://steamcommunity.com/openid/login',
 'openid.claimed_id':'https://steamcommunity.com/openid/id/'+steamId,
 'openid.identity':'https://steamcommunity.com/openid/id/'+steamId
})
assert.equal(steamIdFromOpenId(openId),steamId)
openId.set('openid.identity','https://steamcommunity.com/openid/id/76561198000000001')
assert.equal(steamIdFromOpenId(openId),null)
console.log('Steam session tokens and OpenID identity validation OK')
