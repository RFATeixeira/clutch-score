import sim from './sim.cjs'
export function diagnostics(renderer,el){
 renderer.info.autoReset=false
 let active=false,frames=0,from=0
 addEventListener('keydown',e=>{
   if(e.code!=='F3'||e.repeat)return
   e.preventDefault();active=!active;from=performance.now();frames=0;el.hidden=!active
 })
 return (t,g,id,socket,latency)=>{
   if(!active)return
   el.hidden=false
   frames++
   if(t-from<500)return
   const ms=(t-from)/frames,p=g.players[id],w=sim.guns[p.gun]
   const {memory,render}=renderer.info
   const v=Math.hypot(p.vx,p.vz)
   el.textContent=[
     (1000/ms).toFixed(1)+' FPS   '+ms.toFixed(2)+' ms',
     render.calls+' draws   '+render.triangles+' tris',
     memory.geometries+' geometrias   '+memory.textures+' texturas',
     performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576)+' MiB JS':'Heap indisponivel',
     'XYZ  '+[p.x,p.y,p.z].map(x=>x.toFixed(2)).join('  '),
     v.toFixed(2)+' m/s   '+(!p.hp?'morto':!p.ground?'ar':p.duck?'agachado':v>.1?'movendo':'parado'),
     w.name+'   '+p.ammo[p.gun]+'/'+w.cap+'   '+document.body.dataset.knifeMove,
     'Recoil  '+p.rise.toFixed(4)+' / '+p.drift.toFixed(4),
     '60 Hz   rodada '+g.round+'   '+g.clock.toFixed(1)+' s',
     socket?'WS '+socket.readyState+'   RTT '+latency+' ms':'Local'
   ].join('\n')
   frames=0;from=t
 }
}
