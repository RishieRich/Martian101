import './style.css'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {landscape,v} from './terrain.js'
import {surveyor} from './forms.js'
import {settlement} from './settlement.js'
import {initUI} from './ui.js'
import {initGame} from './game/game.js'
import {crewPortal} from './crew/portal.js'
const $=id=>document.getElementById(id)
const canvas=$('scene'),mix=$('blend'),ctx=mix.getContext('2d',{alpha:false})
const crew=crewPortal()
function createRenderer(){
 try{return new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})}
 catch{
   const logo=$('load').querySelector('img')
   $('load').innerHTML='<strong>WebGL 2 unavailable</strong><p>Enable hardware acceleration or try another browser.</p><a href="'+new URL('./previews/mars-57.jpg',import.meta.url).href+'">View station preview</a>'
   $('load').prepend(logo)
   return null
 }
}
const renderer=createRenderer()
if(renderer){
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
const world=new T.Scene(),cam=new T.PerspectiveCamera(42,1,.045,3900)
world.fog=new T.FogExp2(0xe59465,.00245)
const ground=landscape(world),person=surveyor(world)
const hemi=new T.HemisphereLight(0xffead8,0xdb977b,1.04)
const key=new T.DirectionalLight(0xffdec1,3.45)
world.add(hemi,key,key.target)
key.castShadow=true
key.shadow.mapSize.set(2048,2048);key.shadow.normalBias=.013
key.shadow.bias=-.00022
const base=v(0,-18,-170)
const colony=settlement(world,base)
const controls=new OrbitControls(cam,canvas)
controls.enabled=false;controls.enablePan=false;controls.maxPolarAngle=1.52
controls.minDistance=11;controls.maxDistance=172;controls.zoomSpeed=.75
const query=new URLSearchParams(location.search)
let t=Math.max(0,Math.min(60,Number(query.get('t'))||0)),playing=!query.has('t'),exploring=false,dirty=true,last=0
let shadow='',fadeFrame=-1,view=0
const shots=[
 [[-.63,1.41,7.26],[.09,1.59,6.77],[.94,1.74,6.36]],
 [[-2.16,1.42,-2],[-2.26,1.49,-1.8],[-2.15,1.48,-1.5]],
 [[6,4.1,35],[-6,7.4,40],[-21,15.5,43]],
 [[17,3.2,22],[9,2.4,15],[-4,2,4]],
 [[28,8.9,18],[23,5.4,16],[16,3.42,12.5]],
 [[22,2.6,1],[19,2.1,0],[17,2,0]],
 [[-18.66,1.65,8],[-18.12,1.83,3],[-17.62,2.05,-2]],
 [[-17.55,1.46,-4],[-17.7,1.62,-6],[-16.47,1.51,-8]],
 [[-4.8,2.22,5.8],[-1,1.78,6],[3.85,1.74,4.7]],
 [[1.1,1.57,-1.2],[.5,1.65,-2],[-1.5,1.55,-2]],
 [[25,14,39],[4,37,77],[-62,57,125]],
 [[0,3,-4],[-4,3,-3],[-7,6,0]]
].map(a=>new T.QuadraticBezierCurve3(...a.map(p=>v(...p))))
function resize(){
 const w=innerWidth,h=innerHeight
 cam.aspect=w/h;cam.updateProjectionMatrix()
 const limit=game.active?(matchMedia('(pointer:coarse)').matches?760000:1440000):2073600
 renderer.setPixelRatio(Math.min(devicePixelRatio,Math.sqrt(limit/(w*h))))
 renderer.setSize(w,h,false);mix.width=canvas.width;mix.height=canvas.height
 fadeFrame=-1;dirty=true;game.resize()
}
let savedFilm
const game=initGame({canvas,world,ground,base,cam,hemi,key,person,renderer,colony,crew},()=>{
 cam.copy(savedFilm.camera)
 controls.enabled=exploring
 $('ui').hidden=false
 canvas.style.cursor=''
 shadow=''
 resize()
 seek(t,savedFilm.playing)
 render()
})
$('firstSol').onclick=()=>{
 if(crew.open||game.active)return
 savedFilm={camera:cam.clone(),playing}
 playing=false;controls.enabled=false;last=0
 crew.enter(()=>{
   $('ui').hidden=true;mix.style.opacity=0
   game.begin();resize()
 },()=>{
   controls.enabled=exploring
   seek(t,savedFilm.playing)
   $('firstSol').focus()
 })
}
canvas.addEventListener('webglcontextlost',()=>{
 $('load').hidden=false;$('load').textContent='Graphics interrupted. Reload to continue from your last checkpoint.'
})
canvas.addEventListener('webglcontextrestored',()=>location.reload())
resize();window.addEventListener('resize',resize)
function renderShot(i,u,time,free=false){
 const inside=!free&&(i===3||i===4)
 person.visible=i===0
 ground.mesh.visible=ground.sky.visible=!inside
 ground.groups.forEach(o=>o.visible=!inside&&(!o.userData.foreground||i===0||free))
 ground.clock.value=time
 if(!free){
 const f=cam.aspect<1?1-cam.aspect:0
 cam.fov=[41,48,47,64,65,44][i]+f*23
 cam.updateProjectionMatrix()
 const k=u+.043*Math.sin(u*Math.PI*2)
 shots[2*i].getPoint(k,cam.position)
 const look=shots[2*i+1].getPoint(k)
 if(i===0){look.x+=f*3.35;look.y-=f*1.1}
 else{cam.position.add(base);look.add(base)}
 cam.lookAt(look)
 }
 colony.animate(time,i,free?view:-1)
 const stamp=i===1?time:i+'-'+(free?view:'film')
 if(shadow!==stamp){
 const r=i===0?11:i===2?17:64
 key.target.position.copy(i===0?v(0,1,0):i===2?v(19,1,0).add(base):base)
 key.position.copy(key.target.position).addScaledVector(i===0?ground.sun:v(-.59,.54,-.71).normalize(),115)
 Object.assign(key.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:1,far:300})
 key.shadow.camera.updateProjectionMatrix()
 key.shadow.normalBias=i===0?.003:.024
 renderer.shadowMap.needsUpdate=true;shadow=stamp
 }
 hemi.intensity=inside?1.32:i===0?1.52:1.39
 key.intensity=inside?0:3.45
 renderer.render(world,cam)
}
function render(){
 const i=Math.min(5,Math.floor(t/10)),u=t/10-i
 if(!exploring&&i>0&&u<.065){
 if(fadeFrame!==i){renderShot(i-1,1,i*10);ctx.drawImage(canvas,0,0);fadeFrame=i}
 mix.style.opacity=(1-u/.065)**2
 }else mix.style.opacity=0
 renderShot(exploring?5:i,u,exploring?60:t,exploring)
 ui.refresh(t,playing,exploring);dirty=false
}
function seek(time,run=false){
 t=T.MathUtils.clamp(time,0,60);playing=run;last=0;dirty=true
}
function explore(index){
 exploring=index>=0;controls.enabled=exploring
 if(exploring){
 view=index
 const [x,y,z,dx,dy,dz]=[
 [0,1,0,-48,44,68],[0,1,0,5,9,15],[-18,2,0,-9,11,18],
 [19,2,0,9,7,17],[-51,0,12,-18,21,24],[35,4,18,-14,9,23]
 ][index]
 controls.target.copy(base).add(v(x,y,z));cam.position.copy(controls.target).add(v(dx,dy,dz))
 cam.fov=cam.aspect<1?66:48;cam.updateProjectionMatrix();controls.update()
 }
 seek(t,!exploring&&t<60)
}
controls.addEventListener('change',()=>dirty=true)
const ui=initUI({seek,explore,get time(){return t},get playing(){return playing},get exploring(){return exploring},get gaming(){return game.active||crew.open}})
function loop(now){
 if(game.active){
   game.frame(last?(now-last)*.001:0,now)
   last=now;requestAnimationFrame(loop);return
 }
 if(playing&&!document.hidden){
 if(last)t=Math.min(60,t+(now-last)*.001)
 if(t>=60)playing=false
 dirty=true
 }
 if(dirty)render()
 last=now;requestAnimationFrame(loop)
}
document.addEventListener('visibilitychange',()=>last=0)
window.mars={
 seek(seconds){if(game.active)game.end();if(exploring)explore(-1);seek(seconds);render();return t},
 frame(n){return this.seek(n/30)},
 clean(hide=true){$('ui').hidden=hide;canvas.style.cursor=hide?'none':''},
 play(){if(game.active)game.end();seek(t===60?0:t,true)},pause(){seek(t)},
 get time(){return t},get playing(){return playing}
}
render();$('load').hidden=true
requestAnimationFrame(loop)
}
