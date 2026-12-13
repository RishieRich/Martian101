import {layout} from '../layout.js'

export const clamp = (n,lo,hi)=>Math.min(hi,Math.max(lo,n))
export const distance = (a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const bearing = (a,b)=>Math.atan2(b.x-a.x,a.z-b.z)
export const degrees = yaw=>(Math.round(yaw*180/Math.PI)%360+360)%360
export const timeLabel = s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
export const missions = [
  [0,'Welcome to Mars',100],
  [3,'Your first rover expedition',150],
  [6,'Water is survival',200],
  [8,'Engineering breathable air',200],
  [9,'Growing food on another planet',150],
  [12,'The dust storm',300]
]
export const tasks = [
  ['climate','Inspect the habitat air monitor'],
  ['suit','Run the suit check'],
  ['lock','Cycle the habitat airlock'],
  ['rover','Board the Kestrel rover'],
  ['drive','Drive to the ridge beacon'],
  ['relay','Exit and read the weather mast'],
  ['drill','Check ice flow at the drill'],
  ['filter','Restore purified water output'],
  ['oxygen','Balance the oxygen plant'],
  ['farm','Enter the crop gallery'],
  ['roots','Inspect the stressed crop bed'],
  ['pump','Restore the growing conditions'],
  ['grid','Balance emergency power'],
  ['home','Return through the habitat airlock']
]
export const finish=tasks.length
export const locations = ['hab','pad','ridge','ice','air','crops','grid','cargo','robot','vault']
export const callSigns = {
  hab:'Commons',pad:'Rover bay',ridge:'Ridge station',ice:'Ice works',air:'Oxygen plant',
  crops:'Crop gallery',grid:'Solar field',cargo:'Cargo lander',robot:'Excavator',vault:'Habitat vaults'
}
export const variants = [
  {name:'First landing',solar:15, water:'Filter pressure is high. The melt tank is full, but very little water reaches the clean side.',farm:'Lights on. Nutrient tank full. The pump draws current, but the return line is dry.'},
  {name:'Winter watch',solar:0, water:'Filter pressure is normal. The melt tank is nearly empty and the heater draws no power.',farm:'Roots are moist and nutrients are circulating. A dark rack is drawing no lighting power.'}
]
export function newSol(variant=0){
  return {
    variant,step:0,visited:['hab'],errors:0,rescues:0,seconds:0,driveMetres:0,
    suit:100,power:100,battery:100,oxygen:84,water:150,storage:2000,
    storm:0,shed:0,peak:0,finishedAt:0,minimum:100
  }
}
export const mission = s=>missions.filter(m=>s.step>=m[0]).length-1
export const efficient = s=>s.step===finish&&!s.errors&&!s.rescues&&s.minimum>=20
export function score(s){
  let xp=missions.reduce((sum,m,i)=>sum+(s.step>=(missions[i+1]?.[0]??finish)?m[2]:0),0)
  if(s.visited.length===locations.length)xp+=150
  if(efficient(s))xp+=100
  return xp
}
export function rank(s){
  const xp=score(s)
  return xp>=1350?'Mars Pioneer':xp>=1100?'Martian Systems Engineer':xp>=600?'Settlement Technician':xp>=250?'Mars Explorer':'Mars Arrival Crew'
}
export function discover(s,id){
  if(!locations.includes(id)||s.visited.includes(id))return false
  s.visited.push(id)
  return true
}
export function advance(s,id){
  if(s.step===finish||tasks[s.step][0]!==id)return false
  s.step++
  if(s.step===finish)s.finishedAt=s.seconds
  return true
}
// Local design assumptions. A fault appears when its mission is unlocked.
export function systems(s){
  const dry=s.step>=6&&s.step<8, air=s.step===8, crops=s.step>=9&&s.step<12
  const solar=Math.round(150+(variants[s.variant].solar-150)*s.storm)
  const supply=500+solar, demand=600-(air?40:0)-s.shed
  const balance=supply-demand
  const stability=clamp(Math.round(100-15*dry-20*air-15*crops-Math.max(0,-balance)*.3-10*(s.storage<500)),0,100)
  return {dry,air,crops,solar,supply,demand,balance,stability,oxygenRate:air?2:4,waterRate:dry?20:60}
}
export const circuits=[
  ['Excavation & grading',55],['Sample analysis',35],['Supplemental grow lights',40],
  ['Root circulation',20],['Cabin air handling',60]
]
export function dispatch(s,off){
  const reduction=circuits.reduce((n,c,i)=>n+(off.includes(i)?c[1]:0),0)
  const margin=500+variants[s.variant].solar-600+reduction
  const error=off.includes(4)?'Air handling must remove exhaled CO₂. Keep the cabin loop online.':
    off.includes(3)?'Stagnant nutrient solution puts the roots at risk. Protect circulation.':
    margin<0?'That leaves a '+(-margin)+' kW deficit after the storm peaks. Defer another load.':''
  return {reduction,margin,error}
}
export function stabilize(s,off){
  if(s.step!==12)return false
  const result=dispatch(s,off)
  if(result.error)return false
  s.shed=result.reduction
  return advance(s,'grid')
}
// One active second represents one minute for reserves. EVA gauges are normalized.
export function simulate(s,dt,outside,driving,speed,charging){
  s.seconds+=dt
  const stormTarget=s.step===12?1:s.step===13?.64:0
  s.storm+=clamp(stormTarget-s.storm,-dt/12,dt/15)
  if(s.step===finish&&s.storm<.3)s.shed=0
  const sys=systems(s)
  const hours=dt/60
  s.storage=clamp(s.storage+sys.balance*hours,0,2000)
  s.oxygen=clamp(s.oxygen+(sys.oxygenRate-3.5)*hours,0,96)
  s.water=clamp(s.water+(sys.waterRate-50)*hours/24,0,180)
  const eva=outside&&!driving
  const travel=Math.abs(speed)
  s.suit=clamp(s.suit+dt*(eva?-.12-.009*travel:driving?0:4),0,100)
  s.power=clamp(s.power+dt*(eva?-.09-.025*s.storm:driving?0:3),0,100)
  s.battery=clamp(s.battery+dt*(charging?4:driving?-.03-.043*travel:0),0,100)
  if(s.step<finish)s.minimum=Math.min(s.minimum,s.suit,s.power,s.battery)
  return !s.suit||!s.power||!s.storage||!s.oxygen||!s.water||(driving&&!s.battery)
}

export const key='martian101.sol.v1'
export const defaults={sensitivity:1,quiet:false,steady:false,best:0}
export function readSave(){
  let save
  try{save=JSON.parse(localStorage.getItem(key))}catch{}
  const prefs={...defaults}
  const p=save?.prefs
  if(p&&Number.isFinite(p.sensitivity)){
    prefs.sensitivity=clamp(p.sensitivity,.35,2)
    prefs.steady=p.steady===true
    prefs.quiet=p.quiet===true
    if(Number.isInteger(p.best))prefs.best=clamp(p.best,0,1350)
  }
  const s=save?.sol
  const valid=s&&save.version===1&&[0,1].includes(s.variant)&&Number.isInteger(s.step)&&s.step<=finish&&
    Array.isArray(s.visited)&&s.visited.includes('hab')&&s.visited.every(id=>locations.includes(id))&&
    new Set(s.visited).size===s.visited.length&&Object.keys(newSol()).every(k=>k==='visited'||(Number.isFinite(s[k])&&s[k]>=0&&s[k]<1e9))&&
    ['power','suit','minimum','battery'].every(k=>s[k]<=100)&&s.water<=180&&s.oxygen<=96&&s.storage<=2000&&s.storm<=1&&s.shed<=130
  return {prefs,sol:valid?s:null,checkpoint:valid?save.checkpoint:null}
}
export function persist(sol,prefs,checkpoint){
  try{localStorage.setItem(key,JSON.stringify({version:1,sol,prefs,checkpoint}));return true}catch{return false}
}
export const spawn=()=>({x:-3.8,z:4.25,yaw:-.11,room:'hub'})
export const park=()=>({x:layout.pad[0],z:layout.pad[1],yaw:Math.PI*.584})
