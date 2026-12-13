import * as T from 'three'
import { v } from './terrain.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
const materials=new Map(), shapes=new Map()
export const white=0xeae1cf,red=0xd6501d,steel=0x697078,black=0x242831,gold=0xcb8628,dark=0x39383a
export function mat(id){
 if(id.isMaterial)return id
 if(!materials.has(id))materials.set(id,new T.MeshStandardMaterial({color:id,roughness:.72,metalness:id===steel?.5:.09}))
 return materials.get(id)
}
export function group(parent,x=0,y=0,z=0){
 const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
}
export function part(parent,g,c,x,y,z,w=1,h=1,d=1){
 const o=new T.Mesh(g,mat(c));o.position.set(x,y,z);o.scale.set(w,h,d)
 o.castShadow=o.receiveShadow=true;parent.add(o);return o
}
const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,24,16),tube=new T.CylinderGeometry(1,1,1,24)
export const box=(p,c,x,y,z,w,h,d)=>part(p,cube,c,x,y,z,w,h,d)
export const ball=(p,c,x,y,z,w,h,d)=>part(p,sphere,c,x,y,z,w,h,d)
export function round(p,c,x,y,z,w,h,d,r=.05){
 const key=[w,h,d,r].join()
 if(!shapes.has(key))shapes.set(key,new RoundedBoxGeometry(w,h,d,2,r))
 return part(p,shapes.get(key),c,x,y,z)
}
export function cyl(p,c,x,y,z,r,h,axis='y'){
 const o=part(p,tube,c,x,y,z,r,h,r)
 if(axis==='x')o.rotation.z=Math.PI/2
 if(axis==='z')o.rotation.x=Math.PI/2
 return o
}
export function rod(p,c,a,b,r){
 const u=v(...a),w=v(...b),mid=u.clone().lerp(w,.5)
 const o=cyl(p,c,...mid,r,u.distanceTo(w))
 o.quaternion.setFromUnitVectors(v(0,1,0),w.sub(u).normalize());return o
}
export function pipe(p,c,points,r){
 const path=new T.CatmullRomCurve3(points.map(a=>v(...a)))
 part(p,new T.TubeGeometry(path,32,r,8,false),c,0,0,0)
 return path
}
export function batch(parent){
 parent.updateWorldMatrix(true,true)
 const sets=new Map(),inv=parent.matrixWorld.clone().invert()
 parent.traverse(o=>{
 if(!o.isMesh||o.isInstancedMesh)return
 const key=o.geometry.uuid+o.material.uuid
 if(!sets.has(key))sets.set(key,[])
 sets.get(key).push(o)
 })
 for(const items of sets.values()){
 if(items.length<2)continue
 const first=items[0],multi=new T.InstancedMesh(first.geometry,first.material,items.length)
 multi.castShadow=multi.receiveShadow=true
 items.forEach((o,i)=>{multi.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));o.removeFromParent()})
 parent.add(multi)
 }
}
export const lit=new T.MeshBasicMaterial({color:0xfff2cb}),aqua=new T.MeshBasicMaterial({color:0xa2e6f1})
// Soft contact darkening beneath static footprints and fittings.
let occlusion
export function shade(parent,x,y,z,w,d){
 if(!occlusion){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128
 const ctx=canvas.getContext('2d'),fade=ctx.createRadialGradient(64,64,0,64,64,64)
 fade.addColorStop(0,'#1a0c08ba');fade.addColorStop(.56,'#190d0b80');fade.addColorStop(1,'#18090700')
 ctx.fillStyle=fade;ctx.fillRect(0,0,128,128)
 occlusion=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false})
 }
 const o=part(parent,new T.PlaneGeometry(w,d),occlusion,x,y,z)
 o.rotation.x=-Math.PI/2;o.castShadow=false
}
export function label(parent,text,x,y,z,width,color='#232529'){
 const el=document.createElement('canvas');el.width=512;el.height=128
 const ctx=el.getContext('2d');ctx.fillStyle=color;ctx.font='bold 96px Arial';ctx.textAlign='center'
 ctx.fillText(text,256,102,500)
 const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace
 return part(parent,new T.PlaneGeometry(width,width/4),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),x,y,z)
}

