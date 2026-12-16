import './game.css'
import {newSol,readSave,persist,simulate,score,mission,missions,tasks,discover,advance,
  stabilize,callSigns,finish,distance,rank,locations} from './sol.js'
import {actor,sites,move,board,stop,transfer,createMotion,checkpoint,near,onPad,bounds} from './navigation.js'
import {buildHUD} from './hud.js'
import {pause,journal,inspection,repair,solution,mapPanel,restart} from './panels.js'
import {share,report} from './report.js'
import {inputController,sounds} from './input.js'
import {gameWorld} from './world.js'

const guidance=[
  'Welcome to Arcadia, engineer. Check the cabin monitor on your left.',
  'Air is stable. Your suit is across the commons.',
  'Suit sealed. Find the marked airlock beside your station.',
  'Kestrel is waiting out front. Board at the striped bay.',
  'Follow the paired poles east. Slow down at the weather mast.',
  'Signal acquired. Stop, dismount and transmit the readings.',
  'Water output is down. Drive west along the poles. Check the auger by Processing 03.',
  'Ice is coming up. Find the loss at the purification cabinet.',
  'Clean water restored to 60 L/day. Oxygen production is below demand next door.',
  'Oxygen restored to 4 kg/h. Check on the farm west of the commons.',
  'Walk down the middle aisle and inspect bed 07.',
  'Take the readings to the panel at the far end.',
  'Crops stable. Dust is cutting solar generation. Leave by the entrance and reach the grid cabinet.',
  'Emergency loads balanced. Return to the commons before visibility gets worse.',
  'All six missions complete. Explore freely and log more locations.'
]
const doors=['lock','home','farm','exit']
const repairs=['filter','oxygen','pump','grid']

