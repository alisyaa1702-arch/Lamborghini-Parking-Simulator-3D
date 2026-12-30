// Each leg specifies a compass direction, metres and a hazard.
// c cones, p parked vehicle, b bollards, d drums, h gate, s slalom,
// i island, x concrete blocks, k cargo, t truss, f fork.
export const districts=['Central City','Marina Bay','Container Port','Skyline Deck','Garden Estate','Metro Works','Velocity Park','Neon District']
export const original=[
 ['Aura Hotel',13.5,-20,0,13.5,-53,0,0],
 ['Galleria East',13.5,-24,0,22,-49.75,-Math.PI/2,1],
 ['West Promenade',-28,5,Math.PI/2,-82.5,43,Math.PI,2],
 ['Arcade • B1',-48,9,0,-48,-78,0,3],
 ['Galleria West',-82.5,79,0,-74,46.25,-Math.PI/2,1],
 ['Sterling • B1',27,-90,-Math.PI/2,55,-174,0,2]]
const paths=[
 ['Yacht Club','N48c E40b',0],
 ['Coral Pier','N40p W50c',1,'side'],
 ['Sun Wharf','E46b N38p W40c',0],
 ['Blue Lagoon','N52d E44c N38b',3,'back'],
 ['Palm Jetty','W42c N74i E54p S36b',1,'side'],
 ['Moon Harbor','N54s W40b S36d W46c',2],
 ['Cargo One','N48k E42d',0],
 ['Dock 14','W48p N44k W36x',3,'side'],
 ['Freight Gate','N44h E48k S40d',1],
 ['Red Crane','E48d N40b W44k N36c',0,'back'],
 ['Shipyard','N56s W74k S48x E36b',2,'side'],
 ['Customs','N42h E46p N72k W54s S36b',3],
 ['Sky Lobby','W48t N46b E42c',1],
 ['Cloud Nine','N44i W42x N48p',0,'back'],
 ['Helipad','E44c S40h E54s N44b',0],
 ['Glass Edge','N40b E74s S46p W40x',3,'side'],
 ['Apex Roof','N46h W44t N54s E46i',2],
 ['Skyline End','W42x N38c E56s N40h W48p',1,'back'],
 ['Palm Court','N46i W40p S42b',0,'side'],
 ['Orchid Walk','E50p N44i E48c S38x',1],
 ['Cypress Lane','N58s E44b N44i W48p',3,'back'],
 ['Ivy Terrace','N42i W48f S46p W40c',0],
 ['Royal Garden','W46h N74p E48i S40b E42x',2,'side'],
 ['Glasshouse','E48f N54s W40i N38b E46h',1,'back'],
 ['Work Zone','N42x E46d N44k',0],
 ['Steel Yard','W54s S82k E44d N48x',1,'back'],
 ['East Gantry','N46t E48f N46d W48h',3],
 ['Depot Loop','E44h N76x W44d S40k W46p',0,'side'],
 ['Transit Hub','N42d W42t S58s W48f N40x',2],
 ['Tower Base','W48k N42x E54s N44h W44d N36c',1,'back'],
 ['Pit Lane','E48t N56s W42p',0],
 ['Apex Turn','N46f W42x N44t E54s',1,'side'],
 ['Grid Start','W46t N42b W74s S44h E40p',0,'back'],
 ['Wet Circuit','E60s S42x W48f S40d E42t',3],
 ['Fast Chicane','N54s E48p S40b E80s N42x W38c',2,'side'],
 ['Podium','N46h W54s N48f E46t N44x W42p',1,'back'],
 ['Neon Mile','N50t E48i S46b E42d',2],
 ['Prism Mall','W42p N48f E42h N44i W40x',2,'side'],
 ['Rain Alley','N46d E58s N44k E42h S46f',3,'back'],
 ['Nova Plaza','E44x N46p W50t N76s E48i S40b',2],
 ['Electric Row','N46h W78k S54s E40d S44p W48f',2,'side'],
 ['Night Market','W50f N42x E46i N40h W54s N44t',3,'back'],
 ['Laser Gate','N46t E56s S42h E78f N46p W38x N44k',2,'side'],
 ['Grand Finale','N48h W56s S44k W80f N50t E44i N42x W48p',1,'back']
]
const dirs={N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]}
export function at(leg,t,r=0){
 return [leg.x+leg.dx*t-leg.dz*r,leg.z+leg.dz*t+leg.dx*r]
}
function design([name,str,weather,style='straight'],i){
 let x=0,z=0,n=i+7,district=1+Math.min(6,Math.floor(i/6)),side=n%2?1:-1
 const legs=str.split(' ').map((code,j)=>{
  const [dx,dz]=dirs[code[0]],len=+code.slice(1,-1),kind=code.at(-1)
  const a={x,z,dx,dz,len,kind,yaw:Math.atan2(-dx,-dz),side:j%2?-side:side}
  ;[x,z]=at(a,len)
  return a
 })
 const last=legs.at(-1),across=style!=='straight'
 const [gx,gz]=at(last,last.len,across?6*side:0)
 const heading=last.yaw+(across?(style==='back'?1:-1)*side*Math.PI/2:0)
 const metres=legs.reduce((v,l)=>v+l.len,0)
 return {name,n,district,style,side,legs,metres,weather,
  limit:Math.ceil((metres/3.3+legs.length*10+45+(across?35:0))/5)*5,
  row:[name,0,0,legs[0].yaw,gx,gz,heading,weather]}
}
export const courses=paths.map(design)
export const routes=[...original,...courses.map(d=>d.row)]
export const limit=[90,110,150,150,125,180,...courses.map(d=>d.limit)]

