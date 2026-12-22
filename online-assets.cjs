const paths=new Set(['/weapon_arms.glb','/local/panorama.json','/local/aim_map.glb'])
const addLocal=file=>paths.add('/local/'+file)

for(const name of [
 'ak47','awp','deagle','glock','m4a1','m4a1_silencer','usp_silencer',
 'bayonet','knife_butterfly','knife_karambit',
 'armor','ct_logo_1c','t_logo_1c','bullet_burst_on','bullet_burst_off',
 'bullet_auto','ammo_single','icon_headshot','penetrate'
])addLocal(name+'.svg')

for(const weapon of [
 'rif_ak47','rif_m4a4','rif_m4a1_silencer','pist_deagle','snip_awp',
 'pist_glock18','pist_usp_silencer'
])for(const suffix of ['','_mag'])addLocal('weapon_'+weapon+suffix+'.glb')

const firearmRigs=['ak','m4a4','m4a4','deagle','awp','glock','pistol']
for(let i=0;i<firearmRigs.length;i++){
 const name=firearmRigs[i]
 for(const move of ['idle','draw','shoot1','reload','lookat01'])
   addLocal((i===6&&move==='draw'?'draw_silenced':move)+'_'+name+'.glb')
}

for(const name of ['karambit','butterfly','bayonet']){
 paths.add('/weapon_knife_'+name+'.glb')
 const moves=['idle1','draw','light_miss1','light_miss2','lookat01']
 if(name==='butterfly')moves.push('lookat02','lookat03','draw2')
 for(const move of moves)paths.add('/'+move+'_'+name+'.glb')
}

for(const agent of ['ctm_sas','tm_phoenix'])addLocal(agent+'.glb')
for(const type of ['rifle','pistol','knife'])
 for(const state of ['idle','run_n','walk_n','idle_crouch','crouch_n','jump_n'])
   addLocal('world_'+state+'_'+type+'.glb')

for(const file of [
 'palm_tree_01.glb','italy_wood_crate_1.glb','plastic_barrel_1.glb',
 'scope_circle_png.png','scope_lens_tga.png','scope_line_blur_tga.png',
 'spark.png','sparks_seq4.png',
 'weapon_tracers_assrifle.vpcf','weapon_tracers_pistol.vpcf','weapon_tracers_rifle.vpcf'
])addLocal(file)

for(const file of [
 'headshot_armor_01.wav','headshot_noarmor_01.wav',
 'concrete_impact_bullet1.wav','concrete_impact_bullet2.wav',
 'metal_solid_impact_bullet1.wav','metal_solid_impact_bullet2.wav',
 'wood_box_impact_bullet1.wav','wood_box_impact_bullet2.wav',
 'flesh_impact_bullet1.wav','flesh_impact_bullet2.wav',
 'knife_slash1.wav','ak47_01.wav','m4a1_01.wav','m4a1_silencer_01.wav',
 'deagle_01.wav','awp_01.wav','glock_01.wav','usp_01.wav',
 'concrete_ct_01.wav','concrete_ct_02.wav','concrete_ct_03.wav','concrete_ct_04.wav',
 'ak47_clipout_01.wav','ak47_draw.wav','ak47_boltpull_01.wav',
 'm4a1_clipin.mp3','m4a1_clipout.mp3','m4a1_draw.mp3',
 'de_clipin.mp3','de_clipout.wav','de_draw.wav',
 'glock_clipin.wav','glock_clipout.wav','glock_draw.wav',
 'usp_clipin.wav','usp_clipout.wav','usp_draw.wav',
 'awp_clipin.mp3','awp_clipout.mp3','awp_draw.wav','awp_boltback.wav'
])addLocal(file)

module.exports=Array.from(paths).sort()
