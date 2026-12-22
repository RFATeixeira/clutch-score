// Local samples replace synthesized effects as each file becomes ready.
const assetURL=path=>['localhost','127.0.0.1'].includes(location.hostname)?path:'/web-assets'+path
export function createSound(ctx){
 const noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
 const samples=noise.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 const bus=ctx.createDynamicsCompressor()
 bus.threshold.value=-13;bus.ratio.value=5;const master=ctx.createGain()
 bus.connect(master);master.connect(ctx.destination)
 function volume(value){master.gain.setTargetAtTime(value,ctx.currentTime,.02)}
 function layer(freq,end,volume,duration,delay=0,filter=''){
   const at=ctx.currentTime+delay,g=ctx.createGain()
   let src
   if(filter){
     src=ctx.createBufferSource();src.buffer=noise
     const f=ctx.createBiquadFilter();f.type=filter;f.frequency.value=freq
     f.frequency.exponentialRampToValueAtTime(end,at+duration)
     src.connect(f);f.connect(g)
   }else{
     src=ctx.createOscillator();src.frequency.value=freq
     src.frequency.exponentialRampToValueAtTime(end,at+duration);src.connect(g)
   }
   g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(volume,at+.003)
   g.gain.exponentialRampToValueAtTime(.0001,at+duration)
   g.connect(bus);src.start(at);src.stop(at+duration+.01)
 }
 function click(vol=.18,delay=0){
   layer(4300,900,vol,.065,delay,'highpass')
   layer(850,380,vol*.38,.045,delay)
 }
 // Generate a pressure pulse, broadband crack and early wall reflections once per weapon.
 const profiles={8:[104,.4,1],9:[133,.31,.9],10:[161,.18,.23],11:[94,.47,1],12:[73,.78,1],13:[154,.28,.75],14:[178,.17,.35]}
 const library=new Map()
 const hits=['headshot_armor_01','headshot_noarmor_01',...['concrete','metal_solid','wood_box','flesh'].flatMap(s=>[1,2].map(i=>s+'_impact_bullet'+i))]
 function impact(key,volume){
   const buffer=library.get(key)
   if(!buffer)return false
   const src=ctx.createBufferSource(),gain=ctx.createGain()
   src.buffer=buffer;gain.gain.value=volume
   src.connect(gain);gain.connect(bus);src.start(ctx.currentTime+.025)
   return true
 }
 const m4={in:'m4a1_clipin.mp3',out:'m4a1_clipout.mp3',draw:'m4a1_draw.mp3'}
 const actions={
   8:{out:'ak47_clipout_01.wav',draw:'ak47_draw.wav',bolt:'ak47_boltpull_01.wav'},
   9:m4,10:m4,
   11:{in:'de_clipin.mp3',out:'de_clipout.wav',draw:'de_draw.wav'},
   13:{in:'glock_clipin.wav',out:'glock_clipout.wav',draw:'glock_draw.wav'},
   14:{in:'usp_clipin.wav',out:'usp_clipout.wav',draw:'usp_draw.wav'},
   12:{in:'awp_clipin.mp3',out:'awp_clipout.mp3',draw:'awp_draw.wav',bolt:'awp_boltback.wav'}
 }
 const steps=[1,2,3,4].map(i=>'concrete_ct_0'+i+'.wav')
 let step=0
 if(location.protocol!=='file:'){
   const files={3:'knife_slash1',8:'ak47_01',9:'m4a1_01',10:'m4a1_silencer_01',11:'deagle_01',12:'awp_01',13:'glock_01',14:'usp_01'}
   function sample(key,file){
     fetch(assetURL('/local/'+file)).then(r=>r.ok?r.arrayBuffer():Promise.reject(file))
       .then(bytes=>ctx.decodeAudioData(bytes)).then(buffer=>library.set(key,buffer)).catch(console.warn)
   }
   for(const key of hits)sample(key,key+'.wav')
   for(const [id,file] of Object.entries(files))sample(+id,file+'.wav')
   for(const file of new Set([...steps,...Object.values(actions).flatMap(Object.values)]))sample(file,file)
 }
 function report(id){
   if(library.has(id))return library.get(id)
   const [hz,tail,crack]=profiles[id],sr=ctx.sampleRate
   const out=ctx.createBuffer(2,Math.ceil(sr*(tail+.37)),sr)
   const dry=new Float32Array(out.length)
   let low=0,mid=0,phase=0,peak=.0001
   for(let i=0;i<dry.length;i++){
     const t=i/sr,n=Math.random()*2-1
     low+=(n-low)*(1-Math.exp(-2200/sr))
     mid+=(n-mid)*(1-Math.exp(-13700/sr))
     phase+=2*Math.PI*hz*(.69+1.7*Math.exp(-t*95))/sr
     const shock=Math.sin(phase)*Math.exp(-t*21/tail)
     const snap=(n-mid)*crack*1.8*Math.exp(-t*170)
     const blast=(mid*crack+low*2.8)*Math.exp(-t*8/tail)
     dry[i]=Math.tanh((shock+snap+blast)*1.65)*Math.min(1,t*9500)
   }
   for(let ch=0;ch<2;ch++){
     const a=out.getChannelData(ch)
     let rumble=0
     for(let i=0;i<a.length;i++){
       rumble+=(Math.random()*2-1-rumble)*.08
       a[i]=dry[i]+rumble*.48*Math.exp(-i/(sr*tail*.36))
     }
     for(const [ms,vol] of [[16,.24],[39,.29],[67,.19],[107,.13],[164,.08],[238,.045],[305,.022]]){
       const lag=Math.floor((ms+ch*ms*.069)*sr/1000)
       let bounce=0
       for(let i=lag;i<a.length;i++){
         bounce+=(dry[i-lag]-bounce)*.24
         a[i]+=bounce*vol
       }
     }
     for(const v of a)peak=Math.max(peak,Math.abs(v))
   }
   for(let c=0;c<2;c++){
     const a=out.getChannelData(c)
     for(let i=0;i<a.length;i++)a[i]/=peak
   }
   library.set(id,out);return out
 }
 function shot(e,mine,listener){
   const v=mine?.68:.36
   if(e.gun===3&&!library.has(3)){
     layer(4200,260,v,.23,0,'bandpass')
     if(e.dmg)layer(220,45,.4,.18,.06)
     return
   }
   const src=ctx.createBufferSource(),amp=ctx.createGain()
   src.buffer=report(e.gun);src.playbackRate.value=.972+Math.random()*.056
   amp.gain.value=v*([10,14].includes(e.gun)?.43:e.gun===12?1.23:1)
   src.connect(amp)
   if(!mine&&listener&&e.origin){
     const [x,y,z]=e.origin,dx=x-listener.x,dz=z-listener.z
     const spatial=ctx.createPanner(),c=Math.cos(listener.yaw),s=Math.sin(listener.yaw)
     spatial.refDistance=6;spatial.rolloffFactor=.65
     spatial.positionX.value=dx*c-dz*s
     spatial.positionY.value=y-listener.y-1.64
     spatial.positionZ.value=dx*s+dz*c
     amp.connect(spatial);spatial.connect(bus)
     src.onended=()=>spatial.disconnect()
   }else amp.connect(bus)
   src.start()
   if(e.gun===3)return
   click(v*.23,.036)
   if(e.gun===12){click(v*.46,.24);click(v*.54,.54)}
   const variant=Math.random()<.5?1:2
   if(e.surface)impact(e.surface+'_impact_bullet'+variant,mine?.42:.29)
   if(e.zone===0){
     // The SAS target wears a helmet. Phoenix uses the unarmored sample.
     if(impact(e.i===1?'headshot_armor_01':'headshot_noarmor_01',.84))return
     // Short metallic strike with inharmonic ringing partials.
     layer(6200,2300,.46,.09,.046,'highpass')
     for(const [hz,amp,len] of [[1160,.28,.38],[1963,.18,.32],[3127,.12,.21],[4273,.065,.14]])
       layer(hz,hz*.983,amp,len,.047)
   }else if(e.dmg&&!impact("flesh_impact_bullet"+variant,.63))layer(650,110,.4,.115,.045,'lowpass')
 }
 const reloadSounds=new Set()
 function cancelReload(){
   for(const src of reloadSounds)src.stop()
   reloadSounds.clear()
 }
 function action(name,id){
   const file=name==='step'?steps[step++%steps.length]:actions[id]?.[name]
   if(library.has(file)){
     const src=ctx.createBufferSource(),gain=ctx.createGain()
     if(['out','in','bolt'].includes(name)){
       reloadSounds.add(src)
       src.onended=()=>reloadSounds.delete(src)
     }
     src.buffer=library.get(file)
     gain.gain.value=name==='step'?.28:.48
     src.connect(gain);gain.connect(bus);src.start()
     return
   }
   if(name==='out'){click();layer(2700,460,.25,.19,.026,'bandpass')}
   if(name==='in'){layer(320,90,.22,.09);click(.28,.018)}
   if(name==='bolt'){click(.23);click(.28,.08)}
   if(name==='inspect'){layer(1800,560,.16,.34,0,'bandpass');click(.09,.12)}
   if(name==='draw'){click(.14);layer(460,2600,.17,.18,.02,'bandpass')}
   if(name==='fall'){layer(125,43,.24,.27);layer(800,160,.33,.38,0,'lowpass')}
   if(name==='step'){layer(650,130,.19,.17,0,'lowpass');layer(136,74,.055,.09)}
 }
 return {shot,action,cancelReload,volume}
}