// Geometry in the road frame. u is distance along the leg, r is right.
export function layout(course){
 const {legs,style,side,n}=course, last=legs.at(-1),tiles=new Set(),edges=[],props=[],trail=[]
 const add=(leg,u,r,w,d,type,extra=0)=>{
  let [x,z]=at(leg,u,r)
  props.push({x,z,w:leg.dx?d:w,d:leg.dx?w:d,type,extra,angle:leg.yaw,leg,u,r})
 }
 const rect=(leg,a,b,width)=>{
  for(let u=a+1;u<b;u+=2)for(let r=1-width;r<width;r+=2)tiles.add(at(leg,u,r).join(','))
 }
 const gap=3.32-(n-7)*.025
 for(const [j,l] of legs.entries()){
  let m=l.len/2,q=l.side,k=l.kind
  rect(l,j?-6:-10,l.len+(l===last?10:6),6)
  let anchors=[[j?8:0,0]]
  const offset=k==='f'?3.38:2.32
  switch(k){
   case 's':
    for(let a of [-1,1]){
     add(l,m+a*8,a*q*3,5.8,1.1,'block')
     anchors.push([m+a*8,-a*q*offset])
    }break
   case 'f':
    add(l,m,0,2.05,6,'island');anchors.push([m-4,q*offset],[m+4,q*offset]);break
   case 'h':case 't':
    for(let a of [-1,1])add(l,m,a*3.65,.74,.84,'post')
    add(l,m,0,7.8,.8,k==='h'?'gate':'arch')
    break
   case 'p':
    add(l,m,q*2.08,2.26,4.9,'car',j%2)
    anchors.push([m,-q*2]);break
   case 'b':case 'c':
    for(let a of [-1,1])for(let t of [-4,-2,0,2,4])add(l,m+t,a*(gap+Math.abs(t)*.21),.56,.56,k==='c'?'cone':'postSmall')
    break
   case 'x':
    for(let a of [-1,1])add(l,m,a*(3+gap/2),6-gap,1.15,'block')
    break
   case 'd':
    for(let a=0;a<5;a++)add(l,m+(a%2)*.6,q*(.31+a*1.07),.82,.82,'drum')
    anchors.push([m,-q*offset]);break
   case 'i':case 'k':
    add(l,m,q*2.59,4.1,4.1,k==='i'?'island':'cargo')
    anchors.push([m,-q*offset]);break
  }
  anchors.push([l===last?l.len:l.len-8,0])
  for(let k=1;k<anchors.length;k++){
   const [u,r]=anchors[k-1],[end,to]=anchors[k],steps=Math.ceil(end-u)
   for(let t=0;t<steps;t++){
    const v=t/steps
    trail.push(at(l,u+t,r+(to-r)*(1-Math.cos(Math.PI*v))*.5))
   }
  }
  if(l!==last){
   const next=legs[j+1],[ax,az]=at(l,l.len-8)
   for(let t=0;t<14;t++){
    let a=t*Math.PI/28
    trail.push([ax+8*(l.dx*Math.sin(a)+next.dx*(1-Math.cos(a))),az+8*(l.dz*Math.sin(a)+next.dz*(1-Math.cos(a)))])
   }
  }
 }
 trail.push(at(last,last.len))
 if(style==='straight'){
  for(let a of [-1,1])add(last,last.len,a*3.58,2.26,4.9,'car',a===1?0:1)
  add(last,last.len+4.9,0,4.5,.66,'block')
 }else{
  rect(last,last.len-14,last.len+14,12)
  const turn={x:course.row[4],z:course.row[5],dx:-last.dz*side,dz:last.dx*side,yaw:last.yaw-side*Math.PI/2}
  for(let a of [-1,1])add(turn,0,a*4.32,2.26,4.9,'car',a===1?1:0)
  add(turn,4.45,0,12,.62,'block')
  for(let t of [-9,0,9])add(last,last.len+t,-side*9.3,2.5,4,'island')
 }
 for(const cell of tiles){
  const [x,z]=cell.split(',').map(Number)
  for(const [dx,dz] of Object.values(dirs)){
   if(!tiles.has([x+2*dx,z+2*dz].join(',')))edges.push({x:x+dx,z:z+dz,w:dx?.32:2,d:dx?2:.32,dx,dz})
  }
 }
 return {tiles,edges,props,trail}
}
