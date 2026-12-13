import * as T from 'three'
import {layout} from './layout.js'
import {v} from './terrain.js'
import {group,part,ball,box,cyl,round,rod,pipe,batch,white,red,black,dark,steel,gold,label,lit,aqua,shade} from './forms.js'
const trim=0xb8b3a6
export function landing(parent){
 const p=group(parent,layout.lander[0],0,layout.lander[1])
 cyl(p,0x88452d,0,.03,0,9,.09)
 for(let k=0;k<12;k++){
 const a=group(p);a.rotation.y=k*Math.PI/6
 box(a,trim,0,.09,8,2.5,.016,.19)
 }
 cyl(p,black,0,2.65,0,2.63,1.6)
 cyl(p,white,0,6.6,0,2.8,6.6)
 for(let y of [3.32,3.63,6.8,9.75])cyl(p,steel,0,y,0,2.82,.08)
 cyl(p,red,0,8.85,0,2.817,.56)
 part(p,new T.CylinderGeometry(1.47,2.8,3,40),white,0,11.4,0)
 ball(p,white,0,12.87,0,1.47,.63,1.47)
 cyl(p,black,0,12.77,0,1.58,.23)
 label(p,'CARGO  02',0,7.86,2.82,2.6)
 for(let k=0;k<6;k++){
 const a=group(p);a.rotation.y=Math.PI/3*k+.52
 box(a,dark,0,5.07,2.799,.063,2.83,.08)
 round(a,trim,0,3.3,2.77,.7,1.82,.62,.22)
 rod(a,steel,[0,3.8,3],[0,.22,5.08],.165)
 rod(a,white,[0,3.86,3],[0,1.84,4.14],.226)
 for(const s of [-1,1])rod(a,black,[s*.96,1.95,2.03],[0,.37,5],.12)
 cyl(a,dark,0,.18,5,.62,.25)
 part(a,new T.CylinderGeometry(.34,.56,.92,24),steel,0,1.52,1.67)
 }
 round(p,black,0,5,2.704,2.41,2.65,.38)
 round(p,trim,0,5,2.81,2.21,2.37,.32)
 for(let k=0;k<9;k++)box(p,steel,0,4+k*.23,2.978,2.13,.025,.033)
 for(let k=0;k<3;k++){
 const a=group(parent,16+k*3.1,0,12)
 round(a,k===1?red:trim,0,1,0,2.7,2,3.05,.16)
 for(let x of [-1.21,0,1.21])box(a,black,x,1,0,.094,2.05,3.12)
 }
 batch(p)
}
export function excavator(parent){
 const p=group(parent),chassis=group(p),wheels=[]
 shade(p,0,.08,0,6.7,5.7)
 round(chassis,black,0,1.04,0,3.74,.83,2.54,.23)
 round(chassis,gold,0,1.56,0,3.41,.78,2.36,.18)
 cyl(chassis,steel,0,2,0,.85,.21)
 box(chassis,dark,1.32,1.98,0,.62,.11,1.84)
 for(let side of [-1,1]){
 for(let x of [-1.48,0,1.48]){
 const wheel=group(p,x,.695,side*1.37);wheels.push(wheel)
 cyl(chassis,black,x,.695,side*1.37,.697,.567,'z')
 cyl(chassis,steel,x,.695,side*1.66,.413,.05,'z')
 cyl(chassis,gold,x,.695,side*1.7,.26,.087,'z')
 for(let i=0;i<16;i++){
 const a=i*Math.PI/8
 box(wheel,dark,.693*Math.cos(a),.693*Math.sin(a),0,.069,.139,.59).rotation.z=a
 box(wheel,black,.333*Math.cos(a),.333*Math.sin(a),side*.321,.049,.038,.025).rotation.z=a
 }
 batch(wheel)
 }
 box(chassis,lit,-1.87,1.35,side*.85,.04,.18,.38)
 cyl(chassis,black,1.41,2.64,side*.82,.034,1.66)
 }
 round(chassis,white,1.41,3.46,0,.47,.4,1.99)
 for(let z of [-.84,0,.84])cyl(chassis,black,1.157,3.5,z,.136,.1,'x')
 label(chassis,'R - 04',.08,1.655,1.192,1.17)
 const arm=group(p,0,2.07,0),fore=group(arm,-2.39,1.34,0)
 for(let z of [-.48,.48]){
 rod(arm,gold,[0,0,z],[-2.39,1.34,z],.234)
 rod(arm,steel,[.31,.41,z],[-2.2,1.58,z],.074)
 rod(fore,gold,[0,0,z],[-1.75,-2.98,z],.176)
 rod(fore,black,[.16,.07,z],[-1.33,-2.63,z],.066)
 }
 cyl(arm,black,-2.39,1.34,0,.32,1.36,'z')
 round(fore,dark,-1.85,-3.06,0,1,.78,1.9,.16)
 box(fore,steel,-2.28,-3.42,0,.69,.093,1.98)
 batch(chassis);return t=>{
 p.position.set(15-1.15*Math.min(10,t-10),0,22)
 wheels.forEach(w=>w.rotation.z=(15-p.position.x)/.695)
 const a=(t-10)*2
 arm.rotation.z=-.21+.153*Math.cos(a);fore.rotation.z=.17*Math.sin(a)
 }
}
export function panels(parent){
 const field=group(parent,layout.array[0],0,layout.array[1]),rack=group(field)
 const surface=new T.MeshStandardMaterial({color:0x253655,roughness:.27,metalness:.26})
 for(let x=-2;x<=2;x++)for(let z=-3;z<=3;z++){
 const a=group(rack,x*8.6,0,z*6.4)
 for(let side of [-1,1]){
 cyl(a,steel,side*2.54,.93,0,.091,1.86)
 box(a,dark,side*2.54,.14,0,1,.28,1.13)
 }
 const frame=group(a,0,1.95,0);frame.rotation.x=.53
 box(frame,steel,0,0,0,8,.14,4.51)
 box(frame,surface,0,.079,0,7.91,.032,4.42)
 for(let i=-3;i<=3;i++)box(frame,trim,i, .1,0,.025,.015,4.5)
 for(let i=-1;i<=1;i++)box(frame,trim,0,.1,i*1.11,7.99,.015,.026)
 }
 batch(rack)
 for(let i=0;i<4;i++){
 round(field,white,layout.batteries[0]+i*2.83,1.05,layout.batteries[1],2.45,2.1,3,.15)
 for(let j=0;j<10;j++)box(field,dark,layout.batteries[0]+i*2.83,1.17+j*.064,25.5,1.8,.029,.028)
 }
 pipe(field,black,[[18,.18,24],[25,.18,20],[27,.18,11],[36,.18,7],[45,.18,7],[46,.18,0]],.19)
 return t=>{rack.scale.y=.14+.86*T.MathUtils.smoothstep(t,12,19)}
}
export function processing(parent){
 const p=group(parent,layout.plant[0],0,layout.plant[1]),cover=group(parent,layout.plant[0],0,layout.plant[1])
 shade(p,0,.43,0,15,8)
 for(let j=-6;j<=6;j++)box(p,dark,j,.422,0,.025,.012,8.93)
 round(p,steel,0,.18,0,14,.48,9,.14)
 box(p,black,0,3.28,-4.24,13.82,5.96,.32)
 for(let x of [-6.75,6.75]){
 box(p,trim,x,3.1,0,.34,6.1,8.64)
 for(let z=-4;z<=4;z+=2)box(p,white,x,3.02,z,.45,6,.24)
 }
 for(let x of [-4.95,-3.11,3.14,4.97]){
 const c=x<0?0x497488:0xba652d
 cyl(p,white,x,2.42,-.54,.81,3.29)
 for(let s of [-1,1])ball(p,trim,x,2.42+1.64*s,-.54,.81,.51,.81)
 cyl(p,c,x,3.14,-.54,.815,.48)
 for(let y of [1.14,3.84])cyl(p,steel,x,y,-.54,.836,.1)
 cyl(p,black,x,4.57,-.54,.21,.33)
 pipe(p,steel,[[x,4.59,-.54],[x,5.13,-.54],[x*.75,5.22,-.54],[Math.sign(x)*1.04,5.22,-.54],[Math.sign(x)*1.04,4.14,-.54]],.093)
 for(let side of [-1,1])cyl(p,dark,x+side*.44,.633,-.54,.137,.47)
 shade(p,x,.449,-.54,2.7,2.68)
 label(p,x<0?'O₂':'H₂O',x,2.47,.288,1.28)
 }
 round(p,steel,0,2.3,-.31,3.32,3.78,3.42,.13)
 for(let s of [-1,1]){
 rod(p,steel,[s*1.19,.55,1.5],[s*1.19,1.52,1.5],.106)
 for(let j=0;j<5;j++)box(p,trim,s*1.674,2.06+j*.26,-.27,.045,.067,2.67)
 for(let y of [1.39,3.79])cyl(p,steel,s*1.361,y,1.542,.059,.038,'z')
 }
 round(p,white,0,2.63,1.44,3,2.79,.19,.08)
 label(p,'ISRU   /   03',0,3.44,1.548,2.43)
 for(let j=0;j<12;j++)box(p,black,-1.137+j*.207,2.33,1.544,.106,1.13,.04)
 for(let i=0;i<4;i++)box(p,aqua,-1.08+i*.26,1.56,1.552,.18,.077,.04)
 const paths=[
 pipe(p,0x357187,[[-4.95,1.34,-.1],[-4.95,1.34,2],[-5.6,1.34,3.7],[-8,1.34,4.6],[-13,1.34,4.6]],.135),
 pipe(p,0xbf7941,[[10,.82,4],[8,.82,4.3],[5,.82,3],[4.97,.82,1],[4.97,.82,0]],.14)]
 const beads=[]
 for(const [k,path] of paths.entries())for(let j=0;j<5;j++)beads.push([ball(p,k?lit:aqua,0,0,0,.162,.162,.162),path,j])
 const drill=group(p,layout.drill[0],0,layout.drill[1])
 cyl(drill,dark,0,.4,0,1.66,.83)
 cyl(drill,steel,0,3.04,0,.32,6.17)
 for(let k=0;k<3;k++){
 const a=group(drill);a.rotation.y=k*2*Math.PI/3
 rod(a,red,[0,0,1.51],[0,7.44,.4],.116)
 for(let j=0;j<6;j++)rod(a,steel,[0,j+1,1.36-j*.15],[.96-j*.107,j+2,-.55+j*.057],.054)
 }
 cyl(drill,white,0,7.31,0,.79,.83)
 const piston=cyl(drill,gold,0,4,0,.581,1.53)
 round(cover,white,0,6.18,0,14.28,.55,9.1,.185)
 round(cover,trim,0,3.22,4.27,13.72,5.81,.28)
 box(cover,red,0,4.99,4.42,13.62,.41,.043)
 label(cover,'PROCESSING    03',0,3.43,4.43,5)
 for(let i=-3;i<=3;i++)box(cover,steel,i*1.99,6.47,0,.088,.151,8.89)
 batch(cover)
 return (t,cut)=>{
 cover.visible=!cut
 piston.position.y=3.99+1.67*Math.sin(t*1.61)
 for(const [b,path,j] of beads)b.position.copy(path.getPointAt((t*.18+j/5)%1))
 }
}
