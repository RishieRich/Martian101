import {rank,score,missions,mission,tasks,locations,callSigns,variants,systems,circuits,dispatch,timeLabel,efficient,finish} from './sol.js'
import {sites,actor,objective,blocks,rover} from './navigation.js'
import {layout} from '../layout.js'

export const pad=n=>String(n).padStart(2,'0')
export const number=n=>n.toLocaleString('en-US')
export const action=(id,text,cls='')=>`<button class="${cls}" data-do="${id}">${text}</button>`
export const title=(mark,name,desc='')=>`<div class="kicker">${mark}</div><h2>${name}</h2>${desc?'<p>'+desc+'</p>':''}`
const meter=(key,value)=>`<div><small>${key}</small><strong>${value}</strong></div>`
const values=(...items)=>`<div class="telemetry">${items.map(pair=>meter(...pair)).join('')}</div>`
const controls=`<p class="keys">WASD / arrows · Move &nbsp; E · Use &nbsp; Shift · Run<br>Space · Jump / brake &nbsp; C · Camera &nbsp; Esc · Pause<br>M · Map &nbsp; Tab · Journal &nbsp; Q / R · Turn</p>`
export function pause(s,prefs,mode,touch,stored,offline){
  const head=mode==='continue'?'Your first sol':mode==='rescue'?'Reserve depleted':'Shift paused'
  return title('Martian 101 &nbsp; / &nbsp; Arcadia Planitia',head,mode==='rescue'?'The support team can recover your suit and rover. Your completed objectives stay logged.':
    rank(s)+' · '+score(s)+' XP · '+timeLabel(s.seconds)+(stored?'':' · Session only'))+
    (mode!=='rescue'?action('resume',mode==='continue'?'Continue':'Resume','primary'):'')+
    `<div class="pairs">${action('rescue','Recover at habitat')}${action('new','New game')}</div>`+
    (mode!=='rescue'?`<div class="pairs">${action('map','Map')}${action('journal','Journal')}</div>
      <label class="sensitivity">Look sensitivity<input id="sensitivity" type="range" min=".35" max="2" step=".05" value="${prefs.sensitivity}"></label>
      <div class="pairs">${action('motion','Camera sway · '+(prefs.steady?'Off':'On'))}${action('sound','Sound · '+(prefs.quiet?'Off':'On'))}</div>
      ${touch?'<p class="keys">Left stick to walk or drive. Drag the view to look around. Tap the action prompt to interact.</p>':controls}`:'')+
    action('feedback','Feedback & LinkedIn')+action('film','Return to cinematic','plain')+
    (offline?'':action('forget','Forget registration & leave','plain'))
}
export function restart(prefs){
  return title('Martian 101 &nbsp; / &nbsp; Reset progress','Start a new shift?','Replace the current checkpoint. Your best score of '+number(prefs.best)+' XP stays on this device.')+
    action('fresh0','First landing · Standard','primary')+
    action('fresh1','Winter watch · Alternate faults')+action('pause','Cancel','plain')
}
export function journal(s,prefs){
  const i=mission(s),sys=systems(s)
  return title('Sol 01 &nbsp; / &nbsp; '+variants[s.variant].name,rank(s),number(score(s))+' / 1,350 XP · Personal best '+number(prefs.best)+' XP')+
    `<div class="log">${missions.map(([start,name,reward],j)=>{
      const done=s.step>=(missions[j+1]?.[0]??finish)
      return `<div class="${done?'complete':i===j?'active':''}"><b>${done?'✓':pad(j+1)}</b><div>${name}
      ${i===j&&!done?tasks.slice(start,missions[j+1]?.[0]??finish).map(([,text],k)=>'<small>'+(k+start<s.step?'✓ ':k+start===s.step?'→ ':'· ')+text+'</small>').join(''):''}</div><span>+${reward}</span></div>`
    }).join('')}</div>`+
    `<p>Survey · ${s.visited.length}/${locations.length} locations · +150 XP<br>Safe shift · +100 XP for no failed commands or rescues and all suit and rover gauges ≥20% throughout the shift. ${s.errors||s.rescues||s.minimum<20?'Try again next shift.':efficient(s)?'Earned.':''}</p>`+
    values(['Grid',sys.supply+' / '+sys.demand+' kW'],['Battery',Math.floor(s.storage)+' kWh'],['Stability',sys.stability+'%'],['Water',s.water.toFixed(1)+' L'],['Oxygen',s.oxygen.toFixed(1)+' kg'],['Crops',sys.crops?'Alert':'Stable'])+
    (s.step===finish?action('report','Mission report','primary'):'')+action('resume','Back to station')
}

