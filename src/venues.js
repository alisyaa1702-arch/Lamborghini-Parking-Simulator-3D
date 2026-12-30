import * as T from 'three'
import {at,layout,districts} from './routes.js'
import {parkedFleet} from './parked.js'
import {label} from './car.js'
import {assetUrl} from './mable-assets.js'
import media from './media.js'

const {PI,sin,cos,abs}=Math
const amber=0xffad12,red=0xe44126,white=0xecece4,ink=0x273240,steel=0x83939c
const colors=[0,0x2aacc3,0xeb692a,0xedc14b,0x59ad6a,0xffa117,0xde3031,0x9746fe]
export async function venues(scene,world,models){
 const loader=new T.TextureLoader().setCrossOrigin('anonymous')
 const [water,lawn,deck]=await Promise.all(['lagoon','lawn','deck'].map(async key=>{
  const map=await loader.loadAsync(assetUrl(media[key]))
  map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4
  return new T.MeshStandardMaterial({map,roughness:key==='lagoon'?.22:.85,metalness:key==='lagoon'?.18:0})
 }))
 const pavement=deck.clone()
 const basic=new T.MeshStandardMaterial({roughness:.66}),lit=new T.MeshBasicMaterial(),leaf=basic.clone()
 leaf.side=T.DoubleSide
 const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,12),taper=new T.CylinderGeometry(.09,.5,1,12),crown=new T.IcosahedronGeometry(.5,1)
 const glass=new T.MeshBasicMaterial({map:world.facade.map,vertexColors:true})
 const forms=new Map(),signs=new Map()
 const gates=[]
 let active=null
 function remove(){
  if(!active)return
  scene.remove(active)
  active.traverse(mesh=>{if(mesh.isInstancedMesh)mesh.dispose()})
  for(const g of gates)g.signal.material.dispose()
  gates.length=0;active=null
 }
 function make(course){
  remove()
  active=new T.Group();scene.add(active)
  const {tiles,edges,props,trail}=layout(course)
  const {district:id,n,legs}=course
  const accent=colors[id],solid=[],batches=new Map(),group=active
  const wall=(x,z,w,d,y=0,h=1)=>solid.push({x,z,w:w/2,d:d/2,y,h})
  const parked=parkedFleet(models,group,wall)
  const dummy=new T.Object3D()
  function put(x,y,z,w,h,d,color,m=basic,g=cube,yaw=0,tilt=0,roll=0){
   const key=m.id+'_'+g.id
   if(!batches.has(key))batches.set(key,{g,m,list:[]})
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(tilt,yaw,roll,'YXZ');dummy.updateMatrix()
   batches.get(key).list.push([dummy.matrix.clone(),new T.Color(color)])
  }
  function tex(x,y,z,w,h,d,color,m,size,ox=0,oz=0){
   const key=[w,h,d,size,ox,oz,m===glass].join()
   if(!forms.has(key)){
    const g=cube.clone(),uv=g.attributes.uv
    for(let j=0;j<24;j++)uv.setXY(j,(uv.getX(j)*(j<8?d:w)+ox)/size,(uv.getY(j)*(j>=8&&j<16?d:h)+oz)/size)
    if(m===glass){
     const tint=[]
     for(let j=0;j<24;j++){
      const shade=[.68,.53,.98,.48,1,.81][Math.floor(j/4)]
      tint.push(shade,shade,shade)
     }
     g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
    }
    forms.set(key,g)
   }
   put(x,y,z,w,h,d,color,m,forms.get(key))
  }
  function sign(str,x,y,z,w,h,yaw,fg='#fff0c0'){
   if(!signs.has(str))signs.set(str,label(str,fg,'#111e2d',Math.max(2,Math.round(w/h))))
   put(x,y,z,w,h,.1,0xffffff,signs.get(str),cube,yaw)
  }
  function tree(x,z,y,h,palm=true){
   put(x,y+h/2,z,.33,h,.33,0x795538,basic,round)
   if(palm){
    put(x,y+h,z,1,1,1,0x33874b,leaf,world.fronds,h)
    put(x,y+h-.12,z,.78,.72,.78,0x8ab532,leaf,world.fronds,h+1.1)
   }else{
    put(x,y+h,z,3.5,4.6,3.6,0x408044,basic,crown,h)
    put(x+.58,y+h+.71,z+.17,2.75,3.9,2.73,0x6c9f31,basic,crown,h)
   }
  }
  function bollard(x,z){
   put(x,.5,z,.29,1,.29,ink,basic,round)
   put(x,.84,z,.302,.17,.302,amber,lit,round)
   put(x,.08,z,.49,.16,.49,steel)
  }
  function crate(x,y,z,r){
   put(x,y+.94,z,1.88,1.88,1.88,r?0x9c5f39:0xcb9357)
   for(const s of [-1,1]){
    put(x+s*.72,y+.94,z,.119,1.92,1.91,ink)
    put(x,y+.94,z+s*.72,1.92,1.91,.119,ink)
    for(const t of [-1,1])put(x,y+.94+s*.75,z+t*.956,1.89,.096,.046,0xe2ba82)
   }
  }
  function barrier(x,z,w,d,color){
   const across=w>d
   put(x,.14,z,w,.28,d,0x757e89)
   put(x,.55,z,across?w:w*.7,.66,across?d*.7:d,white)
   const parts=Math.ceil(Math.max(w,d)/1.3)
   for(let i=0;i<parts;i++){
    const t=(i+.5)/parts-.5
    put(x+(across?w*t:0),.56,z+(across?0:d*t),across?w/parts*.47:w*.73,.68,across?d*.73:d/parts*.47,color)
   }
  }
  for(const key of tiles){
   const [x,z]=key.split(',').map(Number)
   const concrete=id===3||id===2||id===5
   tex(x,-.25,z,2,.5,2,concrete?0xc3c6cc:0xd1d7de,concrete?pavement:world.asphalt,8,(x+399)%8,(-z+399)%8)
  }
  if(id===3||id===1){
   const depth=id===3?31:.12
   for(const l of legs){
    const [x,z]=at(l,l.len/2)
    put(x,-.50-depth/2,z,abs(l.dx)*l.len+11.8,depth,abs(l.dz)*l.len+11.8,steel)
   }
  }
  for(const {x,z,w,d,dx,dz} of edges){
   const stripe=(x+z+4003)%4<2, nautical=id===1||id===3,night=id===7
   const high=nautical||night||id===6?.74:.32
   wall(x,z,w,d,0,high)
   put(x,high/2,z,w,high,d,stripe?accent:night?ink:white)
   put(x-dx*.49,.012,z-dz*.49,dx?.109:2,.023,dz?.109:2,night?0x54eaff:white,lit)
   if(nautical||night){
    put(x,.928,z,.073,.47,.073,steel)
    put(x,1.16,z,dx?.084:2,.084,dz?.084:2,night?0xff46cb:0xd7dedb,night?lit:basic)
   }
   if((abs(x+z)+n)%14===0){
    put(x,2.76,z,.104,5.52,.104,ink)
    put(x-dx*.53,5.5,z,dx?1.18:.22,.137,dz?1.18:.22,ink)
    put(x-dx*.83,5.408,z,dx?.59:.22,.065,dz?.59:.22,0xfff2d6,lit)
   }
  }
  for(const [j,p] of props.entries()){
   const {type,x,z,w,d,angle,extra,leg,u}=p
   if(type==='car'){parked.place(extra,x,0,z,angle+(j%2?PI:0),(n+j)%9);continue}
   if(type==='arch'||type==='gate'){
    put(x,4.32,z,7.99,.78,.87,ink,basic,cube,angle)
    put(x,3.92,z,7.96,.09,.88,accent,lit,cube,angle)
    const [a,b]=at(leg,u-.49)
    sign(type==='gate'?'SLOW   /   AUTO GATE':districts[id].toUpperCase(),a,4.33,b,5.9,.64,angle)
    if(type==='gate'){
     const bar=new T.Group();bar.position.set(x,.86,z);bar.rotation.y=angle;group.add(bar)
     const signal=new T.Mesh(cube,new T.MeshBasicMaterial({color:0xff3535}))
     signal.position.set(0,.15,0);signal.scale.set(6.8,.083,.21);bar.add(signal)
     for(let k=0;k<12;k++){
      const segment=new T.Mesh(cube,k%2?gateRed:gateWhite)
      segment.position.x=(k-5.5)*.56;segment.scale.set(.56,.25,.19);bar.add(segment)
     }
     const gate={x,z,bar,signal,height:0,collider:{x,z,w:abs(leg.dz)?3.4:.12,d:abs(leg.dx)?3.4:.12,y:0,h:1.25}}
     gates.push(gate);solid.push(gate.collider)
     const [sx,sz]=at(leg,u-5)
     put(sx,.026,sz,6.6,.019,.39,white,basic,cube,angle)
    }
    continue
   }
   wall(x,z,w,d,0,({island:1.74,post:4.37,cargo:3.85})[type]||1)
   if(type==='post'){
    put(x,2.15,z,w,4.3,d,ink)
    for(let j=0;j<4;j++)put(x,.36+j*.46,z,w+.02,.21,d+.02,amber,lit)
   }else if(type==='block')barrier(x,z,w,d,id===7?0xef479c:red)
   else if(type==='postSmall')bollard(x,z)
   else if(type==='cone'){
    put(x,.06,z,.55,.12,.55,ink);put(x,.51,z,.501,.9,.501,0xff5d0c,basic,taper)
    for(let y of [.42,.71])put(x,y,z,.6-.488*y,.105,.6-.488*y,white,lit,round)
   }else if(type==='drum'){
    put(x,.554,z,.81,1.108,.81,red,basic,round)
    for(let y of [.35,.84])put(x,y,z,.837,.15,.837,white,basic,round)
   }else if(type==='island'){
    tex(x,.31,z,w,.62,d,0xf0ebdc,deck,4)
    tex(x,.629,z,w-.28,.027,d-.28,0xd3fd8e,lawn,3)
    tree(x,z,.64,3.75,id!==4)
   }else if(type==='cargo'){
    for(const a of [-1,1])for(const b of [-1,1])crate(x+a,0,z+b,a===b)
    crate(x,1.92,z,false)
   }
  }
  const [gx,gz]=course.row.slice(4,6),yaw=course.row[6]
  for(let k=3;k<trail.length-4;k+=5){
   const [x,z]=trail[k],[tx,tz]=trail[k+1]
   if(Math.hypot(x-gx,z-gz)<5)continue
   const a=Math.atan2(x-tx,z-tz)
   for(const side of [-1,1])put(x+cos(a)*side*.238,.027,z-sin(a)*side*.238,.12,.026,.598,0xffcf38,lit,cube,a+side*.96)
  }
  for(let s of [-1,1])for(let k of [2.15,5.06]){
   put(gx+cos(yaw)*s*k,.014,gz-sin(yaw)*s*k,.081,.023,6.4,white,basic,cube,yaw)
  }
  // The scenery grid follows road centres, not the slalom guide offsets.
  const corners=legs.map(l=>[l.x,l.z]).concat([trail.at(-1)])
  const xs=corners.map(t=>t[0]),zs=corners.map(t=>t[1])
  const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs)
  surroundings({x0,x1,z0,z1,id,n,accent,tex,put,tree,sign,deck,water,lawn,world,glass,lit,basic,cube,round,crown,tiles})
  for(const {g,m,list} of batches.values()){
   const mesh=new T.InstancedMesh(g,m,list.length)
   list.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
   mesh.receiveShadow=m!==lit;mesh.castShadow=m===basic||m===leaf||m===deck||m===glass
   group.add(mesh)
  }
  parked.finish()
  return {solid,trail}
 }
 const gateRed=basic.clone(),gateWhite=basic.clone()
 gateRed.color.set(red);gateWhite.color.set(white)
 function update(x,z,dt){
  for(const gate of gates){
   const open=Math.hypot(x-gate.x,z-gate.z)<15
   gate.height=T.MathUtils.clamp(gate.height+(open?dt:-dt)*2.5,0,2.87)
   gate.bar.position.y=.86+gate.height
   gate.collider.y=gate.bar.position.y-.125
   gate.signal.material.color.setHex(gate.collider.y>1.8?0x45ff98:0xff3030)
  }
 }
 return {pavement,make,remove,update,weather(i){pavement.roughness=i===3?.24:.81;pavement.metalness=i===3?.24:.025;glass.color.setHex([0xf6fbff,0xffcda1,0x6173ae,0x9eb4c1][i])},reset(){for(const g of gates)g.height=0;update(1e4,1e4,0)}}
}
function surroundings(ctx){
 const {x0,x1,z0,z1,id,n,accent,tex,put,tree,sign,deck,water,lawn,world,glass,lit,basic,cube,round,crown,tiles}=ctx
 const cx=(x0+x1)/2,cz=(z0+z1)/2
 const sea=id===1||id===2,roof=id===3
 tex(cx,sea?-1.11:roof?-32:-.68,cz,640,1,640,id===1?0x92ffff:id===2?0x84a5bd:id===4?0xadbc8a:0xa8afbb,sea?water:id===4||id===6?lawn:deck,sea?18:9)
 if(id===2)tex(cx,-.68,cz,x1-x0+64,1,z1-z0+64,0xb5b7bc,deck,9)
 let seed=n*353
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 function tower(x,z,h,w){
  const base=roof?-31.5:sea?-.61:-.18
  const mall=id===7||id===4
  const tint=[0xb2d5e6,0x9bbdcc,0xeaf0fa,0xffdebf][Math.floor(random()*4)]
  tex(x,base+h/2,z,w,h,w,tint,glass,16)
  put(x,base+h+.35,z,w+.51,.7,w+.51,ink)
  put(x,base+h+1.94,z,w*.6,2.54,w*.65,steel)
  for(let a of [-1,1])for(let b of [-1,1]){
   put(x+a*w*.5,base+h/2,z+b*w*.5,.36,h,.36,mall?accent:white,mall?lit:basic)
  }
  if(mall){
   tex(x,2.4,z,w+.5,5.2,w+.5,white,world.shops,5)
   for(let k=5;k<h;k+=10)put(x,k,z,w+.8,.165,w+.8,k===5?0x65fff6:accent,lit)
  }
 }
 for(let j=0;j<38;j++){
  let a=j*2.4,r=(sea?64:28)+random()*65
  tower(cx+cos(a)*((x1-x0)*.73+r),cz+sin(a)*((z1-z0)*.73+r),32+Math.floor(random()*6)*14,12+Math.floor(random()*3)*3)
 }
 function crane(x,z){
  for(let s of [-1,1]){
   for(let t of [-1,1])put(x+s*.94,9.4,z+t*.94,.32,19.2,.32,amber)
   put(x+2,19.6,z+s*.95,22,.24,.23,amber)
   put(x+2,21,z+s*.95,22,.24,.23,amber)
   for(let j=-8;j<13;j+=2)put(x+j,20.3,z+s*.95,.14,2.3,.14,amber,basic,cube,0,0,j%4?.95:-.95)
  }
  for(let j=0;j<19;j+=2)put(x,j,z,2.17,.19,2.17,amber)
  put(x,18.1,z,3.6,1.93,3.6,ink)
  put(x+8,17.5,z,.094,4.5,.094,ink)
  put(x+8,15.3,z,.45,.58,.45,amber)
  put(x-6.4,19.1,z,3.95,1.73,2.15,steel)
 }
 function cargo(x,z,t){
  for(let l=0;l<t;l++){
   const y=l*2.56+1.1,col=[0x176a9b,0xb54e34,0x318989,0xf2ab3c][Math.floor(random()*4)]
   put(x,y,z,10,2.56,3.3,col)
   for(const s of [-1,1]){
    for(let a=-4.8;a<5;a+=.53)put(x+a,y,z+s*1.66,.098,2.49,.099,col)
    put(x+s*5,y,z,.082,2.55,3.33,ink)
    for(let b of [-1,1])put(x+s*5.06,y,z+b*.82,.04,2.49,.07,steel)
   }
  }
 }
 function boat(x,z){
  put(x,.02,z,3.63,1.45,9.6,white)
  put(x,.01,z-4.51,2.53,1.44,2.53,white,basic,cube,PI/4)
  put(x,.86,z+.37,3.37,.25,7.43,0xc99458)
  put(x,1.49,z,3.12,1.34,5.44,white)
  put(x,2.41,z-.48,2.93,.69,3.81,0x16354a)
  put(x,2.82,z-.48,3.2,.184,4.29,white)
  put(x,3.69,z,.095,1.64,.095,steel)
  for(let s of [-1,1]){
   put(x+s*1.83,.147,z,.057,.21,9.53,0x174179)
   for(let j of [-3,0,3])put(x+s*1.816,.46,z+j,.059,.246,.52,ink)
  }
 }
 let count=0
 const near=(x,z,r)=>{
  for(let i=-r+1;i<r;i+=2)for(let j=-r+1;j<r;j+=2)if(tiles.has((x+i)+','+(z+j)))return true
  return false
 }
 for(let x=x0-16;x<=x1+20;x+=16)for(let z=z0-16;z<=z1+20;z+=16){
  if(near(x,z,8)||!near(x,z,26))continue
  let j=count++
  if(id===1){
   if(j%3===1)boat(x,z)
   else if(j%3===2){
    put(x,-.17,z,5,.8,9,0xb88555)
    for(let k of [-2,2])tree(x,z+k,.23,5.2+random()*2)
   }
  }
  if(id===2||id===5){
   if(j%5===1)crane(x,z)
   else if(id===2||j%3===0){
    cargo(x,z-2,1+j%3);cargo(x,z+2,1+(j+1)%2)
   }else{
    for(let a of [-5,0,5])for(let b of [-5,0,5])put(x+a,7.3,z+b,.58,15,.58,steel)
    for(let h of [4.7,9.6,14.52])tex(x,h,z,12,.47,12,0xe6deda,deck,4)
    for(let b of [-6,6])put(x,15.07,z+b,12,.74,.095,amber)
   }
  }
  if(id===3){
   tower(x,z,21+j%4*6,12)
   if(j%4===2){
    put(x,5.0,z,11,.46,11,ink,basic,round)
    put(x,5.249,z,.61,.044,4.4,white)
    for(let b of [-2,2])put(x,5.249,z+b,4,.044,.6,white)
    for(let k=0;k<16;k++)put(x+cos(k*PI/8)*5,5.34,z+sin(k*PI/8)*5,.176,.2,.176,0xff5221,lit)
   }
  }
  if(id===4){
   if(j%4===1){
    put(x,.14,z,10,.74,10,white,basic,round)
    tex(x,.535,z,6.93,.061,6.93,0xabfaff,water,6)
    put(x,1.4,z,1.32,2,1.32,white,basic,round)
    put(x,2.38,z,3.37,.49,3.37,white,basic,round)
    put(x,2.95,z,1.04,1.01,1.04,amber,basic,crown)
   }else for(let a of [-4,4])for(let b of [-4,4])tree(x+a,z+b,-.18,4.2+random()*3,j%3===0)
  }
  if(id===6){
   if(j%3===1){
    tex(x,2.71,z,12,5.8,10,white,world.shops,5)
    put(x,5.72,z,13,.45,11,red)
    sign('PIT   /   '+(j+1),x,4.9,z+5.08,7,1,0)
   }else{
    for(let t=0;t<7;t++){
     put(x,.18+t*.58,z+t*1.21-4,13,.7,1.23,steel)
     for(let s=-5;s<=5;s++)put(x+s,.82+t*.58,z+t*1.21-4,.84,.64,.78,(t+s)%3?red:white)
    }
    for(let a of [-6,6])put(x+a,3.4,z+4,.17,7.12,.17,ink)
    put(x,7.07,z,14,.32,10,white)
   }
  }
  if(id===7){
   tower(x,z,16+Math.floor(random()*5)*8,11.5)
   const title=['AURORA','NEON','NOVA','PLAZA'][j%4]
   for(let a=0;a<4;a++)sign(title,x+sin(a*PI/2)*6.28,7,z+cos(a*PI/2)*6.28,10,2.3,a*PI/2,j%2?'#fb79ef':'#58fbff')
  }
 }
}
