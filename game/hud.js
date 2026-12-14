import {Vector3} from 'three'
import {missions,tasks,mission,score,finish,clamp,distance,bearing,degrees,systems} from './sol.js'
import {actor,near,objective,onPad} from './navigation.js'
import {pad} from './panels.js'

const icons={
  map:'M2 5l6-3 8 3 6-3v17l-6 3-8-3-6 3zM8 2v17m8-14v17',
  journal:'M6 3h14v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM8 3v18m3-13h6m-6 4h4',
  pause:'M7 4h3v16H7zM14 4h3v16h-3z',
  oxygen:'M9 4h6m-3 0v3m-3 0h6l2 3v10H7V10ZM7 13h10',
  power:'M14 2L4 14h7l-1 8 10-12h-7z',
  x:'M6 6l12 12M6 18L18 6',
  move:'M12 2v20m-4-4 4 4 4-4M8 6l4-4 4 4M2 12h20m-4-4 4 4-4 4M6 8l-4 4 4 4'
}
const svg=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[k]}"/></svg>`
const control=(k,desc)=>`<button aria-label="${desc}" title="${desc}" data-do="${k}">${svg(k)}</button>`
const gauge=(k,text)=>`<div class="gauge" id="g-${k}">${svg(k)}<div><small>${text}</small><b></b><i></i></div></div>`
const set=(node,value)=>{if(node.textContent!==value)node.textContent=value}
const labels={home:'Enter habitat',farm:'Enter farm',exit:'Leave farm',lock:'Cycle airlock',rover:'Board Kestrel'}
const rose=['N','NE','E','SE','S','SW','W','NW']
export function buildHUD(cam,base,touch){
  const root=document.createElement('div')
  root.id='game';root.hidden=true
  root.innerHTML=`
    <div id="visor">
      <div id="statusTop">
        <div id="assignment"><small id="missionTag"></small><strong></strong><div id="steps"></div></div>
        <div id="course"><div><span></span><b></b></div><div class="ruler"></div></div>
        <div id="tools"><button data-do="journal" id="xp"></button>${control('map','Map (M)')}${control('journal','Mission journal (Tab)')}${control('pause','Pause (Esc)')}</div>
      </div>
      <div id="dot"></div>
      <div id="beacon"><div><i></i></div><span></span></div>
      <div id="call" role="status"><small></small><span></span></div>
      <div id="warning"></div>
      <div id="vitals">${gauge('oxygen','Suit O₂')}${gauge('power','Power')}</div>
      <div id="habReadout"><b></b><small></small></div>
      <div id="help"></div>
      <button id="use" data-do="use"><kbd>E</kbd><span></span></button>
      <div id="stick" aria-label="Movement joystick"><i>${svg('move')}</i></div>
      <div id="touchActions"><button id="pedal">Jump</button><button id="swap" data-do="cam">Cam</button></div>
    </div>
    <div id="scrim" hidden><section id="modal" role="dialog" aria-modal="true" aria-label="First sol menu">
      <button id="dismiss" aria-label="Close" data-do="resume">${svg('x')}</button><div id="sheet"></div>
      <div id="notice" role="status"></div>
    </section></div>
    <div id="cycling" hidden><small>Airlock interlock</small><b></b><progress max="1" value="0"></progress><span></span></div>`
  document.getElementById('stage').append(root)
  const $=s=>root.querySelector(s)
  const point=new Vector3()
  const cache={}
  const update=(k,t)=>set(cache[k]??=$(k),t)
  root.classList.toggle('touch',touch)
  let callTime=0,previous=-1
  function tell(text,who='Arcadia control',seconds=5){
    update('#call small',who);update('#call span',text)
    callTime=performance.now()+seconds*1000
    $('#call').classList.add('in')
  }
  function draw(s,m,world,locked){
    if(performance.now()>callTime)$('#call').classList.remove('in')
    const i=mission(s),[start,name]=missions[i],end=missions[i+1]?.[0]??finish
    const driving=m.driving,here=actor(m),target=objective(s,m),context=near(s,m)
    const angle=here.yaw+(driving?m.look:0),bearingDeg=degrees(angle)
    update('#course b',String(bearingDeg).padStart(3,'0')+'°')
    update('#course span',rose[Math.round(bearingDeg/45)%8])
    $('.ruler').style.backgroundPositionX=(-bearingDeg%10)*1.6+'px'
    update('#missionTag',s.step===finish?'Sol 01    /    Free exploration':'0'+(i+1)+'    /    '+name)
    let goal=tasks[s.step]?.[1]||'Explore Arcadia Station'
    if(target?.id==='exit')goal='Cycle out to the solar field'
    if(target?.id==='rover'&&s.step>3)goal='Reboard the rover'
    if(driving&&target&&distance(here,target)<13)goal='Stop and exit near '+target.name
    update('#assignment strong',goal)
    if(previous!==s.step){
      previous=s.step
      $('#steps').innerHTML=Array.from({length:end-start},(_,j)=>'<i class="'+(start+j<s.step?'done':start+j===s.step?'now':'')+'"></i>').join('')
    }
    update('#xp',score(s).toLocaleString('en-US')+' XP')
    const beacon=$('#beacon')
    beacon.hidden=!target||(context?.id===target.id&&!driving)
    if(!beacon.hidden){
      const d=distance(here,target),delta=bearing(here,target)-angle
      const pos=point.set(target.x,target.y+(target.room==='out'?world.h(target.x,target.z):0),target.z).add(base).project(cam)
      let x=pos.x*.5+.5,y=.5-pos.y*.5
      const side=Math.sin(delta)>0
      const edge=pos.z>1||x<.1||x>.9
      if(pos.z>1){x=side?1:0;y=.47}
      const margin=Math.min(.32,85/innerWidth)
      beacon.style.left=clamp(x,margin,1-margin)*100+'%'
      beacon.style.top=clamp(y,innerHeight<520?.32:.24,.69)*100+'%'
      beacon.className=edge?(side?'right':'left'):''
      update('#beacon span',(edge?(side?'Turn right':'Turn left'):target.name)+' · '+Math.ceil(d)+' m')
    }
    $('#use').hidden=!context
    if(context)update('#use span',driving?'Exit rover':labels[context.id]||'Inspect '+context.name)
    const speed=Math.round(Math.abs(m.speed)*3.6)
    $('#g-oxygen').hidden=driving
    for(const [k,val] of [['oxygen',s.suit],['power',driving?s.battery:s.power]]){
      update('#g-'+k+' b',Math.ceil(val)+'%')
      $('#g-'+k).style.setProperty('--val',val+'%')
      $('#g-'+k).classList.toggle('low',val<25)
    }
    update('#g-power small',driving?'Rover':'Power')
    const air=m.p.room==='out'?'Exterior  ·  0.64 kPa':(m.p.room==='hub'?'Commons':'Farm')+'  ·  101 kPa'
    update('#habReadout b',driving?speed+' km/h'+(m.speed<-.1?'  R':''):air)
    update('#habReadout small',driving?(onPad(m)?'Docked · charging':(m.cockpit?'Cockpit':'Chase')+(touch?'':'  ·  C to switch')):'Arcadia Planitia   /   Sol 01')
    const warn=Math.min(s.suit,s.power,driving?s.battery:100)<20?'Low reserves · Return to base':s.step===12?'Dust alert · Grid '+systems(s).balance+' kW':s.step===13?'Grid stable · Return to shelter':''
    $('#warning').hidden=!warn;update('#warning',warn)
    $('#swap').hidden=!driving
    update('#pedal',driving?'Brake':'Jump')
    const hint=touch?(s.seconds<9?'Drag to look · Left stick to move':''):
      driving?'W S  Drive   ·   A D  Steer   ·   Space  Brake':
      !locked?'Click view to look   ·   WASD to move':s.seconds<22?'WASD  Move   ·   Shift  Run   ·   Esc  Pause':'M  Map   ·   Tab  Journal   ·   Esc  Pause'
    update('#help',hint)
  }
  function panel(mode,html,closable=true){
    $('#scrim').hidden=!mode
    $('#visor').hidden=!!mode
    $('#modal').className=mode
    $('#dismiss').hidden=!closable
    $('#sheet').innerHTML=html
    $('#notice').textContent=''
    $('#modal').scrollTop=0
    if(mode)$('#sheet button')?.focus({preventScroll:true})
  }
  function cycle(ratio,out){
    $('#cycling').hidden=ratio>=1
    $('#visor').hidden=ratio<1
    if(ratio<1){
      update('#cycling b',(out?101-100.36*ratio:.64+100.36*ratio).toFixed(1)+' kPa')
      update('#cycling span',ratio<.22?'Sealing both doors':out?'Recovering cabin air':'Restoring cabin pressure')
      $('#cycling progress').value=ratio
    }
  }
  return {root,$,draw,tell,panel,cycle}
}
