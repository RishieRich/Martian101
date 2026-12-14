import * as T from 'three'
import {layout} from './layout.js'
import {noise,random} from './terrain.js'
import {group,part,ball,box,cyl,round,rod,pipe,batch,white,red,black,dark,steel,label,lit,shade} from './forms.js'
import {landing,excavator,panels,processing} from './machines.js'
import {interiors} from './interiors.js'
const glass=new T.MeshStandardMaterial({color:0x344553,roughness:.22,metalness:.38})
const trim=0xb6b4af,soil=0x995339
function corridor(parent,x,z,len,axis){
 const p=group(parent,x,1.75,z)
 if(axis==='x')p.rotation.y=Math.PI/2
 cyl(p,trim,0,0,0,1.73,len,'z')
 for(let j=0;j<len;j+=1.58)cyl(p,j%3<1.5?steel:white,0,0,j-len/2,1.78,.115,'z')
 for(let s of [-1,1]){
 box(p,dark,1.24*s,-1.33,0,.26,.9,len)
 cyl(p,red,s*1.18,1.34,0,.058,len,'z')
 }
}
function vaults(parent){
 const halls=group(parent)
 corridor(halls,0,-12.3,9.6,'z')
 corridor(halls,0,layout.spineZ,55,'x')
 for(let [i,x] of layout.vaults.entries()){
 const p=group(halls,x,0,-29.5)
 cyl(p,trim,0,1,0,4.56,20,'z')
 // Native cover kept clear of front inspection ports
 for(let j=0;j<9;j++)ball(p,soil,0,-.6,6-j*1.87,5.93,6.95+.21*Math.cos(j*1.9),3.8)
 for(let s of [-1,1]){
 box(p,steel,s*3.74,1.5,9.8,.48,3.06,1.46)
 rod(p,white,[s*3.72,.2,10.76],[s*3.08,3.73,9.81],.174)
 }
 for(let j=0;j<3;j++)cyl(p,white,0,1,9+j*.54,4.62,.17,'z')
 cyl(p,steel,0,1,10.16,4.25,.065,'z')
 cyl(p,white,0,1,10.21,4.09,.071,'z')
 cyl(p,dark,0,1.5,10.28,1.93,.073,'z')
 box(p,red,0,3.74,10.27,5.69,.266,.04)
 label(p,'HAB   0'+(i+1),0,4.36,10.265,2.65)
 corridor(p,0,11.41,3.46,'z')
 cyl(p,steel,0,6.51,-6,.533,1.18)
 cyl(p,white,0,7.16,-6,.71,.22)
 }
 batch(halls)
}
function hub(parent){
 const p=group(parent)
 cyl(p,steel,0,.25,0,8.59,.55)
 cyl(p,white,0,1.21,0,8.21,1.91)
 cyl(p,glass,0,3.21,0,8.12,2.17)
 cyl(p,red,0,4.16,0,8.17,.3)
 cyl(p,white,0,4.62,0,8.6,.66)
 cyl(p,dark,0,4.99,0,8.71,.16)
 part(p,new T.CylinderGeometry(4.29,8.72,1.86,48),white,0,5.99,0)
 for(let j=0;j<32;j++){
 const a=group(p);a.rotation.y=j*Math.PI/16
 box(a,j%4===0?white:steel,0,2.91,8.137,.18,3.1,.24)
 rod(a,trim,[0,5.11,8.63],[0,6.94,4.23],.064)
 box(a,lit,0,4.15,8.22,1.16,.065,.066)
 if(j%4===0){
 rod(a,white,[0,.25,9.06],[0,4.56,8.37],.27)
 box(a,dark,0,.29,9.12,1.11,.49,1.51)
 }
 }
 cyl(p,steel,0,6.94,0,4.37,.21)
 cyl(p,glass,0,7.34,0,3.96,.72)
 cyl(p,white,0,7.83,0,4.12,.32)
 cyl(p,trim,0,8.09,0,3.74,.23)
 for(let s of [-1,1]){
 cyl(p,steel,s*2,9.57,0,.055,3.02)
 cyl(p,red,s*2,11.07,0,.083,.28)
 }
 const dish=group(p,0,9,0)
 cyl(p,steel,0,8.7,0,.239,1.5)
 dish.rotation.z=-.87
 part(dish,new T.SphereGeometry(1.63,24,10,0,Math.PI*2,Math.PI*.65,Math.PI*.35),white,0,.63,0,1,.55,1)
 rod(dish,steel,[0,0,0],[0,.83,0],.048)
 cyl(dish,black,0,.82,0,.131,.186)
 corridor(p,0,9.55,4.29,'z')
 cyl(p,dark,0,1.76,11.72,1.61,.2,'z')
 cyl(p,red,0,1.76,11.844,1.43,.069,'z')
 cyl(p,trim,0,1.76,11.9,1.28,.055,'z')
 box(p,black,0,1.76,11.94,.037,2.51,.01)
 for(let s of [-1,1])box(p,glass,.55*s,2,11.96,.56,.54,.028)
 for(let i=0;i<4;i++)box(p,steel,0,.4-i*.114,12.12+i*.38,2.32,.21,.52)
 batch(p)
}
function greenhouse(parent){
 const p=group(parent,layout.farm[0],0,layout.farm[1])
 box(p,steel,0,.36,0,10.26,.66,21)
 box(p,white,0,1.5,0,10.12,2.5,20.7)
 cyl(p,glass,0,1,0,5,20.63,'z')
 cyl(p,white,0,1,10.38,5,.23,'z')
 box(p,red,0,3.07,10.52,8.89,.4,.063)
 label(p,'CROPS    02',0,4.14,10.52,3.68)
 round(p,steel,0,1.39,10.6,3.31,2.81,.63,.25)
 box(p,dark,0,1.41,10.94,2.5,2.48,.1)
 for(let j=-5;j<=5;j++){
 const z=j*2.04
 const rib=new T.TorusGeometry(5.035,.128,8,32,Math.PI)
 part(p,rib,white,0,1,z)
 for(let s of [-1,1])box(p,trim,s*5.04,1.37,z,.28,2.72,.3)
 }
 for(let j=1;j<10;j++){
 let a=j*Math.PI/10
 box(p,j===5?white:steel,5*Math.cos(a),1+5*Math.sin(a),0,.13,j===5?1.06:.12,20.54).rotation.z=a
 }
 for(let x of [-3.95,3.95])box(p,lit,x,2.67,10.54,1,.075,.069)
 batch(p)
}
export function settlement(world,base){
 const colony=group(world,...base),outdoor=group(colony),built=group(outdoor),core=group(built),farm=group(built)
 hub(core);greenhouse(farm);vaults(built)
 for(let [x,z,w,d] of [[0,0,25,25],[-18,0,18,31],[19,0,22,15],[0,-22,77,44]])shade(built,x,.033,z,w,d)
 const links=group(built)
 corridor(links,-10.4,0,5.35,'x');corridor(links,10.15,0,4.82,'x')
 for(let i=0;i<2;i++){
 const z=6+i*.51
 pipe(links,i?steel:0x375e70,[[16,.43,4],[11,.43,z],[8,.43,z],[5,.43,z],[-5,.43,z],[-8,.43,z],[-14,.43,z]],.165)
 }
 for(let x=-3;x<=3;x++){
 for(let z of [14,15.7,17.4,19.1,20.8,22.5,24.2])box(links,0x97553a,1.87*x,.054,z,1.83,.09,1.66)
 }
 batch(links)
 const lander=group(outdoor);landing(lander)
 const dig=excavator(outdoor),solar=panels(outdoor),plant=processing(built)
 const foundation=group(outdoor)
 cyl(foundation,steel,0,.117,0,9.55,.27)
 for(let j=0;j<28;j++){
 const a=group(foundation);a.rotation.y=j*Math.PI/14
 box(a,trim,0,.39,8.42,1.8,.39,1.87)
 cyl(a,black,0,.63,8.37,.22,.38)
 }
 const trench=new T.PlaneGeometry(35,2.6,180,17)
 trench.rotateX(-Math.PI/2)
 const points=trench.attributes.position
 for(let k=0;k<points.count;k++){
 const x=points.getX(k),z=points.getZ(k)
 points.setY(k,(1-Math.abs(z)*.82)*(.24+noise(x*.64,z)*.45+random()*.19)-.05)
 }
 trench.computeVertexNormals()
 part(foundation,trench,soil,-4,.01,19)
 const clod=new T.DodecahedronGeometry(.15,0)
 for(let j=0;j<550;j++){
 const size=.03+random()**2
 part(foundation,clod,j%2?0x753d29:0xaf5b36,random()*35-21.5,.026,17.4+random()*3.3,size,size*.57,size*1.36)
 }
 for(let z of [20.63,23.37])for(let j=0;j<82;j++)box(foundation,0x783f2b,1+j*.226,.014,z,.159,.016,.574).rotation.y=.23
 batch(foundation)
 const rooms=interiors(colony)
 return {animate(t,i,view){
 colony.visible=i>0
 const inside=i===3||i===4
 outdoor.visible=!inside;rooms(i,view,t)
 core.visible=view!==1;farm.visible=view!==2
 if(i===0||inside)return
 plant(t,i===2||view===3);solar(t);dig(t)
 foundation.visible=i===1;built.visible=t>14
 built.position.y=-12*(1-T.MathUtils.smoothstep(t,14,20))
 }}
}
