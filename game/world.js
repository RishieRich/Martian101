import * as T from 'three'
import {group,part,box,round,cyl,rod,ball,white,black,red,steel,lit,aqua,label,batch,shade} from '../forms.js'
import {layout} from '../layout.js'
import {height,v,noise} from '../terrain.js'
import {buildRover} from './rover.js'
import {clamp,distance} from './sol.js'
import {bounds,sites,blocks,intersects} from './navigation.js'

// The film mesh gets coarser near the horizon. Sample its actual triangles for contact.
function surface(chunks,base){
  const index=new Map(),cell=10
  const cellKey=(i,j)=>i+1024*j
  for(const chunk of chunks.children){
    const pos=chunk.geometry.attributes.position,indices=chunk.geometry.index.array
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i],b=indices[i+1],c=indices[i+2]
      const x=pos.getX(a)-base.x,z=pos.getZ(a)-base.z
      const x1=pos.getX(b)-base.x,z1=pos.getZ(b)-base.z,x2=pos.getX(c)-base.x,z2=pos.getZ(c)-base.z
      if(x<bounds[0]-30||x>bounds[1]+30||z<bounds[2]-30||z>bounds[3]+30)continue
      const y=pos.getY(a)
      const tri=[x,z,x1-x,z1-z,x2-x,z2-z,y-base.y,pos.getY(b)-y,pos.getY(c)-y]
      for(let k=Math.floor(Math.min(x,x1,x2)/cell);k<=Math.floor(Math.max(x,x1,x2)/cell);k++)
        for(let l=Math.floor(Math.min(z,z1,z2)/cell);l<=Math.floor(Math.max(z,z1,z2)/cell);l++){
          const key=cellKey(k,l)
          if(!index.has(key))index.set(key,[])
          index.get(key).push(tri)
        }
    }
  }
  return (x,z)=>{
    if(Math.hypot(x,z)<67)return 0
    const list=index.get(cellKey(Math.floor(x/cell),Math.floor(z/cell)))||[]
    for(const [ax,az,bx,bz,cx,cz,y,dy,ey] of list){
      const d=bx*cz-bz*cx,u=((x-ax)*cz-(z-az)*cx)/d,w=((z-az)*bx-(x-ax)*bz)/d
      if(u>=-1e-6&&w>=-1e-6&&u+w<=1.000001)return y+u*dy+w*ey
    }
    return height(x+base.x,z+base.z)-base.y
  }
}

