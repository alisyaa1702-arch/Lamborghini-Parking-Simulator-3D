import {parkedFleet} from './parked.js'
import * as T from 'three'
import {assetUrl} from './mable-assets.js'
import media from './media.js'
import {label} from './car.js'
export const garages=[[-48,-12],[48,-108]]
export function ground(x,z){
 for(let [a,b] of garages)if(Math.abs(x-a)<35 && z<b&&z>b-72)return Math.max(-5,(z-b)*.18)
 return 0
}
export async function city(scene,vehicles){
 const loader=new T.TextureLoader().setCrossOrigin('anonymous')
 const [tar,glass,retail]=await Promise.all(['asphalt','tower','shop'].map(async id=>{
 let m=await loader.loadAsync(assetUrl(media[id]));m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=8;m.colorSpace=T.SRGBColorSpace;return m}))
 function surface(map,roughness=.85,metalness=.02){return new T.MeshStandardMaterial({map,roughness,metalness})}
 let asphalt=surface(tar),facade=surface(glass,.235,.38),shops=surface(retail,.28,.12),plain=surface(null),lit=new T.MeshBasicMaterial(),solid=[],groups=new Map(),cube=new T.BoxGeometry(),pole=new T.CylinderGeometry(.5,.62,1,9)
 let dummy=new T.Object3D(),cache=new Map()
 function put(x,y,z,w,h,d,color,m=plain,g=cube,ry=0,rx=0,rz=0){
  let key=(y>4&&y<4.9&&w>10?"awning":"")+m.id+'-'+g.id
  if(!groups.has(key))groups.set(key,{m,g,items:[],awning:key.startsWith("awning")})
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix()
  groups.get(key).items.push([dummy.matrix.clone(),new T.Color(color)])
 }
 function wall(x,z,w,d,y=0,h=5){solid.push({x,z,w:w/2,d:d/2,y,h})}
 function tex(x,y,z,w,h,d,color,m,scale){
 let key=[w,h,d,scale].join()
 if(!cache.has(key)){
 let g=cube.clone(),uv=g.attributes.uv
 for(let i=0;i<24;i++)uv.setXY(i,uv.getX(i)*(i<8?d:w)/scale,uv.getY(i)*(i>=8&&i<16?d:h)/scale)
 cache.set(key,g)}
 put(x,y,z,w,h,d,color,m,cache.get(key))
 }
 const signs={}
 function sign(str,x,y,z,w,h,ang=0){
 signs[str]??=label(str,'#ffeaad','#14202b',Math.round(w/h))
 put(x,y,z,w,h,.07,0xffffff,signs[str],cube,ang)
 }
 const trim=0xc69754,stone=0xd4ccbe,ink=0x26323b,paint=0xf8f5e6
 function road(x,z,w,d){tex(x,-.1,z,w,.2,d,0xd7d9df,asphalt,7)}
 const verts=[]
 for(let n=0;n<15;n++){
 let a=n*2.4,r=2.4+.65*Math.sin(5*n)
 function leaf(t,s){
 let b=.43*Math.sin(t*Math.PI)*s,p=r*t
 return [p*Math.cos(a)-b*Math.sin(a),t*(n%4*.56-1.3)+Math.sin(t*Math.PI)*1.05-Math.abs(b)*.58,p*Math.sin(a)+b*Math.cos(a)]
 }
 for(let k=0;k<9;k++)for(let s of [-1,1]){
 let t=k/9,l=(k+1)/9
 verts.push(...leaf(t,0),...leaf(l,0),...leaf(l,s),...leaf(t,0),...leaf(l,s),...leaf(t,s))
 }}
 const fronds=new T.BufferGeometry();fronds.setAttribute('position',new T.Float32BufferAttribute(verts,3));fronds.computeVertexNormals()
 let leaves=surface();leaves.side=T.DoubleSide
 function palm(x,z,h){
 wall(x,z,1.75,1.75)
 put(x,.28,z,1.75,.56,1.75,stone);put(x,.585,z,1.62,.08,1.62,0x414c25)
 put(x,h/2,z,.31,h,.31,0x805537,plain,pole)
 put(x,h,z,1,1,1,0x43853c,leaves,fronds,h)
 put(x,h-.09,z,.78,.84,.78,0x749c32,leaves,fronds,h+.8)
 }
 const fixtures=[]
 function street(x,z,s,traffic){
 fixtures.push({x:x-s*1.7,z})
 wall(x,z,.32,.32)
 put(x,3,z,.137,6,.137,ink,plain,pole)
 put(x-s*.91,6,z,2.05,.13,.18,ink)
 put(x-s*1.7,5.92,z,.85,.095,.32,0xffefd5,lit)
 if(traffic){
 put(x,3.82,z,.52,1.5,.49,ink)
 for(let i=0;i<3;i++)put(x,4.28-i*.46,z,.32,.32,.53,i===2?0x22ff9a:0x471a18,i===2?lit:plain,pole,0,Math.PI/2)
 }}
 function building(x,z,w,d,h,i,name){
 wall(x,z,w,d,0,h+10)
 tex(x,2.55,z,w,5.1,d,0xffffff,shops,5.1)
 put(x,5.68,z,w+.52,1.16,d+.52,ink)
 put(x,6.32,z,w+.75,.16,d+.75,trim)
 put(x,6.15,z,w+.65,.055,d+.65,0xffe2ac,lit)
 if(name){
 sign(name,x-w/2-.33,5.68,z,13,1.05,-Math.PI/2)
 sign(name,x,5.68,z+d/2+.33,13,1.05)
 }
 let c=[0xc9d7df,0xffedcd,0x89a9b9,0xfaffff][i%4]
 tex(x,6.4+h/2,z,w,h,d,c,facade,15)
 for(let s of [-1,1])for(let t of [-1,1])put(x+s*w/2,h/2+3.2,z+t*d/2,.52,h+6.4,.52,i%2?stone:ink)
 for(let y=7;y<h+6;y+=i%3?15:4.5)put(x,y,z,w+.43,.28,d+.43,i%2?stone:ink)
 put(x,6.48+h,z,w+.64,.32,d+.64,stone)
 put(x,h+7.9,z,w*.7,2.6,d*.66,ink)
 }
 const parked=parkedFleet((await vehicles).parked,scene,wall)
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
 let X=i*96,Z=j*96
 road(X,Z,24,24)
 if(j<2)road(X,Z+48,24,72)
 if(i<2)road(X+48,Z,72,24)
 for(let s of [-1,1]){
 for(let a=0;a<2;a++){
 if(a?i===2:j===2)continue
 function stripe(x,z,w,d,col=paint){put(X+(a?z:x),.009,Z+(a?x:z),a?d:w,.016,a?w:d,col)}
 stripe(s*.15,48,.1,72,0xffbc43)
 stripe(s*9.7,48,.13,72)
 for(let k=16;k<84;k+=6)stripe(s*4.9,k,.14,3)
 for(let k=-8;k<=8;k+=1.6)stripe(k,s>0?12:84,.76,3.1)
 }}
 if(i===2||j===2)continue
 let x=X+48,z=Z+48
 if(garages.some(([gx,gz])=>gx===x&&gz===z+36))continue
 road(x,z,72,72)
 let plaza=i===0&&j===-1||i===-1&&j===0
 let edge=plaza?29:15,sz=81-edge,m=X+edge+sz/2
 put(m,.095,z,sz+6,.19,72,stone);wall(m,z,sz+6,72,0,.19)
 for(let k=-32;k<=32;k+=4)put(X+edge-1.5,.195,z+k,3,.008,.033,0x938c81)
 let id=(i+2)*4+j+2
 building(m,z-16,sz,32,24+id*17%70,id,plaza?'A U R A   •   H O T E L':'N O V A   T O W E R')
 building(m,z+17,sz,30,plaza?16:15+id*11%56,id+1,'G A L L E R I A')
 for(let k=-27;k<=27;k+=13.5){
 palm(X+edge-1.55,z+k,6+Math.cos(k)*1.2)
 palm(X+82.45,z+k,6.7)
 }
 for(let k of [-34,34]){
 street(X+edge-1.7,z+k,1,true);street(X+82.8,z+k,-1,false)
 }
 if(plaza){
 for(let k=-28;k<=28;k+=3.5)put(X+22,.018,z+k,6.6,.022,.098,paint)
 for(let [slot,k] of [-26.25,-19.25,-8.75,8.75,12.25,22.75].entries()){
  const type=(slot+(i===0?0:1))%2
  parked.place(type,X+22,0,z+k,(slot===5||slot===2?-1:1)*Math.PI/2,slot)
 }
 put(X+18.2,4.67,z-5,22,.31,12,ink)
 put(X+18.2,4.47,z-5,22,.1,12,trim)
 for(let k of [-10,0]){put(X+8,2.19,z+k,.59,4.41,.59,stone);wall(X+8,z+k,.59,.59,0,4.4)}
 for(let k=-10;k<=0;k+=2)put(X+17,4.402,z+k,16,.04,.102,0xfff1c6,lit)
 for(let k of [-12,2])put(X+13.5,.018,z+k,3.8,.024,.11,paint)
 for(let s of [-1,1])put(X+13.5+s*1.9,.018,z-5,.1,.024,14,paint)
 }
 }
 for(let [x,b] of garages){
 for(let s of [-1,1]){
 road(x+s*21,b-14,30,28)
 building(x+s*21,b-15,26,24,s>0?46:27,3,'A R C A D E')
 }
 let a=Math.atan(.18)
 put(x,-2.6,b-13.89,12,.2,28.23,0x757a80,plain,cube,0,-a)
 for(let s of [-1,1]){
 put(x+s*5.2,-2.47,b-13.89,.16,.04,28.23,0xffbc44,plain,cube,0,-a)
 put(x+s*5.95,-2,b-14,.36,5.6,28,stone);wall(x+s*5.95,b-14,.36,28,-5,6)
 }
 put(x,3.57,b-1,12.5,1.1,.6,ink)
 sign('P    ↓    B1',x,3.58,b-.65,7,1)
 for(let s of [-1,1])put(x+s*5.94,1.81,b-1,.38,3.62,.47,ink)
 put(x,-5.1,b-50,72,.2,44,0x888f98)
 put(x,-.36,b-50,72,.72,44,ink)
 building(x,b-50,69,41,36,1,'S T E R L I N G')
 function barrier(u,v,w,d){wall(x+u,b-v,w,d,-5,5);put(x+u,-2.5,b-v,w,5,d,stone);put(x+u,-3.5,b-v,w+.06,.52,d+.06,0xf6a919)}
 barrier(0,72,72,.4)
 for(let s of [-1,1]){barrier(35.8*s,50,.4,44);barrier(21*s,28,30,.35)}
 for(let k=-28;k<=28;k+=7){
 for(let l of [36,55,68]){
 put(x+k,-.87,b-l,4,.11,.39,0xfff4e3,lit)
 if(k%14===0&&k!==0)barrier(k,l,.88,.88)
 }
 for(let p of [-1.75,1.75])put(x+k+p,-4.982,b-66, .1,.024,7,paint)
 if(Math.abs(k)>7)parked.place((Math.abs(k/7)+(k<0?1:0))%2,x+k+(k%14===0?Math.sign(k)*3.5:0),-5,b-66,Math.abs(k)===21?0:Math.PI,(k+28)/7)
 }
 for(let k of [-21,0,21]){
 let l=new T.PointLight(0xffeed9,100,28,1.55);l.position.set(x+k,-1.25,b-53);scene.add(l)
 }
 }
 for(let s of [-1,1])for(let k=-192;k<=192;k+=32){
 put(s*204,1,k,1,2,32,stone);wall(s*204,k,1,32)
 put(k,1,s*204,32,2,1,stone);wall(k,s*204,32,1)
 tex(s*226,40,k,30,80,29,0xc6d6ed,facade,15);tex(k,40,226*s,29,80,30,0xc6d6ed,facade,15)
 }
 for(let {m,g,items,awning} of groups.values()){
 let mesh=new T.InstancedMesh(g,m,items.length)
 items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
 mesh.userData.awning=awning;mesh.receiveShadow=true;mesh.castShadow=m!==lit&&m!==asphalt;scene.add(mesh)
 }
 parked.finish()
 return {fixtures,solid,asphalt,facade,shops,fronds}
}