const points=['home','pad','relay','drill','oxygen','farm','grid','cargo','robot','vault']
export function mapPanel(s,m,wide){
  const player=actor(m),goal=objective(s,m)
  const scale=wide?4.4:1.55
  const cx=wide?98:-10,cz=wide?12:1
  const vs=wide?'-150 -165 520 324':'-86 -52 152 103'
  const rock=(b)=>b.r?`<circle cx="${b.x}" cy="${b.z}" r="${b.r}"/>`:
    `<rect x="${b.x-b.w/2}" y="${b.z-b.d/2}" width="${b.w}" height="${b.d}" rx=".45"/>`
  const tag=(a,shape)=>`<g transform="translate(${a.x},${a.z}) scale(${scale})">${shape}</g>`
  const pins=points.map((id,i)=>{
    const a=sites[id]
    return tag(a,`<circle r="2.75" stroke="#12191d" stroke-width=".4" fill="${s.visited.includes(a.location)?'#85e1c6':'#fff5df'}"/><text text-anchor="middle" y="1.12" fill="#12191d" font-size="3.3" font-weight="800">${i+1}</text>`)
  }).join('')
  const list=points.map((id,i)=>{
    const q=sites[id],visited=s.visited.includes(q.location)
    return `<div class="${visited?'done':''}">${i+1} &nbsp;${callSigns[q.location]} ${visited?'✓':''}</div>`
  }).join('')
  return title('Navigation &nbsp; / &nbsp; North up',wide?'Ridge sector':'Arcadia Station')+
    `<svg class="ground-plan" viewBox="${vs}" aria-label="Map of the station, route and rover" role="img">
      <defs><pattern id="gridPattern" patternUnits="userSpaceOnUse" width="${scale*6}" height="${scale*6}"><path d="M0 ${scale*6}V0H${scale*6}" stroke="#9eebe72c" stroke-width=".28" fill="none"/></pattern></defs>
      <rect x="-151" y="-168" width="531" height="330" fill="url(#gridPattern)"/>
      <path d="M11 29L${layout.summit.join(' ')}" stroke="#ffd199" stroke-dasharray="3 4" stroke-width="${scale*.43}"/>
      <g fill="#444a4b" stroke="#9daaaa" stroke-width=".22">${blocks.map(rock).join('')}</g>
      ${pins}
      ${tag(rover(m),'<rect width="5" height="3.5" x="-2.5" y="-1.75" stroke="#141819" stroke-width=".4" fill="#75c6ff"/>')}
      ${goal?tag(goal,'<path d="M0 -4L4 0L0 4L-4 0Z" stroke="#ff8b50" stroke-width=".88" fill="none"/>'):''}
      ${tag(player,`<path transform="rotate(${player.yaw*180/Math.PI})" d="M0 -4L3 3L0 1.85L-3 3Z" fill="#fff" stroke="#080f14" stroke-width=".44"/>`)}
      ${tag({x:cx+scale*40,z:cz-scale*25},'<path d="M0 -4L2 1L0 0L-2 1Z" fill="white"/><text y="5" fill="white" text-anchor="middle" font-size="3">N</text>')}
    </svg><p class="legend">▲ You &nbsp; <span>■ Kestrel</span> &nbsp; <b>◇ ${goal?.name||'Free roam'}</b></p>
    <div class="places">${list}</div>`+
    action('scale',wide?'Zoom to the settlement':'Show the ridge route')+action('resume','Back to station','primary')
}

const notes={
  climate:['Cabin atmosphere','101 kPa · 21 °C · 21% O₂. Scrubbers are handling exhaled CO₂. The nitrogen buffer and pressure seals matter as much as oxygen.'],
  suit:['Extravehicular suit','Both circuits pass the seal check. Your tanks and battery refill indoors. Keep at least 20% in reserve to earn the safe shift bonus.'],
  relay:['Ridge weather mast','Sunlight is fading across the western basin. I’ve sent the readings to Arcadia. The water team needs you back at the drill, east of the commons.'],
  drill:['Ice production','The bit is cutting ice. Only 20 L/day reaches storage. Even with 95% recycling, the crew needs 50 L/day of makeup water. Trace the loss at purification.'],
  roots:['Bed 07 · Leaf stress','Wilting leaves can signal trouble with the pumps or the lamps. Check the rack readings and use the control panel at the far end.'],
  pad:['Kestrel charging bay','Park within 5 m of the marked bay and stop to connect. The rover draws cabin air from its own supply. Drive between the orange poles to reach the ridge.'],
  cargo:['Cargo 02 · Logistics','The imported pressure shells came down in sections. The landing site shown here is compressed. Real operations need substantial separation from the base.'],
  robot:['Grader R–04','The autonomous arm covered the sleeping vaults in local soil. The added mass helps shield residents. It cannot guarantee safe lifetime radiation exposure.'],
  vault:['Residential vaults','Six sleeping vaults share a pressure corridor. Closing the doors isolates a damaged branch while crews shelter in the others.'],
  filter:['Ice processing','Regolith and salts must be removed from melted ice. Water quality is checked before it can enter the clean loop.'],
  oxygen:['Atmospheric processor','A solid oxide plant separates O₂ from CO₂. It cannot remove human waste gases from the cabin.'],
  pump:['Crop loop','A separate nutrient loop feeds the roots. Condensation is collected and treated for reuse.'],
  grid:['Storage bus','The surface arrays supplement 500 kW of remote fission generation. Storage bridges short outages, but a sustained deficit needs load reductions.']
}
export function inspection(s,id){
  const [name,desc]=notes[id],active=tasks[s.step]?.[0]===id
  const readout={
    climate:[['Cabin','101 kPa'],['CO₂ loop','Online'],['Outside','0.64 kPa']],
    suit:[['Oxygen',Math.round(s.suit)+'%'],['Battery',Math.round(s.power)+'%'],['Seal','Pass']],
    relay:[['Station','07'],['Visibility','Falling'],['Link','Live']],
    drill:[['Water',systems(s).waterRate+' L/d'],['Reserve',s.water.toFixed(1)+' L'],['Recovery','95%']],
    roots:[['Crop loop',systems(s).crops?'Alert':'Online'],['Lighting','LED'],['Bed','07']]
  }
  return title('Field log &nbsp; / &nbsp; '+callSigns[sites[id].location],name,active||!['drill','roots','relay'].includes(id)?desc:
    id==='drill'?'The auger feeds a sealed melting unit. Only treated water reaches storage.':id==='roots'?'The growing racks stack crops in three tiers to save floor space.':'This mast monitors light loss as airborne dust crosses the ridge.')+
    (readout[id]?values(...readout[id]):'')+action('ack',active?({climate:'Confirm cabin readings',suit:'Seal suit',relay:'Transmit survey',drill:'Trace the water loss',roots:'Log crop readings'}[id]||'Confirm'):'Close log','primary')
}