function consoleAt(parent,id,title,yaw=0,h=0){
  const q=sites[id],p=group(parent,q.x,h,q.z)
  p.rotation.y=yaw
  round(p,steel,0,.78,0,.58,1.55,.26)
  round(p,white,0,1.58,0,1,1.09,.31,.086)
  round(p,black,0,1.61,.174,.878,.647,.067)
  box(p,0x183846,0,1.61,.212,.79,.55,.019)
  label(p,title,0,1.766,.228,.76,'white')
  for(let j=0;j<10;j++){
    const size=.045+.093*Math.abs(Math.sin(j*5))
    box(p,j>7?lit:aqua,-.312+j*.069,1.419+size/2,.231,.047,size,.01)
  }
  box(p,red,0,1.14,.161,.86,.078,.04)
  box(p,lit,0,2.047,.14,.67,.041,.054)
  round(p,black,0,.11,0,.8,.2,.49)
  return p
}
function makeInside(hub,farm){
  consoleAt(hub,'climate','CABIN   01',1.41,.16)
  const p=group(hub,sites.suit.x,.16,sites.suit.z)
  p.rotation.y=-2.29
  round(p,steel,0,1.31,0,1.32,2.57,.41)
  round(p,black,0,1.31,.15,1.13,2.38,.41)
  round(p,white,0,1.17,.39,.56,.77,.37,.13)
  ball(p,white,0,1.76,.45,.294,.284,.292)
  ball(p,0x91613b,0,1.779,.532,.286,.212,.277)
  for(const side of [-1,1]){
    round(p,white,.36*side,1.18,.4,.196,.678,.3,.089)
    round(p,white,.142*side,.61,.396,.246,.73,.312,.079)
    box(p,lit,.527*side,1.27,.382,.025,2.19,.02)
    box(p,red,.354*side,1.27,.56,.172,.085,.026)
  }
  label(p,'EVA   /   01',0,2.235,.373,.84,'white')
  const exit=group(farm,layout.farm[0],.18,9.94)
  exit.rotation.y=Math.PI
  round(exit,steel,0,1.4,0,2.64,2.98,.15)
  for(const i of [-1,1]){
    round(exit,white,.548*i,1.3,.11,1.07,2.56,.15)
    round(exit,black,.55*i,1.63,.19,.63,.58,.05)
    box(exit,red,.547*i,.65,.19,1,.11,.035)
  }
  label(exit,'AIRLOCK',0,2.736,.091,1.55,'white')
  const lamp=new T.MeshBasicMaterial({color:0xffa333})
  box(farm,lamp,-17.03,2.175,-.77,.12,.125,.56)
  return lamp
}
function makeOutside(p,h){
  const relay=sites.relay,alt=h(relay.x,relay.z)
  consoleAt(p,'relay','RIDGE   07',0,alt)
  const mast=group(p,relay.x-3.5,h(relay.x-3.5,relay.z-2.35),relay.z-2.35)
  cyl(mast,black,0,.27,0,1.61,1.04)
  for(let i=0;i<3;i++){
    const side=group(mast);side.rotation.y=i*2.094
    rod(side,white,[0,.66,1.23],[0,11,.22],.105)
    for(let j=0;j<9;j++)rod(side,steel,[0,1+j,1.19-j*.097],[.94-j*.082,2+j,-.54+j*.05],.045)
  }
  cyl(mast,red,0,11,0,.46,.83)
  cyl(mast,steel,0,12,0,.08,2.1)
  ball(mast,lit,0,13,0,.15,.17,.15)
  round(p,white,relay.x,alt+.89,relay.z-1.34,3.94,2.15,1.79)
  box(p,red,relay.x,alt+1.44,relay.z-.43,3.84,.24,.04)
  const dish=group(p,relay.x,alt+2.45,relay.z-1.43)
  cyl(dish,steel,0,-.23,0,.12,.52)
  part(dish,new T.SphereGeometry(1.45,24,14,0,Math.PI*2,Math.PI*.62,Math.PI*.38),
    new T.MeshStandardMaterial({color:white,side:T.DoubleSide}),0,.54,0,1,.49,1).rotation.z=.86
  for(let [id,title] of [['drill','ICE   03'],['oxygen','O₂   /   03'],['filter','H₂O   03'],['grid','GRID   01'],['vault','HAB   06']])
    consoleAt(p,id,title)
  consoleAt(p,'pad','CHARGE',Math.PI*.56)
  for(const [x,z,width,labelText] of [[0,12,2.2,'01    /    COMMONS'],[-18,11,2.6,'02    /    AIRLOCK']]){
    for(let side of [-1,1]){
      box(p,steel,x+side*1.64,1.56,z,.25,3.11,.32)
      box(p,lit,x+side*1.64,1.61,z+.168,.068,2.48,.046)
    }
    round(p,black,x,3.34,z,3.55,.65,.32,.085)
    label(p,labelText,x,3.33,z+.17,width,'white')
  }
  for(let side of [-1,1]){
    box(p,0xdec4a2,11+side*2.6,.036,29,.13,.061,6)
    box(p,0xdec4a2,11,.036,29+side*3,5.35,.061,.12)
  }
  // Paired markers are visible from the cab even after a detour.
  for(let j=1;j<13;j++)for(let s of [-1,1]){
    const x=11+(relay.x-11)*j/13,z=29+(relay.z-29)*j/13+s*6,y=h(x,z)
    cyl(p,steel,x,y+.87,z,.061,1.85)
    cyl(p,red,x,y+1.43,z,.1,.51)
    cyl(p,lit,x,y+1.78,z,.088,.18)
  }
  const stone=new T.DodecahedronGeometry(1,0)
  for(let i=0;i<1900;i++){
    const x=noise(i*2.35,4.8)*520-150,z=noise(i*5.1,2.8)*280-145
    if(Math.abs(x)<75&&Math.abs(z)<50)continue
    const r=.05+noise(i,13)**4*.52
    part(p,stone,i%3?0x703827:0x984e31,x,h(x,z),z,r*1.27,r*.5,r).rotation.y=i
  }
  batch(p)
  return dish
}

