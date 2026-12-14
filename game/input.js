import {clamp} from './sol.js'

export function inputController(canvas,hud,state){
  const keys=new Set()
  const stick=hud.$('#stick'),pedal=hud.$('#pedal')
  let stickId=null,pedalId=null,lookId=null,dx=0,dy=0,x=0,z=0,locked=false
  function reset(){
    keys.clear()
    x=z=0;lookId=stickId=pedalId=null
    stick.firstElementChild.style.transform=''
  }
  const playable=()=>state.active()&&!state.blocked()
  function lock(){
    if(state.touch||!playable()||!canvas.requestPointerLock||document.pointerLockElement)return
    try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
  }
  function unlock(){
    reset()
    if(document.pointerLockElement===canvas)document.exitPointerLock()
  }
  const suspend=()=>{
    reset()
    if(state.active())state.suspend()
  }
  document.addEventListener('pointerlockchange',()=>{
    const before=locked
    locked=document.pointerLockElement===canvas
    if(locked&&!playable())unlock()
    if(before&&!locked&&playable())suspend()
  })
  window.addEventListener('blur',suspend)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()})
  window.addEventListener('pagehide',suspend)
  function look(a,b,scale){
    if(!playable())return
    const m=state.motion(),gain=scale*state.prefs.sensitivity
    if(m.driving)m.look=clamp(m.look+a*gain,m.cockpit?-1.35:-Math.PI,m.cockpit?1.35:Math.PI)
    else m.p.yaw+=a*gain
    m.pitch=clamp(m.pitch-b*gain,-1.14,1.08)
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!playable()||e.button!==0)return
    if(!locked&&document.pointerLockElement!==canvas){
      lookId=e.pointerId;dx=e.clientX;dy=e.clientY
      if(e.pointerType!=='mouse')canvas.setPointerCapture(e.pointerId)
    }
    if(e.pointerType==='mouse')lock()
  })
  canvas.addEventListener('pointermove',e=>{
    if(locked||e.pointerId!==lookId)return
    look(e.clientX-dx,e.clientY-dy,e.pointerType==='touch'?.005:.0036)
    dx=e.clientX;dy=e.clientY
  })
  document.addEventListener('mousemove',e=>{if(locked)look(e.movementX,e.movementY,.0024)})
  function stickMove(e){
    if(e.pointerId!==stickId)return
    const r=stick.getBoundingClientRect()
    const a=e.clientX-r.left-r.width/2,b=e.clientY-r.top-r.height/2
    const len=Math.max(1,Math.hypot(a,b)),travel=Math.min(len,r.width*.335)
    const gain=travel/(len*r.width*.335)
    x=Math.abs(a*gain)<.11?0:a*gain;z=Math.abs(b*gain)<.11?0:-b*gain
    stick.firstElementChild.style.transform='translate('+a/len*travel+'px,'+b/len*travel+'px)'
  }
  stick.onpointerdown=e=>{
    if(!playable())return
    stickId=e.pointerId;stick.setPointerCapture(stickId);stickMove(e)
  }
  stick.onpointermove=stickMove
  pedal.onpointerdown=e=>{
    if(!playable())return
    pedalId=e.pointerId;pedal.setPointerCapture(pedalId);state.jump()
  }
  function release(e){
    if(e.pointerId===stickId){x=z=0;stickId=null;stick.firstElementChild.style.transform=''}
    if(e.pointerId===pedalId)pedalId=null
    if(e.pointerId===lookId)lookId=null
  }
  for(const evt of ['pointercancel','pointerup','lostpointercapture'])document.addEventListener(evt,release)
  const actions={KeyE:'use',KeyM:'map',Tab:'journal',KeyC:'cam',Escape:'pause',Space:'jump'}
  document.addEventListener('keydown',e=>{
    if(!state.active()||state.dialog()||e.ctrlKey||e.altKey||e.metaKey)return
    if(state.blocked()){
      if(e.code==='Escape'||e.code==='KeyM'&&state.mode()==='map'||e.code==='Tab'&&state.mode()==='journal'&&!e.shiftKey){
        e.preventDefault();if(!e.repeat)state.dismiss()
      }
      return
    }
    if(!actions[e.code]&&!/^(Key[WASDQR]|Shift(Left|Right)|Arrow(Up|Down|Left|Right))$/.test(e.code))return
    e.preventDefault()
    keys.add(e.code)
    if(!e.repeat&&actions[e.code])state.command(actions[e.code])
  })
  document.addEventListener('keyup',e=>keys.delete(e.code))
  const key=(...codes)=>Number(codes.some(k=>keys.has(k)))
  function read(dt){
    const turn=key('KeyR')-key('KeyQ')
    if(turn)look(turn*dt,0,2.45)
    const m=state.motion()
    if(m.driving&&!turn&&!locked&&lookId===null&&Math.abs(m.speed)>1)m.look*=Math.exp(-dt*4)
    return {
      forward:clamp(z+key('KeyW','ArrowUp')-key('KeyS','ArrowDown'),-1,1),
      side:clamp(x+key('KeyD','ArrowRight')-key('KeyA','ArrowLeft'),-1,1),
      run:key('ShiftLeft','ShiftRight')||Math.hypot(x,z)>.92,
      brake:key('Space')||pedalId!==null
    }
  }
  return {lock,unlock,reset,read,locked:()=>locked}
}

export function sounds(prefs){
  let ctx,motor,gain
  function start(){
    if(prefs.quiet||!window.AudioContext)return
    if(!ctx){
      ctx=new AudioContext()
      motor=ctx.createOscillator();gain=ctx.createGain();gain.gain.value=0
      motor.type='triangle';motor.connect(gain).connect(ctx.destination);motor.start()
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  }
  function cue(hz=520,time=.12,finish=hz){
    if(!ctx||prefs.quiet)return
    const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime
    o.frequency.value=hz;o.frequency.exponentialRampToValueAtTime(finish,t+time)
    g.gain.setValueAtTime(.034,t);g.gain.exponentialRampToValueAtTime(.0001,t+time)
    o.connect(g).connect(ctx.destination);o.start();o.stop(t+time)
  }
  function hum(speed=0){
    if(!ctx)return
    gain.gain.setTargetAtTime(speed&&!prefs.quiet?.018:0,ctx.currentTime,.15)
    motor.frequency.setTargetAtTime(55+Math.abs(speed)*8,ctx.currentTime,.1)
  }
  return {start,cue,hum}
}
