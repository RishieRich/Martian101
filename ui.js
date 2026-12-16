const $=id=>document.getElementById(id)
const paths={
 game:'M8 7h8q4 0 5 6l1 5q-1 4-5 0l-2-2H9l-2 2q-4 4-5 0l1-5q1-6 5-6ZM6 12h4m-2-2v4m7-1h.2m2-2h.2',
 film:'M3 5h18v14H3z M8 5v14M16 5v14M3 10h5m8 0h5M3 14h5m8 0h5',
 orbit:'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M21 3C15-2-3 16 3 21S27 8 21 3Z',
 book:'M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1V20',
 play:'M6 4l13 8-13 8Z',pause:'M5.8 4h3.6v16H5.8zM14.6 4h3.6v16h-3.6z',
 restart:'M3.5 10a8.6 8.6 0 1 1 1.7 7M3.5 4.5V10H9',
 list:'M3 6h1m4 0h13M3 12h1m4 0h13M3 18h1m4 0h13',
 eye:'M1.5 12Q12-4 22.5 12Q12 28 1.5 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 small:'M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3',
 pin:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v6m0 10v6M1 12h6m10 0h6',
 close:'M5 5l14 14M5 19L19 5'
}
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="${['play','pause'].includes(k)?'currentColor':'none'}" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`
const pad=n=>String(n).padStart(2,'0')
const stamp=t=>t>=60?'01:00':'00:'+pad(Math.floor(t))
const chapters=[
 ['The hostile planet','At less than 1% of Earth’s air pressure, every breath needs a habitat.'],
 ['Before we arrive','Robots grade the ground, lay foundations and unfold the first solar arrays.'],
 ['Making air','Ice supplies water. A separate plant splits oxygen from Martian CO₂.'],
 ['The first harvest','Filtered water returns to the roots. Each crop stretches our food supply.'],
 ['Life under cover','A shielded commons connects living quarters, labs and the farm.'],
 ['A second home','One hundred people. A foothold on Mars, still dependent on Earth.']
]
const sites=[
 ['Overview','Arcadia Station','Six residential vaults share a central commons. Utility lines run east to the processing plant and west to the farm.'],
 ['Habitat','The pressure spine','A sectional view exposes the shared room. Buried sleeping vaults behind it offer extra shielding. Pressure doors could isolate a leaking section.'],
 ['Farm','Hydroponic gallery','Stacked trays receive light and recirculated nutrients. Condensers recover transpired water. Staples and spare parts still arrive from Earth.'],
 ['Utilities','Water and oxygen','The drill feeds a heated purifier. Beside it, a CO₂ processor feeds oxygen tanks. Independent cabin scrubbers remove exhaled CO₂.'],
 ['Power','Solar field','An expandable field supplements off-site fission power. Batteries bridge short interruptions. A long dust storm would force load shedding.'],
 ['Cargo','Robotic freight','A cargo lander delivers modular equipment. Excavators cut shallow trenches, then cover assembled pressure shells with local soil.']
]
const crew=100,water=crew*10,recovery=.95,area=1250,load=200+160+120+120
const balance=[
 ['Breathing oxygen',crew*.84+' kg/day','At 0.84 kg per person per day. A 4 kg/h plant running 24 hours yields 96 kg before losses. Buffer gas must also be supplied.'],
 ['Crew water',Math.round(water*(1-recovery))+' L/day makeup','For '+water.toLocaleString('en-US')+' L/day circulated at 95% recovery. Ice must also cover farm losses, leaks and startup inventory.'],
 ['Food',area/(crew*50)*100+'% area target','1,250 m² of stacked crops against a rough 50 m² per person benchmark. Actual calories depend on yield and crop mix.'],
 ['Electrical load',load+' kW average','200 kW for crops, 160 for air and water, 120 for habitats and 120 for operations. Assume 500 kW firm plus 150 kW average solar.'],
 ['Storage','2 MWh usable','About 3.3 hours at full load with all generation offline. At zero solar, the 100 kW deficit drains it in 20 hours.'],
 ['Cabin target','101 kPa · 21 °C','21% oxygen in nitrogen. Compartment doors, duplicate circulation and a separately supplied storm shelter are design goals.']
]
const references=[
 ['Mars conditions','https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html','Mean pressure ≈0.64 kPa, gravity 0.38 g, air mostly CO₂.'],
 ['Ice mapping','https://www.nasa.gov/centers-and-facilities/jpl/where-should-future-astronauts-land-on-mars-follow-the-water/','Regional ice evidence. The terrain and coordinates are illustrative.'],
 ['Oxygen demand','https://ntrs.nasa.gov/citations/20210013975','NASA nominal life-support inputs per crew member.'],
 ['MOXIE','https://science.nasa.gov/resource/the-sound-of-moxie-at-work-on-mars/','12 g/h at best on Mars. This design needs over 330 times that rate.'],
 ['Water recovery','https://www.nasa.gov/missions/station/iss-research/nasa-achieves-water-recovery-milestone-on-international-space-station/','ISS testing reached 98% recovery. Mars operations remain unproven.'],
 ['Space crops','https://science.nasa.gov/science-research/biological-physical-sciences/sowing-the-seeds-of-future-space-travel/','A rough growing-area comparison, independent of yield.'],
 ['Fission power','https://www.nasa.gov/exploration-systems-development-mission-directorate/fission-surface-power/','NASA describes a 40 kW class lunar development effort. Our power station assumes major advances.'],
 ['Radiation','https://science.nasa.gov/resource/radiation-exposure-comparisons-with-mars-trip-calculation/','Regolith cover is conceptual. No shielding dose calculation.']
]
export function initUI(app){
 document.querySelectorAll('[data-icon]').forEach(el=>{el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon));if(el.title)el.ariaLabel=el.title})
 $('info').ariaLabel='Mission brief'
 function notes(sources){
 $('model').ariaPressed=String(!sources);$('sources').ariaPressed=String(sources)
 $('notes').innerHTML=sources?references.map(([name,url,detail])=>`<article><a href="${url}" target="_blank" rel="noreferrer">NASA · ${name} ↗</a><p>${detail}</p></article>`).join(''):
 '<article><p>Illustrative 2070 design assumptions for 100 residents per 24 Earth hours. Figures are rounded.</p></article>'+balance.map(([name,value,detail])=>`<article><strong>${name}<span>${value}</span></strong><p>${detail}</p></article>`).join('')
 }
 notes(false);$('model').onclick=()=>notes(false);$('sources').onclick=()=>notes(true)
 let resume=false,prevChapter=-1,prevPlaying,prevMode
 const toggle=()=>app.seek(app.time===60?0:app.time,!app.playing)
 const close=()=>{if(!$('overlay').hidden){$('overlay').hidden=true;app.seek(app.time,resume);$('info').focus()}}
 $('info').onclick=()=>{resume=app.playing;app.seek(app.time);$('overlay').hidden=false;$('close').focus()}
 $('close').onclick=close
 $('overlay').onclick=e=>{if(e.target===$('overlay'))close()}
 const full=async()=>{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 document.onfullscreenchange=()=>$('full').innerHTML=icon(document.fullscreenElement?'small':'full')
 $('full').onclick=full
 $('clean').onclick=()=>window.mars.clean()
 $('scene').onclick=()=>{if(!app.gaming&&$('ui').hidden)window.mars.clean(false)}
 $('restart').onclick=()=>app.seek(0,true)
 $('play').onclick=toggle
 $('film').onclick=()=>{if(app.exploring)app.explore(-1);else if(!app.playing)toggle()}
 const site=index=>{
 app.explore(index)
 document.querySelector('#details h2').textContent=sites[index][1]
 document.querySelector('#details p').textContent=sites[index][2]
 Array.from($('sites').children).forEach((b,j)=>b.ariaPressed=String(j===index))
 }
 $('explore').onclick=()=>site(0)
 sites.forEach(([name],i)=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>site(i);$('sites').append(b)})
 $('chapters').onclick=()=>$('menu').hidden=!$('menu').hidden
 document.addEventListener('click',e=>{if(!e.target.closest('#chapters'))$('menu').hidden=true})
 chapters.forEach(([name],i)=>{
 const button=document.createElement('button');button.innerHTML=`<span>${pad(i+1)}</span>${name}<time>${stamp(i*10)}</time>`
 button.onclick=()=>app.seek(i*10,true);$('menu').append(button)
 $('bars').append(document.createElement('div'))
 })
 const range=document.querySelector('#track input')
 let dragging=false
 range.onpointerdown=()=>{dragging=true;resume=app.playing;app.seek(app.time)}
 range.oninput=()=>app.seek(Number(range.value),!dragging&&app.playing)
 range.onlostpointercapture=()=>{dragging=false;app.seek(Number(range.value),resume)}
 range.onpointermove=e=>{
 const fraction=e.offsetX/range.clientWidth,out=$('hover')
 out.textContent=stamp(fraction*60)+'  ·  '+chapters[Math.max(0,Math.min(5,Math.floor(fraction*6)))][0]
 out.style.left=Math.min(range.clientWidth-out.offsetWidth,Math.max(0,e.offsetX-out.offsetWidth/2))+'px'
 }
 document.addEventListener('keydown',e=>{
 if(app.gaming)return
 const k=e.key.toLowerCase()
 if(!$('overlay').hidden){if(k==='escape')close();return}
 if(e.altKey||e.ctrlKey||e.metaKey)return
 if(k==='h'||k==='escape'){window.mars.clean(k==='h'&&!$('ui').hidden);$('menu').hidden=true}
 if(k==='f')full()
 if(app.exploring)return
 if(k==='r')app.seek(0,true)
 if(k===' '){e.preventDefault();toggle()}
 if(k==='arrowright'||k==='arrowleft'){e.preventDefault();app.seek(app.time+(k==='arrowright'?5:-5),app.playing)}
 })
 return {refresh(t,playing,exploring){
 const i=Math.min(5,Math.floor(t/10))
 if(prevMode!==exploring){
 for(const id of ['player','place','story'])$(id).hidden=exploring
 $('inspect').hidden=!exploring;$('film').ariaPressed=String(!exploring);$('explore').ariaPressed=String(exploring);prevMode=exploring
 }
 if(i!==prevChapter){
 $('number').textContent='Chapter '+pad(i+1);$('heading').textContent=chapters[i][0];$('desc').textContent=chapters[i][1]
 Array.from($('menu').children).forEach((button,j)=>button.classList.toggle('active',i===j));prevChapter=i
 }
 if(prevPlaying!==playing){$('play').innerHTML=icon(playing?'pause':'play');$('play').ariaLabel=$('play').title=(playing?'Pause':'Play')+' (Space)';prevPlaying=playing}
 if(!dragging)range.value=t
 document.querySelector('.time time').textContent=stamp(t)
 Array.from($('bars').children).forEach((el,j)=>el.style.setProperty('--played',Math.min(100,Math.max(0,(t-10*j)*10))+'%'))
 }}
}
