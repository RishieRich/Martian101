import * as T from 'three'
import {layout} from './layout.js'
import {group,box,ball,round,cyl,part,rod,shade,label,batch,black,steel,white,red,lit,aqua} from './forms.js'
import {random} from './terrain.js'
const trim=0xb5b8b2,oak=0xad7250,ceramic=0xe6e7df
const screen=new T.MeshBasicMaterial({color:0x253d4a})
const glow=new T.MeshBasicMaterial({color:0xffdf91})
const leafShape=new T.PlaneGeometry(1,1,4,6),pos=leafShape.attributes.position
for(let i=0;i<pos.count;i++){
 const t=pos.getY(i)+.5,x=pos.getX(i)
 pos.setXYZ(i,x*Math.pow(Math.sin(Math.PI*t),.6),t*.71-.43*t*t+Math.abs(x)*.148,t*t*.62)
}
leafShape.computeVertexNormals()
const greens=[0x568b31,0x357337,0x74a337,0x89ad39,0x335826,0x5f9832].map(color=>new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.63,color}))
function leaves(p,x,y,z,r,n=8){
 for(let i=0;i<n;i++){
 const s=r*(.55+random()*.68)
 const leaf=part(p,leafShape,greens[Math.floor(random()*6)],x,y,z,s*.46,s,s)
 leaf.rotation.order='YXZ'
 leaf.rotation.y=2.4*i+random()*.65;leaf.rotation.x=-1.27+i/n*1.46
 }
}
function ring(p,c,y,r,t){
 const o=part(p,new T.TorusGeometry(r,t,8,64),c,0,y,0)
 o.rotation.x=Math.PI*.5
}
function terminal(p,x,y,z,w,h){
 round(p,black,x,y,z,w+.08,h+.08,.116,.052)
 box(p,screen,x,y,z+.059,w,h,.014)
 for(let j=0;j<4;j++){
 box(p,j?lit:aqua,x-w*.25,y+.33*h-j*h*.115,z+.069,w*(j===0?.38:.31),h*.027,.012)
 }
 for(let j=0;j<13;j++){
 const high=(.11+random()*.52)*h
 box(p,j<9?aqua:glow,x+w*(.018+j*.033),y-h*.33+high/2,z+.07,w*.021,high,.012)
 }
}
function doorway(p,x,z,name){
 const frame=group(p,x,0,z)
 round(frame,steel,0,1.61,0,3.3,3.26,.38,.18)
 round(frame,black,0,1.47,.18,2.78,2.97,.28,.14)
 round(frame,trim,0,1.418,.32,2.55,2.818,.079,.041)
 for(const s of [-1,1]){
 round(frame,black,s*.59,1.73,.388,.71,.81,.089,.04)
 round(frame,screen,s*.59,1.73,.437,.6,.68,.061,.03)
 box(frame,lit,s*1.49,1.59,.217,.061,2.75,.031)
 }
 box(frame,steel,0,1.43,.372,.032,2.83,.026)
 box(frame,red,0,.59,.38,2.55,.134,.036)
 label(frame,name,0,3.035,.21,1.61,'#fff')
}
function farmRoom(p){
 const skin=group(p)
 box(p,steel,0,.03,0,9.96,.19,20.5)
 for(let j=-10;j<=10;j++)box(p,trim,0,.129,j,2.32,.063,.986)
 for(let j of [-1,1]){
 box(p,black,j*1.15,.17,0,.19,.05,20.5)
 box(p,glow,j*1.15,.197,0,.034,.01,20.5)
 }
 const arch=new T.CylinderGeometry(5,5,20.5,48,1,true,Math.PI/2,Math.PI)
 const shell=part(skin,arch,new T.MeshStandardMaterial({color:0x959f9d,side:T.DoubleSide}),0,.09,0)
 shell.rotation.x=Math.PI/2
 for(let z of [-10.19,10.19])cyl(z>0?skin:p,ceramic,0,0,z,4.98,.28,'z')
 for(let s of [-1,1]){
 box(skin,trim,3.42*s,2.08,0,.077,3.8,19.84)
 for(let j=-9;j<=9;j++)box(skin,lit,3.34*s,2,j,.083,3.81,.063)
 }
 doorway(p,0,-10,'WATER    /    04')
 const rib=new T.TorusGeometry(4.88,.121,8,40,Math.PI)
 for(let j=-5;j<=5;j++){
 part(p,rib,ceramic,0,0,j*1.98)
 box(p,steel,0,4.37,j*1.97,3.77,.13,.12)
 }
 for(let s of [-1,1]){
 cyl(p,steel,s*.47,4.53,0,.231,20,'z')
 box(p,black,s*1.11,4.408,0,.33,.136,20)
 box(p,lit,s*1.11,4.332,0,.25,.018,20)
 for(let k=0;k<3;k++){
 const y=.62+k*1.115
 box(p,steel,s*2.56,y-.16,0,2.47,.26,17.63)
 box(p,black,s*2.56,y-.021,0,2.44,.071,17.59)
 box(p,white,s*1.345,y-.096,0,.135,.267,17.59)
 box(p,lit,s*1.511,y+.854,0,.48,.04,17.55)
 box(p,lit,s*2.89,y+.854,0,.36,.04,17.55)
 box(p,trim,s*2.56,y+.918,0,2.47,.093,17.63)
 cyl(p,0x357689,s*1.183,y-.13,0,.051,17.58,'z')
 for(let j=-19;j<=19;j++)for(let row=0;row<3;row++){
 const z=j*.45+random()*.07
 leaves(p,s*(1.55+row*.64),y,z,.45+random()*.24)
 if(k===1&&j%4===1)for(let i=0;i<3;i++)ball(p,i===1?0xe39f39:red,s*1.48,y+.19+i*.063,z+random()*.13,.074,.079,.073)
 }
 }
 for(let j=-4;j<=4;j++){
 const z=j*2.15
 box(p,ceramic,1.308*s,2.022,z,.106,3.97,.136)
 for(let k=0;k<3;k++){
 box(p,steel,s*1.173,.49+k*1.115,z,.139,.152,.1)
 box(p,aqua,s*1.098,.49+k*1.115,z,.021,.049,.032)
 }
 }
 for(let j of [-7.27,-.77,5.7]){
 const a=group(p,1.134*s,1.919,j);a.rotation.y=-.94*s
 box(p,steel,1.226*s,1.904,j,.264,.118,.13)
 terminal(a,0,0,0,.52,.343)
 }
 }
 skin.removeFromParent();batch(p);p.add(skin)
 const water=[]
 for(let s of [-1,1])for(let i=0;i<8;i++)water.push([cyl(p,aqua,s*1.183,1.605,0,.058,.136,'z'),i,s])
 return (t,cut)=>{skin.visible=!cut;water.forEach(([b,i,s])=>b.position.z=s*((t*1.32+i*2.18)%17.44-8.72))}
}
function resident(p,x,z,angle,color,skin,hair,scale){
 const a=group(p,x,.17,z);a.rotation.y=angle;a.scale.setScalar(scale)
 shade(a,0,.014,0,1.22,1.38)
 const body=new T.LatheGeometry([[.13,.84],[.192,.9],[.159,1.06],[.196,1.29],[.214,1.36],[.177,1.41],[.088,1.455]].map(q=>new T.Vector2(...q)),18)
 part(a,body,color,0,0,0,1,1,.69)
 cyl(a,skin,0,1.458,0,.067,.116)
 ball(a,skin,0,1.591,-.018,.102,.141,.117)
 ball(a,hair,0,1.633,.009,.109,.118,.121)
 ball(a,hair,0,1.585,.057,.092,.09,.074)
 if(scale<1)ball(a,hair,0,1.641,.123,.069,.069,.069)
 ball(a,black,0,.878,0,.188,.119,.123)
 for(let s of [-1,1]){
 ball(a,skin,s*.099,1.59,0,.018,.031,.022)
 const knee=[s*.105,.474,s*.06-.018],ankle=[s*.132,.096,s*.116]
 rod(a,black,[s*.089,.87,0],knee,.093)
 ball(a,black,...knee,.092,.098,.094)
 rod(a,black,knee,ankle,.073)
 round(a,0x39332e,s*.132,.064,s*.116-.044,.157,.128,.271,.054)
 const elbow=[s*.258,1.094,-.091]
 ball(a,color,s*.199,1.344,0,.078,.084,.091)
 rod(a,color,[s*.199,1.344,0],elbow,.077)
 ball(a,color,...elbow,.074,.077,.076)
 rod(a,color,elbow,[s*.19,1.1,-.303],.063)
 ball(a,skin,s*.183,1.117,-.36,.051,.052,.095)
 }
 box(a,white,0,1.307,.138,.175,.029,.009)
}
function commons(p){
 const skin=group(p)
 cyl(p,0x645344,0,.04,0,8.06,.249)
 for(let j=-23;j<=23;j++)box(p,oak,j*.333,.16,0,.322,.013,Math.sqrt(64-(j*.333)**2)*2)
 for(let j=0;j<24;j++){
 const a=group(j>=6&&j<=17?skin:p);a.rotation.y=j*Math.PI/12
 box(a,trim,0,2.4,-7.82,2.12,4.72,.17)
 round(a,white,0,2.4,-7.67,1.98,4.53,.202,.087)
 box(a,steel,1,2.41,-7.61,.061,4.36,.17)
 box(a,lit,.968,2.41,-7.503,.042,3.73,.021)
 box(a,oak,0,.756,-7.522,2.027,1.34,.12)
 rod(a,trim,[0,4.53,-7.6],[0,5.57,-3.58],.126)
 if(j%6===0)doorway(a,0,-7.38,['HAB    /    01','CROPS    02','AIRLOCK','LAB    03'][j/6])
 else if(j<5||j>19){
 if(j%2===0)terminal(a,0,2.059,-7.39,1.69,1.16)
 else for(let k=0;k<3;k++){
 box(a,steel,0,1.24+k*.55,-7.21,1.87,.091,.61)
 for(let l=-2;l<=2;l++)round(a,l%2?white:0xa16c44,l*.339,1.465+k*.55,-7.26,.313,.363,.269,.03)
 }
 }
 }
 cyl(skin,steel,0,5.79,0,8.22,.22)
 cyl(skin,steel,0,5.18,0,8.16,1.12)
 cyl(skin,trim,0,4.69,0,7.67,.18)
 for(let r of [1.46,3.26,5.41,6.96]){
 ring(skin,steel,4.48,r,.194);ring(skin,lit,4.344,r,.096)
 }
 for(let s of [-1,1]){
 const station=group(p,3.56*s,0,-4.59);station.rotation.y=-s*.622
 shade(station,0,.011+.17,0,5.4,2.71)
 round(station,trim,0,.64,0,3.22,.97,.826,.085)
 round(station,white,0,1.14,0,3.44,.109,1.14,.048)
 for(let j of [-1,1]){
 cyl(station,steel,j*.779,1.432,-.22,.057,.52)
 terminal(station,j*.779,1.707,-.24,1.24,.697)
 box(station,black,j*.779,1.218,.28,.69,.04,.224)
 }
 resident(station,s*.78,.91,-.084,s===1?0x456477:0xb55330,s===1?0x916140:0xd5956d,0x29201d,s===1?1.06:.96)
 }
 const garden=group(p,0,0,-.74)
 shade(garden,0,.177,0,6.64,6.64)
 cyl(garden,steel,0,.382,0,2.21,.437)
 cyl(garden,oak,0,.596,0,2.32,.12)
 cyl(garden,ceramic,0,.706,0,1.842,.47)
 cyl(garden,0x362c25,0,.951,0,1.746,.031)
 ring(garden,glow,.301,2.215,.02)
 for(let j=0;j<48;j++){
 const a=j*2.4,r=1.53*Math.sqrt(random())
 leaves(garden,Math.cos(a)*r,.93,Math.sin(a)*r,.59)
 }
 for(let j=0;j<9;j++){
 const a=j*2.4,b=[Math.sin(a)*.31,1.77,Math.cos(a)*.28]
 rod(garden,0x69422f,[0,.93,0],b,.052)
 for(let k=0;k<4;k++){
 let q=[Math.sin(a)*(.69+random()*.52),2+random()*1.45,Math.cos(a)*(.63+random()*.51)]
 rod(garden,0x69422f,b,q,.026)
 leaves(garden,...q,.55,13)
 }
 }
 skin.removeFromParent();batch(p);batch(skin);p.add(skin)
 return skin
}
export function interiors(colony){
 const farm=group(colony,layout.farm[0],0,layout.farm[1]),hub=group(colony)
 const water=farmRoom(farm),skin=commons(hub)
 const fixtures=[]
 for(let i=0;i<3;i++){
 const light=new T.PointLight(0xfff4db,0,12,1.8);colony.add(light);fixtures.push(light)
 }
 return (i,view,t)=>{
 farm.visible=i===3||view===2;hub.visible=i===4||view===1
 skin.visible=view!==1
 if(farm.visible)water(t,view===2)
 fixtures.forEach((light,j)=>{
 const ag=farm.visible
 light.position.set(ag?-18:j*4-4,ag?3.26:3.96,ag?j*6-6:j===1?2:-3)
 light.intensity=ag?14:hub.visible?21:i===2&&j===0?34:0
 if(i===2&&j===0)light.position.set(19,5.89,4)
 })
 }
}