export function repair(s,id,power,off){
  const alt=s.variant,variant=variants[alt],sys=systems(s)
  if(id==='oxygen')return title('Oxygen plant &nbsp; / &nbsp; Atmospheric CO₂','Set the production rate','100 people use 3.5 kg of oxygen each hour. Cover that demand within the available power. Keep cabin scrubbers and buffer gas online.')+
    values(['Reserve',s.oxygen.toFixed(1)+' kg'],['Available','90 kW'],['Demand','3.5 kg/h'] )+
    `<label class="regulator">Processor power <output>${power} kW</output><input id="allocation" aria-label="Processor power in kilowatts" type="range" min="20" max="100" value="${power}" step="10"></label>
    <p id="yield">Output ${(Math.min(80,power)/20).toFixed(1)} kg/h · 4 kg/h design limit</p>`+action('apply','Set power','primary')
  if(id==='grid'){
    const {margin}=dispatch(s,off)
    return title('Alert &nbsp; / &nbsp; Solar loss','Protect life support','Dust is obscuring the arrays. Select loads to pause until visibility improves. Keep air handling and root circulation online.')+
      values(['Peak supply',500+variant.solar+' kW'],['Normal load','600 kW'],['Storage',Math.floor(s.storage)+' kWh'])+
      `<div class="switches">${circuits.map(([name,kw],i)=>`<button data-do="switch${i}" aria-pressed="${off.includes(i)}"><b>${off.includes(i)?'HOLD':'ON'}</b>${name}<span>${kw} kW</span></button>`).join('')}</div>
      <div class="balance">Projected balance <strong>${margin>0?'+':''}${margin} kW</strong></div>`+action('apply','Commit dispatch','primary')
  }
  const ice=id==='filter'
  return title('Diagnostics &nbsp; / &nbsp; '+(ice?'Water':'Crops'),ice?'Locate the bottleneck':'Bring bed 07 online',ice?variant.water:variant.farm)+
    (ice?values(['Output',sys.waterRate+' L/day'],['Target','≥50 L/day'],['Reserve',s.water.toFixed(1)+' L']):values(['Flow',alt?'Normal':'Zero'],['Light',alt?'Low':'Normal'],['Nutrients','Normal']))+
    (ice?['Switch to the clean filter bank','Transfer to the backup heater','Increase drill speed']:['Raise nutrient concentration','Open the standby return line','Route power to backup lamps']).map((text,i)=>action('answer'+i,text)).join('')
}
export function solution(s,id,choice,power,off){
  if(id==='grid')return dispatch(s,off).error
  if(id==='oxygen')return power>90?'That exceeds the available bus power.':power>80?'The processor is rated for 80 kW. More power would be wasted.':power===70?'This only breaks even. Restore a margin to replenish reserves.':power<70?'Production falls below 3.5 kg/h. Increase power to avoid draining reserves.':''
  if(id==='filter')return choice===s.variant?'':s.variant?'The cold tank needs heat. More ice or cleaner filters cannot melt it.':'The melt tank is already full. Relieve the pressure drop across filtration.'
  return choice===s.variant+1?'':s.variant?'Water and nutrients are available. The lighting circuit is down.':'The return line is dry. Restore flow before changing the nutrient mix.'
}