export function surveyor(scene){
 const p=group(scene,0,0,0);p.rotation.y=-.54
 const cloth=0xcac2b1,seam=0x827b70
 round(p,cloth,0,1.116,0,.49,.61,.36,.136)
 round(p,white,0,1.33,0,.56,.34,.42,.115)
 round(p,black,0,.926,0,.52,.113,.392,.06)
 for(let j=0;j<3;j++)cyl(p,[black,steel,white][j],0,1.49+j*.034,0,.236,.04)
 // Gold-coated visor under an insulated shell
 ball(p,white,0,1.713,0,.25,.25,.256)
 ball(p,black,0,1.704,-.071,.246,.229,.234)
 ball(p,new T.MeshStandardMaterial({color:0xc4863c,metalness:.56,roughness:.22}),0,1.705,-.094,.244,.208,.235)
 for(let a=-2;a<=2;a++)box(p,seam,a*.033,1.697,.252,.019,.008,.008)
 for(const side of [-1,1]){
 const leg=group(p,.143*side,.88,side*.048);leg.rotation.z=side*.107
 for(let i=0;i<2;i++){
 let y=-.205-i*.36
 round(leg,cloth,0,y,0,.242-i*.017,.42,.262,.102)
 for(let j=0;j<6;j++)ball(leg,j===4?seam:cloth,0,y+.094-j*.036,0,.118-i*.01,.061,.133).rotation.x=.13*Math.cos(j*3)
 }
 round(leg,black,0,-.438,0,.221,.163,.257,.055)
 round(leg,white,0,-.435,.097,.21,.145,.103,.031)
 round(leg,dark,0,-.764,-.035,.25,.199,.36,.064)
 round(leg,black,0,-.843,-.035,.254,.066,.38,.017)
 round(leg,white,side*.105,-.21,0,.088,.204,.179,.024)
 const arm=group(p,.307*side,1.389,0);arm.rotation.z=side*.178
 ball(arm,white,0,-.044,0,.144,.166,.163)
 for(let i=0;i<13;i++){
 let y=-.106-i*.038
 ball(arm,[1,2,8].includes(i)?red:i===6?seam:cloth,0,y,Math.min(0,(y+.33)*.43),.114-i*.001,.084,.127-i*.0015).rotation.x=.21+Math.sin(i*3.9)*.13
 }
 cyl(arm,black,0,-.599,-.125,.099,.088).rotation.x=.45
 ball(arm,cloth,0,-.697,-.17,.091,.127,.089).rotation.x=.45
 round(arm,black,0,-.754,-.186,.155,.112,.158,.051)
 round(arm,white,0,-.212,.115,.111,.119,.025,.009)
 for(let j=0;j<4;j++)box(arm,red,0,-.179-j*.018,.13,.091,.009,.003)
 box(arm,0x23365a,-.022,-.195,.133,.05,.045,.004)
 cyl(p,steel,.238*side,1.696,0,.083,.052,'x')
 cyl(p,white,.268*side,1.696,0,.066,.016,'x')
 round(p,black,.24*side,1.81,-.044,.084,.099,.138,.021)
 box(p,lit,.24*side,1.824,-.115,.063,.034,.007)
 pipe(p,black,[[.202*side,1.19,.281],[.295*side,1.088,.221],[.264*side,.922,.172],[.227*side,.964,.025]],.029)
 }
 round(p,black,0,1.256,.249,.468,.647,.268,.064)
 round(p,white,0,1.281,.292,.429,.596,.254,.049)
 round(p,seam,0,1.282,.416,.38,.523,.031,.025)
 round(p,white,0,1.357,.432,.368,.362,.036,.023)
 round(p,cloth,0,1.089,.432,.369,.146,.04,.02)
 box(p,red,0,1.475,.452,.356,.052,.006)
 label(p,'ARES   01',0,1.383,.453,.3)
 for(let j=0;j<8;j++)box(p,dark,-.124+j*.035,1.268,.452,.019,.072,.006)
 for(const side of [-1,1]){
 cyl(p,steel,side*.123,1.091,.458,.041,.029,'z')
 cyl(p,black,side*.123,1.091,.476,.026,.016,'z')
 }
 cyl(p,black,-.187,1.662,.286,.009,.272)
 cyl(p,seam,-.187,1.796,.286,.009,.056)
 batch(p);return p
}
