import {layout as L} from '../layout.js'
import {clamp,distance,spawn,park,tasks} from './sol.js'

const [fx,fz]=L.farm,[px,pz]=L.plant,[ax,az]=L.array,[lx,lz]=L.lander
const dx=px+L.drill[0],dz=pz+L.drill[1],gx=ax+L.batteries[0]+8,gz=az+L.batteries[1]
const [rx,rz]=L.summit
export const sites={}
function site(id,name,x,z,location,room='out',range=2.65,y=1.7){
  sites[id]={id,name,x,z,location,room,range,y}
}
site('climate','Air monitor',-6.15,-1.2,'hab','hub',2.35)
site('suit','Suit station',4.67,4.16,'hab','hub',2.45)
site('lock','Airlock',0,6.88,'hab','hub',2.1)
site('home','Habitat airlock',0,12.35,'hab')
site('farm','Farm airlock',fx,fz+11.12,'crops')
site('exit','Outer door',fx,9.76,'crops','farm',1.95)
site('roots','Crop bed 07',fx+.92,-.77,'crops','farm',2)
site('pump','Grow controls',fx,-9.35,'crops','farm',2.3)
site('drill','Ice drill',dx,dz+1.95,'ice')
site('filter','Purification',px+4,pz+4.86,'ice')
site('oxygen','Oxygen plant',px-3.4,pz+4.86,'air')
site('grid','Grid dispatch',gx,gz+1.96,'grid')
site('relay','Ridge station',rx,rz,'ridge','out',3.25)
site('pad','Charging bay',L.pad[0]-4,L.pad[1]+1,'pad')
site('robot','Autonomous digger',3.5,24.05,'robot')
site('cargo','Cargo lander',lx,lz+5.25,'cargo','out',4)
site('vault','Residential vaults',L.vaults[5],L.spineZ+2,'vault')
export const bounds=[-150,365,-165,144]
// Walkable footprints measured from the shared components and service aprons.
const rect=(x,z,w,d)=>({x,z,w,d})
export const blocks=[
  {x:0,z:0,r:9.36},rect(0,10.25,3.65,3.55),rect(fx,fz,10.6,21.93),
  rect(px,pz,14.36,9.15),{x:dx,z:dz,r:1.7},rect(0,0,26,3.62),
  rect(0,L.spineZ,55.3,3.68),rect(0,-12.5,3.6,10),
  ...L.vaults.map(x=>rect(x,-29.8,11.93,24.95)),
  {x:lx,z:lz,r:5.45},rect(19.1,12,9.25,3.3),rect(2.19,22,7.55,3.5),
  rect(ax,az,42.55,42.5),rect(gx-3.8,gz,11.35,3.12),rect(rx,rz-1.2,4,2.22),
  {x:rx-3.5,z:rz-2.35,r:1.6},rect(sites.pad.x,sites.pad.z-.42,1.4,1.25),
  ...['filter','oxygen','drill','grid','vault'].map(k=>rect(sites[k].x,sites[k].z,.94,.5))
]
const furniture=[
  {x:0,z:-.74,r:2.33},rect(-3.56,-4.59,3.55,2.7),rect(3.56,-4.59,3.55,2.7),
  ...['climate','suit'].map(id=>({...sites[id],r:.72}))
]
export function intersects(x,z,b,r){
  const dx=Math.abs(x-b.x),dz=Math.abs(z-b.z)
  if(b.r)return dx*dx+dz*dz<(b.r+r)**2
  return Math.max(dx-b.w/2,0)**2+Math.max(dz-b.d/2,0)**2<r*r
}
export function clear(x,z,room,car){
  if(room==='hub')return Math.hypot(x,z)<6.52&&!furniture.some(b=>intersects(x,z,b,.36))
  if(room==='farm')return Math.abs(x-fx)<.74&&z>-8.85&&z<9.31
  const r=car?.36:2.44
  if(x<bounds[0]+r||x>bounds[1]-r||z<bounds[2]+r||z>bounds[3]-r)return false
  if(car){
    const dx=x-car.x,dz=z-car.z,c=Math.cos(car.yaw),s=Math.sin(car.yaw)
    if(Math.abs(c*dx+s*dz)<1.73&&Math.abs(s*dx-c*dz)<2.68)return false
  }
  return !blocks.some(b=>intersects(x,z,b,r))
}
export function createMotion(checkpoint){
  const p=spawn(),car=park()
  const good=q=>q&&[q.x,q.z,q.yaw].every(Number.isFinite)&&Math.abs(q.yaw)<1e6
  const a=checkpoint?.p,b=checkpoint?.car
  const validCar=good(b)&&clear(b.x,b.z,'out',null)
  if(validCar)Object.assign(car,{x:b.x,z:b.z,yaw:b.yaw})
  // The last on-foot position can be underneath the rover after a turn.
  // Only the vehicle must be clear when resuming in the cab.
  const driving=!!validCar&&checkpoint.driving===true&&a?.room==='out'
  if(driving)Object.assign(p,car,{room:'out'})
  else if(good(a)&&['hub','farm','out'].includes(a.room)&&clear(a.x,a.z,a.room,car))
    Object.assign(p,{x:a.x,z:a.z,yaw:a.yaw,room:a.room})
  return {p,car,driving,speed:0,steer:0,vx:0,vz:0,spin:0,jump:0,vy:0,pitch:0,look:0,bob:0,cockpit:false}
}
export const checkpoint=m=>({car:{...m.car},p:{...m.p},driving:m.driving})
export function stop(m){
  m.speed=m.steer=m.vx=m.vz=m.jump=m.vy=m.pitch=m.look=0
}
export function board(m){
  if(m.driving){
    for(let i=0;i<16;i++){
      const angle=m.car.yaw+(i%2?1:-1)*(Math.PI/2+Math.floor(i/2)*Math.PI/4)
      const x=m.car.x+Math.sin(angle)*3.33,z=m.car.z-Math.cos(angle)*3.33
      if(clear(x,z,'out',m.car)){
        Object.assign(m.p,{x,z,yaw:m.car.yaw})
        m.driving=false;stop(m);return true
      }
    }
    return false
  }
  if(m.p.room!=='out'||distance(m.p,m.car)>4.8)return false
  m.driving=true;stop(m);return true
}
export function transfer(m,door){
  stop(m)
  const position={
    lock:[0,14,2.55,'out'],home:[0,5.55,-.07,'hub'],
    farm:[fx,8.14,0,'farm'],exit:[fx,12.58,-2.4,'out']
  }[door]
  const [x,z,yaw,room]=position
  for(const offset of [0,1,-1,2,-2,3,-3,4,-4,5,-5]){
    if(clear(x+offset,z,room,m.car)){
      Object.assign(m.p,{x:x+offset,z,yaw,room})
      return true
    }
  }
  return false
}
export function move(m,input,dt){
  const {p,car}=m
  const {forward,side,run,brake}=input
  let x,z,speed
  const actor=m.driving?car:p
  if(m.driving){
    const target=brake?0:forward*(forward<0?5:12.4)
    const accel=brake?12:!forward?2.5:m.speed*forward<0?7:3.8
    m.speed+=clamp(target-m.speed,-accel*dt,accel*dt)
    m.steer+=(side-m.steer)*(1-Math.exp(-8*dt))
    car.yaw+=m.steer*clamp(m.speed*.34,-1.18,1.18)*dt
    x=Math.sin(car.yaw)*m.speed*dt;z=-Math.cos(car.yaw)*m.speed*dt
    speed=Math.abs(m.speed)
  }else{
    const k=(run?4.75:2.55)/Math.max(1,Math.hypot(side,forward))
    const c=Math.cos(p.yaw),s=Math.sin(p.yaw),a=1-Math.exp(-14*dt)
    m.vx+=((forward*s+side*c)*k-m.vx)*a
    m.vz+=((-forward*c+side*s)*k-m.vz)*a
    x=m.vx*dt;z=m.vz*dt
    speed=Math.hypot(m.vx,m.vz)
    m.vy-=3.73*dt;m.jump=Math.max(0,m.jump+m.vy*dt)
    if(!m.jump)m.vy=0
  }
  const ox=actor.x,oz=actor.z
  const room=m.driving?'out':p.room,obstacle=m.driving?null:car
  if(clear(ox+x,oz,room,obstacle))actor.x+=x
  if(clear(actor.x,oz+z,room,obstacle))actor.z+=z
  const travel=Math.hypot(ox-actor.x,oz-actor.z)
  if(m.driving){
    if(travel<speed*dt*.6)m.speed*=Math.exp(-12*dt)
    m.spin+=Math.sign(m.speed)*travel/.57
  }else m.bob+=travel*3.7
  return travel
}
export const rover=m=>({...m.car,name:'Kestrel 01',id:'rover',room:'out',range:4.8,y:2.2,location:'pad'})
export const actor=m=>m.driving?m.car:m.p
export function objective(s,m){
  if(!tasks[s.step])return null
  let point=s.step===4?sites.relay:sites[tasks[s.step][0]]||rover(m)
  if(m.p.room!==point.room){
    if(m.p.room==='farm')return sites.exit
    if(m.p.room==='hub')return sites.lock
    return point.room==='hub'?sites.home:sites.farm
  }
  if(!m.driving&&m.p.room==='out'&&(s.step===4||(distance(m.p,point)>85&&distance(m.p,m.car)<40)))point=rover(m)
  return point
}
export function near(s,m){
  if(m.driving)return rover(m)
  const active=objective(s,m)
  const candidates=[...Object.values(sites),rover(m)].filter(site=>site.room===m.p.room&&distance(m.p,site)<=site.range)
  return candidates.find(site=>site.id===active?.id)||candidates.sort((a,b)=>distance(m.p,a)-distance(m.p,b))[0]
}
export const onPad=m=>distance(m.car,{x:L.pad[0],z:L.pad[1]})<5.5&&Math.abs(m.speed)<.18
