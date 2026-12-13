import * as T from "three"
export const v=(...a)=>new T.Vector3(...a)
let seed=3591
export function random(){ seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296 }
const grid=Float32Array.from({length:65536},random)
const fade=x=>x*x*(3-2*x)
const mix=(a,b,t)=>a+(b-a)*t
const sample=(x,y)=>grid[(x&255)+((y&255)<<8)]
export function noise(x,y){
 const i=Math.floor(x),j=Math.floor(y),u=fade(x-i)
 return mix(mix(sample(i,j),sample(i+1,j),u),mix(sample(i,j+1),sample(i+1,j+1),u),fade(y-j))
}
const step=(a,b,x)=>fade(Math.min(1,Math.max(0,(x-a)/(b-a))))
function fbm(x,y,n){
 let a=1,s=0
 for(let i=0;i<n;i++){
 s+=(noise(x,y)-.5)*a
 const u=x*1.68+y*1.24
 y=y*1.68-x*1.24;x=u;a*=.51
 }
 return s
}
export function height(x,z){
 const d=Math.hypot(x,(z+170)*.84)
 const p=Math.hypot(x,z)
 const rough=fbm(x*.11+23,z*.11+10,5)
 let plateau=step(2,41,-z+rough*5+Math.abs(x)*.42)
 let h=-18*plateau+step(1,12,p)*(.8*rough+3*fbm(x*.024+77,z*.024,5))+rough*.09
 h+=step(7,28,p)*5*noise(x*.036,z*.034)*step(72,15,p)
 h=mix(-18,h,step(78,125,d))
 if(d<96)return h
 const m=step(96,230,d)
 const side=step(26,140,Math.abs(x))
 const warp=fbm(x*.011+32,z*.011,4)
 const massif=fbm(x*.006+14+warp*.28,z*.007+warp*.23,7)
 const escarp=step(.02,.28,massif)
 const ridge=1-Math.abs(fbm(x*.012+massif*.64,z*.012,6))*1.5
 const scale=step(240,1250,d)
 const relief=(.14+massif*.65+ridge*.21+escarp*.25)*(11+side*31+scale*106)
 return h+m*relief*step(18,105,p)+scale*61*fbm(x*.002,z*.002,5)
}
function makeDust(){
 const s=1024,bytes=new Uint8Array(s*s*4)
 for(let i=0;i<s*s;i++){
 let x=i%s,y=i>>10,a=1,total=0
 for(let k=4;k<=256;k*=2){total+=a*(noise(x/k,y/k)-.5);a*=.79}
 bytes[4*i]=Math.min(255,Math.max(0,128+total*86))
 bytes[4*i+1]=random()*255
 bytes[4*i+2]=128+115*(noise(x/4,y/4)-.5)
 bytes[4*i+3]=255
 }
 const map=new T.DataTexture(bytes,s,s);map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true;map.minFilter=T.LinearMipMapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true
 return map
}
export function landscape(scene){
 const dust=makeDust(),sun=v(.118,.147,-1).normalize(),clock={value:0}
 const sky=new T.Mesh(new T.SphereGeometry(3300,48,24),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{sun:{value:sun},dust:{value:dust},clock},
 vertexShader:`varying vec3 dir;
 void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
 fragmentShader:`uniform vec3 sun;uniform sampler2D dust;uniform float clock; varying vec3 dir;
 void main(){
 vec3 d=normalize(dir);float r=length(sun-d);
 vec2 uv=d.xy*vec2(.32,.78)+vec2(clock*.0008,d.z*.2);
 float cloud=texture2D(dust,uv).r*.6+texture2D(dust,uv*2.9).r*.4;
 float up=clamp(d.y*1.96+(cloud-.5)*.18,0.,1.);
 vec3 color=mix(vec3(1.,.675,.435),vec3(.32,.225,.234),pow(up,.69));
 color+=vec3(.34,.27,.18)*exp(-3.8*r)+vec3(.25,.27,.24)*exp(-16.*r);
 color+=vec3(.25,.25,.21)*exp(-48.*r)+vec3(.36)*smoothstep(.019,.016,r);
 color+=(cloud-.5)*.052;
 gl_FragColor=vec4(color,1.);
 }`
 }))
 sky.frustumCulled=false;scene.add(sky)
 const N=420,verts=[],idx=[],colors=[]
 const expand=(q,mid,far)=>Math.sign(q)*(Math.abs(q)*mid+Math.pow(Math.abs(q),4)*far)
 for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){
 const x=expand((j+random()*.12)/N*2-1,24,1980)
 const z=expand((i+random()*.12)/N*2-1,29,1980)
 const y=height(x,z)
 verts.push(x,y,z)
 let scale=1.2+Math.hypot(x,z)*.019
 let curvature=(2*y-height(x+scale,z)-height(x-scale,z)) / scale
 const c=Math.max(.34,Math.min(1.45,.9+.31*curvature+.32*fbm(x*.084,z*.084,4)))
 colors.push(c,c,c)
 let a=j+i*(N+1)
 if(i<N&&j<N)idx.push(a,a+N+1,a+1,a+1,a+N+1,a+N+2)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.setIndex(idx);geometry.computeVertexNormals()
 const soil=new T.MeshStandardMaterial({color:0xae5533,roughness:1,vertexColors:true})
 soil.onBeforeCompile=s=>{
 s.uniforms.dust={value:dust};s.uniforms.clock=clock
 s.vertexShader='varying vec3 ground;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nground=position;')
 s.fragmentShader='uniform sampler2D dust;uniform float clock; varying vec3 ground;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 u=ground.xz+ground.y*.32;
 vec3 grit=texture2D(dust,u*.28).rgb;
 float patches=texture2D(dust,u*.012).r;
 float dunes=texture2D(dust,u*.0023).r;
 float strata=texture2D(dust,vec2(u.x*.0007,ground.y*.013)).r;
 float valley=smoothstep(.23,.65,patches*.5+dunes*.5);
 diffuseColor.rgb*=mix(vec3(.38,.29,.26),vec3(1.39,1.46,1.6),valley);
 diffuseColor.rgb*=max(.22,(.38+grit.r*.73+grit.g*.5)*(.4+strata*.76+grit.b*.44));
 `).replace('#include <fog_fragment>',`
 float dist=length(ground-cameraPosition);
 float mist=texture2D(dust,ground.xz*.0013+vec2(clock*.001,0.)).r;
 float haze=1.-exp(-dist*(.00127+.0013*mist));
 vec3 fogTint=mix(vec3(.91,.475,.28),vec3(1.,.739,.518),smoothstep(90.,850.,dist));
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogTint,haze);
 `)
 }
 // Cull distant blocks independently for both the camera and shadow frusta.
 const mesh=new T.Group();scene.add(mesh)
 for(let row=0;row<N;row+=70)for(let col=0;col<N;col+=70){
 const sub=new T.BufferGeometry(),indices=[]
 for(let j=row;j<row+70;j++){
 const start=(j*N+col)*6
 indices.push(...idx.slice(start,start+70*6))
 }
 sub.setIndex(indices)
 for(const k of ['position','normal','color'])sub.setAttribute(k,geometry.attributes[k])
 const bounds=new T.Box3(),pt=v()
 for(const index of indices)bounds.expandByPoint(pt.fromBufferAttribute(sub.attributes.position,index))
 sub.boundingSphere=bounds.getBoundingSphere(new T.Sphere())
 const chunk=new T.Mesh(sub,soil)
 chunk.receiveShadow=chunk.castShadow=true;mesh.add(chunk)
 }
 // Clustered basalt fragments and larger, wind-scoured slabs.
 const stoneMat=new T.MeshStandardMaterial({roughness:1,flatShading:true})
 const groups=[]
 for(let k=0;k<5;k++){
 const g=new T.DodecahedronGeometry(1,k<4?0:1),p=g.attributes.position
 for(let i=0;i<p.count;i++){
 const x=p.getX(i),y=p.getY(i),z=p.getZ(i),s=.76+noise(7*x+z,y*4+k)*.46
 p.setXYZ(i,(x+.26*y)*s,Math.max(-.58,Math.min(.6,y))*s,z*s)
 }
 g.computeVertexNormals()
 const near=new T.InstancedMesh(g,stoneMat,1451),far=new T.InstancedMesh(g,stoneMat,499)
 near.castShadow=near.receiveShadow=true
 near.userData.foreground=true
 const aux=new T.Object3D()
 for(let i=0;i<1950;i++){
 const rocks=i>1450?far:near,slot=i>1450?i-1451:i
 let x,z,size
 do{
 let r=.5+Math.pow(random(),2.8)*81,theta=random()*Math.PI*2
 x=r*Math.cos(theta);z=r*Math.sin(theta)
 if(i>1450){x=(random()-.5)*280;z=-60-random()*230}
 size=.009+Math.pow(random(),6)*(.21+Math.min(1,r/14)*.63)*(.26+1.6*noise(x*.49,z*.37))
 if(i>1450)size*=1.8
 }while((Math.hypot(x,z)<1.4&&size>.064)||(Math.abs(x)<73&&Math.abs(z+170)<52))
 aux.position.set(x,height(x,z)-.075*size,z)
 size*=.62
 aux.scale.set(size*(.9+random()),size*(.44+random()*.69),size)
 aux.rotation.set(random()*.45,random()*6,.3-random()*.6)
 aux.updateMatrix();rocks.setMatrixAt(slot,aux.matrix)
 rocks.setColorAt(slot,new T.Color().setHSL(.043+random()*.019,.2+random()*.33,.1+random()*.31,T.SRGBColorSpace))
 }
 scene.add(near,far);groups.push(near,far)
 }
 // Translucent sheets of fine sand in the valleys.
 const clouds=new T.BufferGeometry(),positions=[],uvs=[],indices=[]
 for(let i=0;i<62;i++){
 const x=(random()-.5)*520,z=-40-random()*480,y=height(x,z)+3
 const w=40+random()*85,h=5+random()*13
 positions.push(x-w,y-h,z,x+w,y-h,z,x+w,y+h,z,x-w,y+h,z)
 uvs.push(0,0,1,0,1,1,0,1)
 let a=i*4;indices.push(a,a+1,a+2,a+2,a+3,a)
 }
 clouds.setAttribute('position',new T.Float32BufferAttribute(positions,3));clouds.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));clouds.setIndex(indices)
 scene.add(new T.Mesh(clouds,new T.ShaderMaterial({
 uniforms:{clock,dust:{value:dust}},transparent:true,depthWrite:false,side:T.DoubleSide,
 vertexShader:`uniform float clock;varying vec2 coord;varying float depth;
 void main(){coord=uv;vec4 p=modelViewMatrix*vec4(position+vec3(1.1*clock,0.,0.),1.);depth=-p.z;gl_Position=projectionMatrix*p;}`,
 fragmentShader:`uniform float clock;uniform sampler2D dust;varying vec2 coord;varying float depth;
 void main(){float q=texture2D(dust,coord*vec2(.53,.12)+clock*.002).r;
 float mask=max(0.,1.-length(coord*2.-1.));gl_FragColor=vec4(1.,.67,.43,q*mask*mask*.52*smoothstep(20.,130.,depth));}`
 })))
 return {sun,clock,mesh,groups,sky}
}
