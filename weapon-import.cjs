const fs=require('fs')
const text=fs.readFileSync('data/assets-locais/catalog/2134748900-weapons.vdata_c/scripts/weapons.vdata','utf8')
const specs={}
for(const [i,name] of ['ak47','m4a1','m4a1_silencer','deagle','awp','glock','usp_silencer'].entries()){
 const block=text.split('\n\tweapon_'+name+' =')[1].split('\n\t}')[0]
 const value=k=>{
   const line=block.split('\n').find(l=>l.trim().startsWith(k+' = '))
   if(!line)throw Error(name+' '+k)
   return JSON.parse(line.split(' = ')[1].trim())
 }
 const speed=value('m_flMaxSpeed'),cycle=value('m_flCycleTime')
 specs[i+8]={deploy:value('m_flDeployDuration'),zoomLevels:value('m_nZoomLevels'),burstMode:value('m_bHasBurstMode'),burstCycle:value('m_flCycleTimeWhenInBurstMode'),burstInterval:value('m_flTimeBetweenBurstShots'),cap:value('m_iMaxClip1'),rate:Array.isArray(cycle)?cycle[0]:cycle,speed:+(speed[0]*.0254).toFixed(4),zoomSpeed:+(speed[1]*.0254).toFixed(4),damageBase:value('m_nDamage'),armorRatio:value('m_flArmorRatio'),head:value('m_flHeadshotMultiplier')}
 for(const key of ['Spread','InaccuracyMove','InaccuracyStand','InaccuracyCrouch','InaccuracyJump','InaccuracyFire'])specs[i+8][key]=value('m_fl'+key)
}
fs.writeFileSync('weapon-stats.cjs','// Gameplay parameters derived from local weapons.vdata, CRC 2134748900.\nmodule.exports='+JSON.stringify(specs,null,2)+'\n')