export function gameWorld({world,ground,base,cam,hemi,key,person,renderer,colony}){
  const h=surface(ground.mesh,base)
  const root=group(world,...base),inside=group(root),farm=group(root),outside=group(root)
  const status=makeInside(inside,farm),dish=makeOutside(outside,h),drive=buildRover(outside)
  const sky=ground.sky.material,soil=ground.mesh.children[0].material
  const veil={value:0}
  const dustySky=sky.clone()
  dustySky.uniforms={...sky.uniforms,veil}
  dustySky.fragmentShader='uniform float veil;\n'+sky.fragmentShader.replace('vec4(color,1.)','vec4(mix(color,vec3(.72,.42,.26)+.1*(cloud-.5),veil*.89),1.)')
  const dustySoil=soil.clone()
  dustySoil.onBeforeCompile=s=>{
    soil.onBeforeCompile(s)
    s.uniforms.veil=veil
    s.fragmentShader='uniform float veil;\n'+s.fragmentShader.replace('fogTint,haze);','fogTint,haze);\ngl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.72,.42,.26),1.-exp(-dist*veil*.025));')
  }
  const originalFog=world.fog
  const fog=new T.FogExp2(0xb86c42,.00245)
  let lastRoom=''
  const target=v()
  function draw(m,s){
    const room=m.p.room,out=room==='out',time=s.seconds
    outside.visible=ground.mesh.visible=ground.sky.visible=out
    inside.visible=room==='hub';farm.visible=room==='farm'
    person.visible=false
    ground.groups.forEach(g=>g.visible=false)
    ground.clock.value=time%330
    colony.animate(60+time,room==='hub'?4:room==='farm'?3:5,-1)
    dish.rotation.y=time*.22
    status.color.setHex(s.step>=12?0x95ffda:0xffa333)
    veil.value=out?s.storm:0
    fog.density=out?.00245+s.storm*.032:.00245
    key.intensity=out?3.45-s.storm*2.62:0
    hemi.intensity=out?1.39-.23*s.storm:1.32
    cam.fov=(m.driving?70:73)+(cam.aspect<1?9:0)
    cam.updateProjectionMatrix()
    if(lastRoom!==room){
      lastRoom=room
      key.target.position.copy(base)
      key.position.copy(base).add(v(-66,62,-80))
      Object.assign(key.shadow.camera,{left:-66,right:66,top:66,bottom:-66,near:1,far:300})
      key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.024
      renderer.shadowMap.needsUpdate=true
    }
    if(out){
      const pose=drive(m,h,time)
      if(m.driving){
        const {x,z,yaw}=m.car
        const heading=yaw+m.look
        if(m.cockpit){
          cam.position.set(x+Math.sin(yaw)*.59,pose.y+2.08+pose.pitch*.56,z-Math.cos(yaw)*.59)
          cam.rotation.set(m.pitch+pose.pitch*.8-.09,-heading,-pose.roll*.55,'YXZ')
        }else{
          const lift=clamp(.32-m.pitch,.08,1.23)
          let length=7.8
          for(let l=1.4;l<7.8;l+=.45){
            if(blocks.some(b=>intersects(x-Math.sin(heading)*l,z+Math.cos(heading)*l,b,.22))){
              length=Math.max(1.1,l-.45);break
            }
          }
          const cx=x-Math.sin(heading)*length*Math.cos(lift),cz=z+Math.cos(heading)*length*Math.cos(lift)
          cam.position.set(cx,Math.max(h(cx,cz)+1.6,pose.y+2.3+7.8*Math.sin(lift)),cz)
          cam.lookAt(target.set(x+Math.sin(heading)*3.1,pose.y+1.48,z-Math.cos(heading)*3.1))
        }
      }
    }
    if(!m.driving){
      const {x,z,yaw}=m.p
      const floor=out?h(x,z):.17
      cam.position.set(x,floor+1.59+m.jump+(m.steady?0:Math.sin(m.bob)*.029),z)
      cam.rotation.set(m.pitch,-yaw,0,'YXZ')
    }
    cam.position.add(base)
    renderer.render(world,cam)
  }
  function enable(active){
    root.visible=active
    world.fog=active?fog:originalFog
    ground.sky.material=active?dustySky:sky
    ground.mesh.children.forEach(c=>c.material=active?dustySoil:soil)
    lastRoom=''
  }
  return {draw,enable,h}
}
