export function createHUD({$,text,icon,itemName,assetURL,sim}){
const hudURL=name=>assetURL('/local/'+name+'.svg')
let hudKey='',radarMap
const radar=$('radar').getContext('2d')
function drawRadar(p,index,localBlocks){
 if(radarMap!==localBlocks){
   radarMap=localBlocks
   text('zoneName',sim.names[index])
   const scale=index===3?6.45:9
   radar.setTransform(scale,0,0,scale,180,180)
   radar.clearRect(-40,-40,80,80)
   radar.fillStyle='#89909a66'
   const x=index===3?23.67:16,z=index===3?15.34:12
   radar.fillRect(-x,-z,x*2,z*2)
   for(const b of localBlocks){
     radar.fillStyle=b.h>2?'#141820':'#b7bfcb99'
     radar.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d)
   }
 }
 const scale=index===3?6.45:9
 $('radarBox').style.setProperty('--px',(50+p.x*scale/3.6)+'%')
 $('radarBox').style.setProperty('--pz',(50+p.z*scale/3.6)+'%')
 $('radarBox').style.setProperty('--dir',-p.yaw+'rad')
}
// Build only supported Panorama controls. No code, external URLs or raw markup
// from a private model pack are executed.
let templates,center,counter,clip,reserve,mode,health,armor,ct,tr,seal,ammo
function panel([tag,id,classes,binding,image,width,children]){
 const el=document.createElement(tag==='Image'?'img':tag==='Label'?'span':'div')
 el.className=classes
 if(id)el.dataset.panel=id
 if(binding)el.dataset.binding=binding
 if(image)el.dataset.image=image
 if(tag==='Image'){
   el.alt=''
   if(/^\d+px$/.test(width))el.style.width=width
 }
 for(const child of children)el.append(panel(child))
 return el
}
const byId=(el,id)=>el.querySelector('[data-panel="'+id+'"]')
async function load(){
 const response=await fetch(assetURL('/local/panorama.json'))
 if(!response.ok)throw Error('Panorama indisponível. Atualize o pacote local de modelos.')
 const pack=await response.json()
 templates=pack.templates
 const match=$('match')
 for(const [name,value] of Object.entries(pack.metrics)){
   if(!Number.isFinite(value)||value<0||value>1500)throw Error('Invalid HUD metric')
   match.style.setProperty('--p-'+name,value+'px')
 }
 match.classList.add('panorama')
 center=panel(templates.center)
 counter=panel(templates.counter)
 center.id='panoCenter';counter.id='panoCounter'
 const size=()=>match.style.setProperty('--p-scale',Math.min(innerWidth/830,Math.max(.68,innerHeight/1080)))
 size();addEventListener('resize',size)
 const map=panel(templates.radar)
 byId(map,'Radar__Round--InnerTransform').append($('radar'))
 $('radarBox').prepend(map)
 const mark=$('killMark')
 for(const id of ['health','teamSeal','ammo','roundTime','vest'])$(id).remove()
 match.append(center,counter)
 byId(counter,'TimerText').id='roundTime'
 ct=byId(counter,'ScoreCT');tr=byId(counter,'ScoreT')
 const labels=center.querySelectorAll('[data-binding="{d:health}"]')
 labels[0].remove()
 health=labels[1];health.id='health'
 armor=center.querySelector('[data-binding="{d:armor}"]')
 armor.id='vest'
 seal=center.querySelector('.hud-HA-center')
 seal.append(mark)
 ammo=center.querySelector('.hud-WPN-ammo-reserve')
 ammo.id='ammo'
 clip=center.querySelector('[data-binding="{d:ammo_clip}"]')
 reserve=byId(center,'HudReserveAmmoCounter')
 mode=center.querySelector('.hud-WPN-ammo-icon--single')
 center.querySelector('.hud-HA-ammo-mode-icon_container').replaceChildren(mode)
 center.querySelector('.hud-HA-icon-container').remove()
 center.querySelector('.HudSpecplayer__Avatar').remove()
 for(const img of center.querySelectorAll('img[data-image]')){
   if(img===mode)continue
   if(!['armor','ct_logo_1c','t_logo_1c'].includes(img.dataset.image)){img.remove();continue}
   img.src=hudURL(img.dataset.image)
   await img.decode()
 }
}
function notice(e,mine,rival){
 const row=panel(templates.notice)
 const content=row.querySelector('.DeathNoticeContent')
 const attacker=byId(row,'Attacker'),victim=byId(row,'Victim')
 attacker.textContent=mine?'Você':rival
 victim.textContent=mine?rival:'Você'
 const gun=byId(row,'Weapon')
 gun.src=icon(e.gun,e.blade).src
 gun.classList.add('gunIcon')
 const wall=byId(row,'Penetrate'),hs=byId(row,'HeadShot')
 function badge(el,type){
   el.src=hudURL(el.dataset.image)
   el.classList.add('killBadge',type)
   el.alt=type==='hs'?'Headshot':'Varado'
   return el
 }
 content.replaceChildren(attacker,gun)
 if(e.through)content.append(badge(wall,'wall'))
 if(e.zone===0&&e.gun!==3)content.append(badge(hs,'hs'))
 content.append(victim)
 row.replaceChildren(content)
 row.classList.toggle('mine',mine)
 return row
}
function updateHud(p,w,match,me,index,localBlocks,isLan){
 drawRadar(p,index,localBlocks)
 const sec=Math.floor(match.clock)
 text('roundTime',Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'))
 const signature=[index,me,isLan,match.free,match.target,match.score.join(),p.hp,p.armor,p.burstOn,p.gun,p.blade,p.kit.join(),p.ammo[p.gun],!!p.reload].join('|')
 if(signature===hudKey)return
 hudKey=signature
 $('match').classList.toggle('gold',!!me)
 counter.classList.toggle('training',!!match.free)
 ct.textContent=match.score[0];tr.textContent=match.score[1]
 ct.classList.toggle('mine',!me);tr.classList.toggle('mine',!!me)
 $('score').hidden=!match.free
 if(match.free)text('score','FREEPLAY   ·   '+['Arena vazia','Alvo exposto','Alvo com madeira','Inimigo imortal'][match.target]+'   ·   T para alternar')
 seal.querySelector('.hud-HA-center-ct-icon').hidden=!!me
 seal.querySelector('.hud-HA-center-t-icon').hidden=!me
 text('health',String(p.hp));text('vest',String(p.armor??0))
 center.style.setProperty('--hp',p.hp+'%')
 center.classList.toggle('critical',p.hp<=25)
 const inv=$('loadout')
 const kitKey=p.hp?[p.gun,p.blade,...p.kit].join('|'):'dead'
 if(inv.dataset.kit!==kitKey){
   inv.dataset.kit=kitKey;inv.replaceChildren()
   if(p.hp)p.kit.forEach((id,i)=>{
     if(id==null)return
     const row=panel(templates.WeaponRow),item=panel(templates.WeaponIcon)
     row.querySelector('.weapon-row-number').textContent=i+1
     const img=item.querySelector('.weapon-selection-item-icon-main')
     img.src=icon(id,p.blade).src
     const label=item.querySelector('.weapon-selection-item-name-text')
     label.textContent=itemName(id,p.blade)
     item.replaceChildren(img,label)
     byId(row,'icon-container').append(item)
     row.classList.toggle('held',id===p.gun)
     inv.append(row)
   })
 }
 const label=itemName(p.gun,p.blade)
 const desc=p.hp?(p.reload?'Recarregando…':label):'Eliminado'
 ammo.setAttribute('aria-label',desc)
 ammo.classList.toggle('low',!!w.cap&&p.ammo[p.gun]<=w.cap*.25)
 ammo.classList.toggle('empty',!w.cap||!p.hp)
 clip.textContent=p.hp&&w.cap?String(p.ammo[p.gun]):''
 reserve.textContent=p.hp&&w.cap?' / '+w.cap:''
 let status=ammo.querySelector('.ammo-status')
 if(!status){status=document.createElement('small');status.className='ammo-status';ammo.prepend(status)}
 status.textContent=(p.reload?label+' ':'')+desc+' '
 status.classList.toggle('visible',!!p.reload||!p.hp)
 const src=!w.cap?icon(3,p.blade).src:hudURL(w.burstMode?(p.burstOn?'bullet_burst_on':'bullet_burst_off'):[8,9,10].includes(p.gun)?'bullet_auto':'ammo_single')
 if(mode.getAttribute('src')!==src)mode.src=src
 mode.alt=w.burstMode?(p.burstOn?'Rajada':'Tiro individual'):''
 mode.hidden=!p.hp
}
return {updateHud,load,notice,hudURL,reset(){hudKey='';radarMap=null}}
}
