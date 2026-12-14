import * as T from 'three'
import {group,box,cyl,round,rod,label,shade,white,steel,black,red,lit,batch} from '../forms.js'
import {clamp} from './sol.js'

export function buildRover(parent){
  // Local forward is −Z. Chassis, rotating hubs and steering knuckles move independently.
  const pivot=group(parent),body=group(pivot),wheels=[]
  const glass=new T.MeshStandardMaterial({color:0x274254,roughness:.26,metalness:.35})
  const lamps=new T.MeshBasicMaterial({color:0xff5429})
  shade(body,0,.055,0,4.35,6.5)
  round(body,black,0,.78,0,2,.64,4.06,.19)
  round(body,white,0,1.32,-.16,2.08,1.06,3.86,.24)
  round(body,glass,0,1.99,-.33,1.99,1.05,3.26,.27)
  round(body,white,0,2.48,-.32,2.12,.2,3.34,.095)
  round(body,steel,0,1.89,1.4,2,.99,.51,.12)
  round(body,white,0,1.67,1.68,1.14,1.45,.25,.11)
  round(body,black,0,1.99,1.82,.81,.39,.065,.032)
  label(body,'KESTREL   /   01',0,1.54,1.817,1.01)
  round(body,black,0,2.62,.4,1.73,.105,1.28)
  for(let x=-3;x<4;x++)box(body,steel,x*.24,2.678,.4,.022,.019,1.22)
  for(let j=0;j<4;j++)box(body,steel,0,1.13+j*.074,1.816,.884,.032,.037)
  round(body,black,0,2.65,-1.27,1.7,.18,.17)
  box(body,lit,0,2.65,-1.365,1.46,.085,.02)
  for(const side of [-1,1]){
    round(body,red,side*1.033,1.48,-.12,.051,.23,3.54)
    for(const z of [-1.7,-.48,.81,1.19])box(body,.81===z?red:white,side*.975,2.12,z,.09,.68,.113)
    round(body,black,side*.79,1.46,1.701,.34,.94,.19)
    for(let j=0;j<3;j++)box(body,lamps,side*.79,1.29+j*.178,1.811,.214,.079,.035)
    cyl(body,steel,side*.93,2.73,.99,.026,.91)
    cyl(body,lamps,side*.93,3.19,.99,.039,.081)
    rod(body,steel,[side*1.1,.6,-2.2],[side*1.1,.6,2.2],.091)
    rod(body,white,[side*.99,2.37,-1.74],[side*.92,1.67,-2.06],.068)
    box(body,lit,side*.673,1.23,-2.098,.46,.135,.03)
    for(const z of [-1.54,0,1.54]){
      rod(body,steel,[side*.7,.99,z-.33],[side*1.23,.57,z],.107)
      const axle=group(pivot,side*1.07,.57,z),wheel=group(axle)
      cyl(wheel,black,0,0,0,.54,.42,'x')
      cyl(wheel,steel,.211*side,0,0,.368,.04,'x')
      cyl(wheel,white,.24*side,0,0,.286,.06,'x')
      cyl(wheel,red,.277*side,0,0,.145,.057,'x')
      for(let j=0;j<26;j++){
        const a=j*Math.PI/13
        box(wheel,0x343337,0,.54*Math.cos(a),.54*Math.sin(a),.444,.059,.081).rotation.x=a
      }
      batch(wheel);wheels.push({axle,wheel,z})
    }
  }
  for(let z of [-2.19,2.19])rod(body,steel,[-1.1,.6,z],[1.1,.6,z],.091)
  batch(body)
  const cockpit=group(pivot)
  for(let side of [-1,1]){
    rod(cockpit,black,[side*.83,1.5,-1.86],[side*.91,2.63,-1.65],.071)
    box(cockpit,lit,side*.46,1.62,-1.79,.2,.025,.029)
  }
  round(cockpit,black,0,1.45,-1.79,2.4,.3,.55,.09)
  box(cockpit,red,0,1.588,-1.7,.94,.035,.064)
  box(cockpit,black,0,2.65,-1.74,2.23,.18,.54)
  const dust=new T.BufferGeometry(),puffs=new Float32Array(72*3)
  dust.setAttribute('position',new T.BufferAttribute(puffs,3))
  const plume=new T.Points(dust,new T.PointsMaterial({color:0xf9bc88,transparent:true,size:.19,opacity:.34,depthWrite:false}))
  plume.frustumCulled=false;pivot.add(plume)
  // Use the moving footprint for contact. The static shadow map covers buildings.
  pivot.traverse(c=>c.castShadow=false)
  return (m,h,t)=>{
    const {x,z,yaw}=m.car,dx=Math.sin(yaw),dz=-Math.cos(yaw)
    const fore=h(x+dx*1.53,z+dz*1.53),aft=h(x-dx*1.53,z-dz*1.53)
    const pitch=Math.atan2(fore-aft,3.06)
    const roll=Math.atan2(h(x-dz,z+dx)-h(x+dz,z-dx),2)
    pivot.position.set(x,Math.max((fore+aft)*.5,h(x,z)),z)
    pivot.rotation.set(pitch,-yaw,roll,'YXZ')
    body.visible=!m.driving||!m.cockpit
    cockpit.visible=!body.visible
    for(const {axle,wheel,z} of wheels){
      axle.rotation.y=-m.steer*(z<0?.49:z>0?-.2:0)
      wheel.rotation.x=-m.spin
    }
    plume.visible=body.visible&&Math.abs(m.speed)>.7
    if(plume.visible){
      for(let i=0;i<72;i++){
        const age=(i*.618+t*.94)%1
        puffs[3*i]=(i%2?1:-1)*(1.09+age*Math.sin(i*8))
        puffs[3*i+1]=.08+age*(.45+.44*Math.sin(i))
        puffs[3*i+2]=Math.sign(m.speed)*(1.75+age*clamp(Math.abs(m.speed)*.63,1,7))
      }
      dust.attributes.position.needsUpdate=true
    }
    return {pitch,roll,y:pivot.position.y}
  }
}
