const names=['Mirante','Estaleiro','Silos','Aim Map']
// Keep network and animation IDs stable. Only these slots are playable.
const guns=[]
guns[3]={name:'Faca',deploy:1,cap:0,rate:.48,reload:0,damage:[90,55,42],speed:6.85}
for(const [id,w] of Object.entries(require('./weapon-stats.cjs'))){
 const [name,reload]=[['AK-47',2.4],['M4A4',2.25],['M4A1-S',2.2],['Desert Eagle',2.15],['AWP',3.1],['Glock-18',2.2667],['USP-S',2.1667]][id-8]
 guns[id]={...w,name,reload,damage:[w.damageBase*w.head,w.damageBase,w.damageBase*.75]}
}
const slot=id=>id===3?2:[11,13,14].includes(id)?1:0
const sniper=id=>guns[id]?.zoomLevels>0
const pattern={8:.015,9:.011,10:.009,12:.046}
const sway=[.08,-.18,.28,.4,.64,.55,.23,-.32,-.76,-.92,-.69,-.22,.39,.72,.62,.25]
function recover(p,dt){
 p.sinceShot+=dt
 if(slot(p.gun)===1){
   // A short, vertical snap that settles before the next pistol shot.
   const t=clamp((p.sinceShot-.045)/.285,0,1)
   p.rise=(p.pistolKick||0)*(1-t*t*(3-2*t))
   if(t===1)p.burst=0
   return
 }
 if(p.sinceShot>.13){
   const decay=Math.exp(-9*dt)
   p.rise*=decay;p.drift*=decay
   if(p.sinceShot>.43)p.burst=0
 }
}
function punch(p){
 if(slot(p.gun)===1){
   p.rise=p.pistolKick=(p.gun===13?.021:p.gun===14?.028:.05)*(p.duck?.76:1)
   p.drift=0;p.sinceShot=0;p.burst=1
   return
 }
 const strength=pattern[p.gun]*(p.duck?.77:1)
 const lateral=sway[p.burst%sway.length]
 p.rise=Math.min(.14,p.rise+strength*(p.burst<6?1:.27))
 p.drift=clamp(p.drift+strength*lateral,-.07,.07)
 p.sinceShot=0;p.burst++
}
function arena(i){
 if(i===3){
   const blocks=require('./aim-collision.json').map(([x,z,w,d,h,wood])=>({t:wood?'Caixa':'Bloco',m:wood?'Madeira':'Pedra',x,y:0,z,w,d,h}))
   for(const side of [-1,1]){
     blocks.push({t:'Bloco',m:'Pedra',x:0,y:0,z:side*15.3916,w:47.35,d:.1,h:8})
     blocks.push({t:'Bloco',m:'Pedra',x:side*23.7228,y:0,z:0,w:.1,d:30.69,h:8})
   }
   for(const side of [-1,1])blocks.push({t:'Respawn',arena:'aim_map',m:side<0?'Azul':'Vermelho',x:side*12.7,y:0,z:0,w:.8,h:1.8,d:.8})
   return blocks
 }
 const a=[],add=(t,x,z,w,h,d,m,y=0)=>a.push({t,x,z,w,h,d,m,y})
 const wall=['Ocre','Azul','Tijolo'][i],trim=['Cal','Pedra','Oliva'][i]
 for(let s of [-1,1]){
 add('Parede',0,s*11.7,32,4,.6,wall)
 add('Parede',s*15.7,0,.6,3.5,22.8,trim)
 add('Respawn',0,s*9,.8,1.8,.8,'Azul')
 for(let j of [-1,1]){
 add('Bloco',s*11,j*10,4,5.5,2.8,trim)
 add('Bloco',s*11,j*10,4.3,.35,3.1,wall,5.5)
 if(!i)add('Palmeira',s*13,j*5,1,5,1,'Oliva')
 }
 if(i===0){
 // Two mirrored side lanes, with cover at each entrance.
 add('Parede',s*8,0,7,2.75,.7,wall)
 add('Caixa',s*12.5,0,2,1.65,2,'Madeira')
 add('Caixa',s*10.5,s*3,1.8,1.75,1.8,'Oliva')
 add('Caixa',s*10.5,s*3,1.8,1.75,1.8,'Madeira',1.75)
 add('Parede',s*6.6,-s*3.9,.65,2.7,3.5,trim)
 add('Bloco',s*4.05,0,.8,4.95,.85,trim)
 add('Bloco',s*8,0,1,3,1,trim,2.75)
 add('Caixa',s*2.7,s*4,1.8,1.65,1.8,'Madeira')
 add('Caixa',s*4.5,s*4,1.8,.85,1.8,'Oliva')
 add('Barril',-s*4,s*2,1,1.3,1,'Azul')
 add('Bloco',s*7,s*7,5,1,1.4,'Cal')
 }else if(i===1){
 add('Bloco',s*5,s*3,6,2.5,2.5,wall)
 add('Bloco',s*5,s*3,6,2.5,2.5,'Tijolo',2.5)
 add('Bloco',-s*8,s*3,3,2.5,6,'Ocre')
 for(let j=0;j<4;j++)add('Barril',s*(2+j),-s*4,1,1.15,1,'Oliva')
 add('Caixa',s*12,0,3,2.4,3,'Madeira')
 }else{
 for(let j of [-1,1]){
 add('Bloco',s*6,j*5,3.5,5,3.5,'Pedra')
 add('Bloco',s*6,j*5,3.8,.6,3.8,'Tijolo',5)
 add('Caixa',s*9,j*4,2,1.2,2,trim)
 }
 add('Bloco',s*2.8,0,1.6,3.6,3.5,'Tijolo')
 add('Bloco',s*11,0,6,1.1,1,'Pedra')
 add('Barril',s*1.8,s*6,1,1.25,1,'Madeira')
 }
 }
 if(i===0)add('Bloco',0,0,9,.75,1,'Cal',4.95)
 if(i===1)add('Bloco',0,0,2,.85,2,'Oliva')
 if(i===2)add('Bloco',0,0,4,.95,1,'Pedra')
 return a
}
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b))
const height=p=>p.duck?1.28:1.82
const eye=p=>p.y+height(p)-.18
const overlaps=(a,x,z)=>Math.abs(x-a.x)<a.w/2+.31&&Math.abs(z-a.z)<a.d/2+.31
function blocked(g,p,x,z,h){
 return Math.abs(x)>(g.large?23.35:15.68)||Math.abs(z)>(g.large?15.02:11.68)||g.blocks.some(a=>overlaps(a,x,z)&&p.y<a.y+a.h-.00001&&p.y+h>a.y+.00001)
}
function game(map,free=false,roundLimit=5){
 if(![5,10,13,16].includes(roundLimit))throw Error('Escolha 5, 10, 13 ou 16 rounds.')
 const g={large:map.some(a=>a.arena==='aim_map'),blocks:map.filter(a=>a.t!=='Respawn'),starts:map.filter(a=>a.t==='Respawn'),score:[0,0],round:0,roundLimit,wait:0,clock:0,events:[]}
 if(g.starts.length<2||g.starts.slice(0,2).some(a=>blocked(g,a,a.x,a.z,1.82))||Math.hypot(g.starts[0].x-g.starts[1].x,g.starts[0].z-g.starts[1].z)<1)throw Error('Defina dois respawns livres e separados.')
 reset(g)
 if(free){
   g.free=true
   g.target=3
 }
 return g
}
function targetMode(g,mode){
 if(!g.free)return
 const q=g.players[1],p=g.players[0]
 if(mode===3&&Math.abs(p.x-q.x)<.61&&Math.abs(p.z-q.z)<.61)return false
 const alongX=Math.abs(g.starts[0].x-q.x)>Math.abs(g.starts[0].z-q.z)
 const panel={t:'Bloco',m:'Madeira',x:q.x,y:q.y,z:q.z,w:alongX?.12:1.22,d:alongX?1.22:.12,h:1.94}
 const axis=alongX?'x':'z'
 panel[axis]+=.94*Math.sign(g.starts[0][axis]-q[axis])
 if(mode===2&&overlaps(panel,p.x,p.z))return false
 if(g.panel)g.blocks.splice(g.blocks.indexOf(g.panel),1)
 g.panel=mode===2?panel:null
 if(g.panel)g.blocks.push(g.panel)
 g.target=mode;g.revive=0;q.hp=mode?100:0
 return true
}
function reset(g){
 const survivor=g.players?.[g.winner]
 g.round++;g.clock=0;g.wait=0;g.winner=null;g.drops=[]
 g.players=[0,1].map(i=>{
 let {x,y,z}=g.starts[i],b=g.starts[1-i]
 const yaw=Math.atan2(x-b.x,z-b.z)
 for(const [j,id] of [8,9,10,12,11,13,14].entries()){
   for(const offset of [0,.32,-.32,.64,-.64,.96,-.96,1.28,-1.28,1.6,-1.6,1.92,-1.92,2.24,-2.24]){
     const angle=yaw+Math.ceil(j/2)*(j%2?.39:-.39)+offset
     const dx=x-2.86*Math.sin(angle),dz=z-2.86*Math.cos(angle)
     if(blocked(g,{y},dx,dz,.35)||g.drops.some(d=>Math.hypot(d.x-dx,d.z-dz)<.8))continue
     g.drops.push({x:dx,y,z:dz,angle,id,ammo:guns[id].cap});break
   }
 }
 const gear=survivor&&survivor===g.players[i]
   ?{gun:survivor.gun,kit:[...survivor.kit],ammo:guns.map(w=>w.cap),blade:survivor.blade,preference:survivor.preference}
   :{gun:11,kit:[null,11,3],ammo:guns.map(w=>w.cap)}
 return {x,y,z,vx:0,vz:0,vy:0,yaw,pitch:0,duck:false,ground:true,armor:100,hp:100,blade:g.players?.[i]?.blade??0,...gear,reload:0,delay:guns[gear.gun].deploy,burstOn:false,remaining:0,trigger:false,drawId:0,heat:0,rise:0,drift:0,sinceShot:1,burst:0}
 })
}
// Intersection distance along a normalized ray.
function ray(o,d,a){
 let lo=0,hi=100
 for(let [k,n] of [['x','w'],['y','h'],['z','d']]){
 let l=a[k]-o[k]-(k==='y'?0:a[n]/2),r=l+a[n]
 if(Math.abs(d[k])<1e-8){if(l>0||r<0)return Infinity;continue}
 let t=l/d[k],u=r/d[k];lo=Math.max(lo,Math.min(t,u));hi=Math.min(hi,Math.max(t,u))
 if(hi<lo)return Infinity
 }
 return lo
}
function trace(g,p,q,yaw,pitch,penetrate=false){
 const o={x:p.x,y:eye(p),z:p.z},d={x:-Math.sin(yaw)*Math.cos(pitch),y:Math.sin(pitch),z:-Math.cos(yaw)*Math.cos(pitch)}
 let dist=d.y<0?Math.min(80,(o.y+.01)/-d.y):80,zone=-1,wood=[],through=false
 let surface=dist<80?"concrete":null
 for(let a of g.blocks){
   const entry=ray(o,d,a)
   if(entry>=80)continue
   if(penetrate&&a.m==='Madeira'&&a.t!=='Palmeira'){
     const far={x:o.x+80*d.x,y:o.y+80*d.y,z:o.z+80*d.z}
     const exit=80-ray(far,{x:-d.x,y:-d.y,z:-d.z},a)
     wood.push({entry,exit})
    }else if(entry<dist){
     dist=entry
     surface=a.m==='Madeira'||a.t==='Palmeira'?'wood_box':a.t==='Barril'||a.m==='Metal'?'metal_solid':'concrete'
   }
 }
 const h=height(q)
 for(let [i,y,t,w] of [[0,h-.4,.4,.43],[1,h*.39,h*.61-.4,.69],[2,0,h*.39,.53]]){
 let n=ray(o,d,{x:q.x,y:q.y+y,z:q.z,w,h:t,d:w})
 if(q.hp&&n<dist){dist=n;zone=i}
 }
 const covers=wood.filter(a=>a.entry<dist).sort((a,b)=>a.entry-b.entry)
 if(covers.length){
   const thickness=covers[0].exit-covers[0].entry
   const limit=sniper(p.gun)?2.5:slot(p.gun)===0?1.95:.4
   if(covers.length===1&&thickness<=limit&&covers[0].exit<dist)through=zone>=0
   else{dist=covers[0].entry;zone=-1}
 }
 return {zone,through,surface:covers.length?'wood_box':zone<0?surface:null,origin:[o.x,o.y,o.z],end:[o.x+d.x*dist,o.y+d.y*dist,o.z+d.z*dist]}
}
function nearest(g,p,yaw=p.yaw,pitch=p.pitch){
 if(!p.hp)return null
 let best=null,cost=Infinity
 for(const a of g.drops){
   if(a.flight)continue
   let x=a.x-p.x,z=a.z-p.z,y=a.y+.1-eye(p),dist=Math.hypot(x,z)
   if(dist>3.15||Math.abs(a.y-p.y)>1.25)continue
   const dot=-(Math.sin(yaw)*x+Math.cos(yaw)*z)/(dist||1)
   if(dist>.58&&dot<.89)continue
   const score=(1-dot)*8+dist*.1+Math.abs(pitch-Math.atan2(y,dist))*.35
   if(score>=cost||g.blocks.some(b=>ray({x:p.x,y:eye(p),z:p.z},{x,y,z},b)<.99))continue
   best=a;cost=score
 }
 return best
}
function draw(p,id){
 const current=guns[p.gun]
 if(p.reload>0&&current.cap&&p.reload<=current.reload*.1)p.ammo[p.gun]=current.cap
 p.gun=id
 p.reload=p.heat=p.burst=p.rise=p.drift=p.pistolKick=p.remaining=0
 p.autoReload=false
 p.delay=guns[id].deploy
 p.drawId++
 return true
}
function equip(g,p,c){
 p.inspect=Number.isFinite(c.inspect)?clamp(c.inspect,0,2.25):0
 if(p.preference!==c.blade&&[0,1,2].includes(c.blade)){p.blade=p.preference=c.blade}
 let id=c.gun
 if(c.drop&&p.gun!==3){
   let x=p.x,z=p.z
   for(let r=.12;r<=1.92;r+=.12){
     const dx=p.x-r*Math.sin(p.yaw),dz=p.z-r*Math.cos(p.yaw)
     if(blocked(g,p,dx,dz,1.05))break
     x=dx;z=dz
   }
   let y=0
   for(const a of g.blocks)if(Math.abs(x-a.x)<=a.w/2&&Math.abs(z-a.z)<=a.d/2&&a.y+a.h<=p.y+.001)y=Math.max(y,a.y+a.h)
   g.drops.push({x,y,z,angle:p.yaw,id:p.gun,ammo:p.ammo[p.gun]})
   p.kit[slot(p.gun)]=null
   id=p.kit[0]??p.kit[1]??3
 }else if(c.use){
   const a=nearest(g,p)
   if(a){
     id=a.id
     const k=slot(id),old=p.kit[k]
     const rounds=p.ammo[old],oldBlade=p.blade
     if(id===3){p.blade=a.blade??0}
     p.kit[k]=id;p.ammo[id]=a.ammo
     if(old===null)g.drops.splice(g.drops.indexOf(a),1)
     else{a.id=old;a.ammo=rounds;if(id===3)a.blade=oldBlade}
     if(id===p.gun)return draw(p,id)
   }
 }
 if(Number.isInteger(id)&&p.kit.includes(id)&&p.gun!==id){
   return draw(p,id)
 }
}
function move(g,p,q,c,dt){
 const weapon=guns[p.gun],speed=c.zoom&&sniper(p.gun)?weapon.zoomSpeed:weapon.speed
 if(c.duck||!blocked(g,p,p.x,p.z,1.82))p.duck=!!c.duck
 let max=speed*(p.duck?.35:c.slow?.52:1)
 let f=c.f||0,r=c.r||0,len=Math.max(1,Math.hypot(f,r)),x=(r*Math.cos(p.yaw)-f*Math.sin(p.yaw))/len,z=(-f*Math.cos(p.yaw)-r*Math.sin(p.yaw))/len
 if(p.ground&&c.jump){p.vy=6.9;p.ground=false}
 if(p.ground){
 let v=Math.hypot(p.vx,p.vz),drag=Math.max(0,1-Math.max(v,1.85)*4.65*dt/(v||1))
 p.vx*=drag;p.vz*=drag
 }
 // Limit acceleration along the view-relative wish direction, keeping lateral momentum.
 let gain=clamp((p.ground?max:.82)-p.vx*x-p.vz*z,0,(p.ground?7:12)*max*dt)
 p.vx+=x*gain;p.vz+=z*gain
 for(let k of ['x','z']){
 let v='v'+k,last=p[k];p[k]+=p[v]*dt
 const base=p.y
 if(g.large&&p.ground){
   // Step up small ledges and follow the sampled ramp on descent.
   let support=0
   for(const a of g.blocks)if(overlaps(a,p.x,p.z)&&a.y+a.h<=base+.46)support=Math.max(support,a.y+a.h)
   if(support>=base-.46)p.y=support
 }
 if(blocked(g,p,p.x,p.z,height(p))||(q.hp&&Math.abs(p.x-q.x)<.61&&Math.abs(p.z-q.z)<.61&&p.y<q.y+height(q)&&p.y+height(p)>q.y)){p[k]=last;p[v]=0;p.y=base}
 }
 p.vy-=17*dt;let y=p.y+p.vy*dt,floor=0
 for(let a of g.blocks)if(overlaps(a,p.x,p.z)){
 if(a.y+a.h<=p.y+.00001)floor=Math.max(floor,a.y+a.h)
 if(p.y+height(p)<=a.y+.00001&&y+height(p)>a.y){y=a.y-height(p);p.vy=0}
 }
 // PHYS playerclip starts at Source Z=448, above the arena floor (112).
 if(g.large&&y+height(p)>8.5344){y=8.5344-height(p);p.vy=0}
 p.ground=y<=floor;if(p.ground)p.vy=0;p.y=Math.max(y,floor)
}
function release(g,p){
 const c=Math.cos(p.yaw),s=Math.sin(p.yaw)
 let x=p.x+.155*c-.31*s,z=p.z-.155*s-.31*c
 const y=p.y+(p.duck?.78:1.1)
 if(blocked(g,{y},x,z,.15)){x=p.x;z=p.z}
 g.drops.push({x,y,z,id:p.gun,blade:p.blade,ammo:p.ammo[p.gun],angle:p.yaw+.26,
   flight:{vx:p.vx*.33+c*1.65-s*.7,vy:.95+p.vy*.25,vz:p.vz*.33-s*1.65-c*.7,t:0}})
 p.kit[slot(p.gun)]=null
}
function fallingItems(g,dt){
 for(const a of g.drops){
   const f=a.flight
   if(!f)continue
   f.t+=dt;f.vy-=15*dt
   for(const k of ['x','z']){
     const prev=a[k];a[k]+=f['v'+k]*dt
     if(blocked(g,a,a.x,a.z,.16)){a[k]=prev;f['v'+k]*=-.25}
   }
   let floor=0,next=a.y+f.vy*dt
   for(const b of g.blocks)if(overlaps(b,a.x,a.z)){
     if(b.y+b.h<=a.y+.001)floor=Math.max(floor,b.y+b.h)
     if(a.y+.16<=b.y&&next+.16>b.y){next=b.y-.16;f.vy=0}
   }
   a.angle+=dt*3.6
   a.y=Math.max(floor,next)
   if(next<=floor){
     if(f.vy< -2){f.vy*=-.19;f.vx*=.45;f.vz*=.45}
     else delete a.flight
   }
 }
}
function step(g,inputs,dt){
 if(g.over)return
 const intermission=g.wait>0
 if(intermission)fallingItems(g,dt)
 else g.clock+=dt
 if(g.free&&g.target&&g.revive&&g.clock>=g.revive){g.players[1].hp=100;g.revive=0}
 for(let i of [0,1]){
 if(g.free&&i===1)break
 let p=g.players[i],q=g.players[1-i],c=inputs[i]||{}
 if(!p.hp)continue
 if(Number.isFinite(c.yaw))p.yaw=c.yaw
 if(Number.isFinite(c.pitch))p.pitch=clamp(c.pitch,-1.48,1.48)
 recover(p,dt);const switched=equip(g,p,c)
 if(!switched)p.delay-=dt
 const press=c.fire&&!p.trigger
 p.trigger=!!c.fire
 p.heat*=Math.exp(-dt*(slot(p.gun)===1?10:5))
 move(g,p,g.free&&g.target!==3?{hp:0}:q,c,dt)
 let w=guns[p.gun]
 if(p.reload>0){p.reload=Math.max(0,p.reload-dt);if(!p.reload)p.ammo[p.gun]=w.cap;continue}
 if(switched)continue
 if(w.burstMode&&c.secondary&&!p.remaining)p.burstOn=!p.burstOn
 if(!p.remaining&&(c.reload||p.autoReload||w.cap&&p.ammo[p.gun]===0)&&p.ammo[p.gun]<w.cap){
   p.autoReload=false;p.reload=w.reload;continue
 }
 const burst=w.burstMode&&p.burstOn
 if(p.delay>1e-6||(!p.remaining&&!(w.burstMode?press:c.fire)))continue
 if(burst){
   // The Glock fires a three-round group even after the trigger is released.
   if(!p.remaining)p.remaining=Math.min(3,p.ammo[p.gun])
   p.remaining--
   p.delay=p.remaining?w.burstInterval:w.burstCycle-2*w.burstInterval
 }else p.delay=w.rate+(p.delay> -dt+1e-8?p.delay:0)
 if(w.cap)p.autoReload=--p.ammo[p.gun]===0
 const movement=Math.min(1,Math.hypot(p.vx,p.vz)/w.speed)
 const mode=burst||sniper(p.gun)&&c.zoom?1:0
 // Source values, with a web-specific approximation for their combination.
 const spread=p.gun===3?0:w.Spread[mode]+(p.duck?w.InaccuracyCrouch:w.InaccuracyStand)[mode]+
   (p.ground?movement**2*w.InaccuracyMove[mode]:w.InaccuracyJump[mode])+p.heat*w.InaccuracyFire[mode]
 let hit
 if(p.gun===3){
   hit=trace(g,p,q,p.yaw,p.pitch)
   if(Math.hypot(hit.end[0]-p.x,hit.end[1]-eye(p),hit.end[2]-p.z)>1.7)hit.zone=-1
 }else{
   const angle=Math.random()*2*Math.PI,radius=Math.sqrt(Math.random())*spread
   hit=trace(g,p,q,p.yaw+p.drift+Math.cos(angle)*radius,clamp(p.pitch+p.rise+Math.sin(angle)*radius,-1.54,1.54),true)
   punch(p)
   p.heat=Math.min(9,p.heat+1)
 }
 let dmg=Math.round((w.damage[hit.zone]||0)*(hit.through?.78:1))
 if(hit.zone===1&&q.armor&&w.armorRatio&&!(g.free&&g.target===3)){
   const absorbed=Math.min(q.armor,Math.round(dmg*(1-Math.min(1,w.armorRatio/2))))
   q.armor-=absorbed;dmg-=absorbed
 }
 if(!(g.free&&g.target===3))q.hp=Math.max(0,q.hp-dmg)
 g.events.push({...hit,i,dmg,gun:p.gun,blade:p.blade,kill:!!dmg&&!q.hp})
 if(dmg&&!q.hp){
   if(g.free){g.score[0]++;g.revive=g.clock+1.2;break}
   const len=Math.hypot(q.x-p.x,q.z-p.z)||1
   q.body={x:q.x,y:q.y,z:q.z,yaw:q.yaw,duck:q.duck,zone:hit.zone,
     dx:(q.x-p.x)/len,dz:(q.z-p.z)/len,vx:q.vx,vy:q.vy,vz:q.vz}
   release(g,q)
   q.reload=q.vx=q.vz=q.vy=0
   g.score[i]++;g.wait=2;g.over=g.round>=g.roundLimit
   g.winner=g.over?(g.score[0]===g.score[1]?null:g.score[0]>g.score[1]?0:1):i
   break
 }
 }
 if(intermission&&!g.over){g.wait-=dt;if(g.wait<1e-6)reset(g)}
}
function bot(g){
 let [q,p]=g.players,t=g.clock,yaw=Math.atan2(p.x-q.x,p.z-q.z),pitch=Math.atan2(eye(q)-.35-eye(p),Math.hypot(p.x-q.x,p.z-q.z))
 let seen=trace(g,p,q,yaw,pitch).zone>=0
 return {use:t<.15&&p.kit[0]===null,yaw:yaw+.025*Math.sin(t*3.5),pitch:pitch+.015*Math.cos(t*5),f:seen?0:1,r:seen?Math.sin(t*2.4):Math.sign(Math.sin(t*1.8)),slow:true,fire:seen&&t>2.8&&t%1.35<.32}
}
module.exports={names,arena,game,step,bot,guns,eye,trace,nearest,slot,sniper,targetMode}