export function initGame(scene,leave){
  const {canvas,cam,base,crew}=scene
  const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0
  const hud=buildHUD(cam,base,touch)
  const saved=readSave(),prefs=saved.prefs,audio=sounds(prefs)
  if(!saved.sol&&matchMedia('(prefers-reduced-motion: reduce)').matches)prefs.steady=true
  let sol=saved.sol,m=createMotion(saved.checkpoint),world,input
  let active=false,mode='',cycle=null,focus='',off=[],allocation=40,wide=false,signingOut=false
  let stored=true,lastPaint=0,stamp=0,lastStep=0,needsRender=true,hasPlayed=false
  const blocked=()=>!!mode||!!cycle
  let previousRun
  function save(){
    if(!sol)return
    stamp=sol.seconds
    if(previousRun)return
    if(sol.step===finish)prefs.best=Math.max(prefs.best,score(sol))
    stored=persist(sol,prefs,checkpoint(m))
  }
  function jump(){
    if(!m.driving&&!m.jump)m.vy=m.p.room==='out'?1.84:1.12
  }
  function step(id){
    const before=mission(sol)
    if(!advance(sol,id))return
    const complete=sol.step===finish||mission(sol)>before
    const signal=complete?'Mission complete   /   +'+missions[before][2]+' XP':'Arcadia control'
    hud.tell(guidance[sol.step],signal,7)
    audio.cue(complete?440:390,complete?.48:.21,complete?990:610)
    save()
    if(sol.step===finish)open('report')
  }
  function visit(id){
    if(!discover(sol,id))return
    const all=sol.visited.length===locations.length
    if(all||sol.step===finish)hud.tell(all?'All sites surveyed · +150 XP':callSigns[id],all?rank(sol):'Location logged')
    save()
  }
  function show(){
    let html=''
    if(mode==='map')html=mapPanel(sol,m,wide)
    if(mode==='journal')html=journal(sol,prefs)
    if(mode==='report')html=report(sol)
    if(['pause','continue','rescue'].includes(mode))html=pause(sol,prefs,mode,touch,stored,crew.offline)
    if(mode==='new')html=restart(prefs)
    if(mode==='inspect')html=inspection(sol,focus)
    if(mode==='repair')html=repair(sol,focus,allocation,off)
    hud.panel(mode,html,!['rescue','new'].includes(mode))
  }
  function open(next){
    crew.flush()
    mode=next;audio.hum()
    if(next==='map')wide=Math.abs(actor(m).x)>62||Math.abs(actor(m).z)>48||[4,5].includes(sol.step)
    input.unlock();save();show()
  }
  function resume(lock=true){
    if(mode==='rescue')return
    mode='';show();input.reset()
    if(lock)input.lock()
    audio.start()
  }
  function recover(){
    m=createMotion()
    if(sol.step<finish)sol.rescues++
    Object.assign(sol,{suit:100,power:100,battery:100,
      storage:Math.max(sol.storage,500),oxygen:Math.max(42,sol.oxygen),water:Math.max(50,sol.water)})
    mode='';cycle=null;hud.cycle(1);resume()
    hud.tell('Back in the commons. Kestrel is at its bay. Your progress is safe.','Recovery team')
    save()
  }
  function start(variant){
    sol=newSol(variant);m=createMotion()
    lastStep=0;mode='';cycle=null;hud.cycle(1)
    resume(false);hud.tell(guidance[0],'Sol 01   /   Arcadia control',7)
    save()
  }
  function begin(){
    world??=gameWorld(scene)
    active=true;world.enable(true);needsRender=true
    hud.root.hidden=false
    audio.start()
    if(crew.offline){
      previousRun={sol,m,hasPlayed,stored,prefs:{...prefs}}
      stored=false
      start(0)
      hud.tell('Crew records are offline. This run will not be saved.','Local session',8)
    }else if(sol&&!hasPlayed)open('continue')
    else if(!sol)start(0)
    else resume(false)
    hasPlayed=true
    if(!stored&&!previousRun)hud.tell('Storage is unavailable. Progress lasts until you close this page.','Local session')
  }
  function end(){
    if(!active)return
    crew.end()
    save();active=false;mode='';cycle=null
    if(previousRun){
      Object.assign(prefs,previousRun.prefs)
      ;({sol,m,hasPlayed,stored}=previousRun)
      previousRun=null
      stamp=sol?.seconds??0
    }
    hud.cycle(1);hud.root.hidden=true;input.unlock();audio.hum();world.enable(false)
    leave()
  }
  function use(){
    const q=near(sol,m)
    if(!q){hud.tell('Move closer to a marked terminal or the rover.','Field guide',2);return}
    focus=q.id
    if(focus==='rover'){
      if(m.driving&&Math.abs(m.speed)>1){hud.tell('Brake before leaving the cab.','Kestrel',2.5);return}
      if(!board(m)){hud.tell('Move to clear ground before exiting.','Kestrel');return}
      input.reset();audio.cue(360,.3,510);visit('pad')
      if(m.driving)step('rover')
      save()
    }else if(doors.includes(focus)){
      if(focus==='lock'&&sol.step<2){hud.tell('Check the cabin monitor and suit before cycling.','Interlock');return}
      cycle={door:focus,t:0};stop(m);input.reset();audio.cue(226,1.82,65)
    }else{
      visit(q.location)
      if(repairs.includes(focus)&&tasks[sol.step]?.[0]===focus){
        off=[];allocation=40;open('repair')
      }else open('inspect')
    }
  }
  function finishCycle(){
    const {door}=cycle;cycle=null
    if(!transfer(m,door)){hud.tell('Hatch blocked. Move the rover and try again.');return}
    if(door==='farm')visit('crops')
    if(door==='home'||door==='farm'){sol.suit=sol.power=100}
    step(door);save()
  }
  function fix(choice){
    const error=solution(sol,focus,choice,allocation,off)
    if(error){
      sol.errors++;audio.cue(190,.23,95)
      hud.$('#notice').textContent=error;save();return
    }
    resume()
    if(focus==='grid'){
      stabilize(sol,off);audio.cue(360,.43,720)
      hud.tell(guidance[13],'Grid control',7);save()
    }else step(focus)
  }
  function command(id){
    if(!active||cycle||signingOut)return
    if(id==='film'){crew.feedback(end,true);return}
    if(id==='feedback'){crew.feedback(()=>{});return}
    if(id==='forget'){
      signingOut=true
      hud.$('#notice').textContent='Forgetting this registration…'
      crew.forget().then(end).catch(()=>{hud.$('#notice').textContent='Unable to sign out. Please retry.'})
        .finally(()=>{signingOut=false})
      return
    }
    if(id==='sound'||id==='motion'){
      const k=id==='sound'?'quiet':'steady'
      prefs[k]=!prefs[k];audio.start();audio.cue();show();save();return
    }
    if(id==='cam'&&m.driving){m.cockpit=!m.cockpit;m.look=m.pitch=0;return}
    if(id==='jump'){jump();return}
    if(id==='use'){use();return}
    if(id==='rescue'){recover();return}
    if(id==='resume'){resume();return}
    if(id==='ack'){resume();step(focus);return}
    if(id==='scale'){wide=!wide;show();return}
    if(id.startsWith('fresh')){start(+id.at(-1));return}
    if(id.startsWith('switch')){
      const k=+id.at(-1)
      off=off.includes(k)?off.filter(i=>i!==k):[...off,k]
      const scroll=hud.$('#modal').scrollTop
      show();hud.$('[data-do="'+id+'"]').focus({preventScroll:true});hud.$('#modal').scrollTop=scroll
      return
    }
    if(id==='apply'||id.startsWith('answer')){fix(+id.at(-1));return}
    if(['save','copy','url','share'].includes(id)){
      share(sol,id).then(msg=>{if(msg)hud.$('#notice').textContent=msg}).catch(e=>{
        if(e.name!=='AbortError')hud.$('#notice').textContent='Sharing unavailable. Try downloading the card.'
      });return
    }
    open(id)
  }
  hud.root.addEventListener('click',e=>{
    const btn=e.target.closest('[data-do]')
    if(btn)command(btn.dataset.do)
  })
  hud.root.addEventListener('input',e=>{
    if(e.target.id==='sensitivity'){prefs.sensitivity=Number(e.target.value);save()}
    if(e.target.id==='allocation'){
      allocation=Number(e.target.value)
      hud.$('output').textContent=allocation+' kW'
      hud.$('#yield').textContent='Output '+(Math.min(80,allocation)/20).toFixed(1)+' kg/h · 4 kg/h design limit'
    }
  })
  input=inputController(canvas,hud,{
    touch,active:()=>active,dialog:()=>crew.open,blocked,mode:()=>mode,motion:()=>m,prefs,jump,command,
    dismiss(){if(cycle||signingOut||mode==='rescue')return;if(mode==='new')open('pause');else resume(false)},
    suspend(){
      crew.flush()
      if(cycle){cycle=null;hud.cycle(1)}
      if(!mode)open('pause');else save()
    }
  })
  function update(dt){
    if(cycle){
      cycle.t+=dt
      const k=Math.min(1,cycle.t/2.35)
      hud.cycle(k,m.p.room!=='out')
      sol.seconds+=dt
      if(k===1)finishCycle()
      return
    }
    const motion=input.read(dt)
    const travel=move(m,motion,dt)
    if(m.driving){
      sol.driveMetres+=travel
      if(sol.step===4&&sol.driveMetres>=65&&distance(m.car,sites.relay)<15)step('drive')
    }else if(travel>0&&Math.abs(m.bob-lastStep)>2.4&&!m.jump){
      lastStep=m.bob;audio.cue(94,.097,48)
    }
    const speed=dt?travel/dt:0
    if(simulate(sol,dt,m.p.room==='out',m.driving,speed,onPad(m)))open('rescue')
    if(m.p.room==='out'){
      const a=actor(m)
      for(const q of Object.values(sites)){
        if(q.room==='out'&&distance(a,q)<(q.id==='cargo'?7:4))visit(q.location)
      }
      const [left,right,top,bottom]=bounds
      if(Math.min(a.x-left,right-a.x,a.z-top,bottom-a.z)<4)hud.tell('Survey limit. Turn back toward the marked route.','Navigation',2)
    }
    if(sol.seconds-stamp>5)save()
  }
  function frame(dt,now){
    if(!active||document.hidden||(mode&&!needsRender))return
    needsRender=false
    let left=Math.min(dt,.125)
    while(left>0&&!mode){
      const delta=Math.min(1/60,left)
      update(delta);crew.track(sol,delta);left-=delta
    }
    m.steady=prefs.steady
    audio.hum(!mode&&m.driving?m.speed:0)
    world.draw(m,sol)
    if(now-lastPaint>30||!lastPaint){
      hud.draw(sol,m,world,input.locked())
      lastPaint=now
    }
  }
  // Read-only snapshots for local browser tests. No game commands or state injection.
  if(import.meta.env.DEV&&new URLSearchParams(location.search).has('testSol')){
    window.solSnapshot=()=>structuredClone({sol,m,mode,cycle,active,stored})
  }
  return {begin,end,frame,resize(){needsRender=true},get active(){return active}}
}
