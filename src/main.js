import {reflections} from './reflections.js'
import {BAY,DAMAGE_LIMIT,measureParking,progress,rating,guidance} from './parking.js'
import {controls} from './controls.js'
import * as T from 'three'
import {mixer} from './mix.js'
import {fleet,advance,fresh} from './fleet.js'
import {showroom} from './showroom.js'
import {cabin} from './cabin.js'
import {buildFleet} from './car.js'
import {city,ground as streetHeight} from './city.js'
import {courses,routes,limit} from './routes.js'
import {menu} from './menu.js'
import {levelPicker,record,number,nextLevel} from './levels.js'
import {venues} from './venues.js'
const $=id=>document.getElementById(id),canvas=$('view'),params=window.MABLE_PARAMS
const clamp=T.MathUtils.clamp,{sin,cos,abs,PI}=Math,V=T.Vector3
function fail(e){console.error(e);$('loading').hidden=false;$('status').innerHTML='City unavailable. <button onclick="location.reload()">Retry</button>'}
start().catch(fail)
async function start(){
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
const scene=new T.Scene(),cam=new T.PerspectiveCamera(55,1,.055,420)
const vehicles=buildFleet()
const downtown=new T.Group()
scene.add(downtown)
const [world,{cars,parked}]=await Promise.all([city(downtown,vehicles),vehicles])
const sites=await venues(scene,world,parked)
const cityWalls=world.solid
let current=null,trail=null
const ground=(x,z)=>current?0:streetHeight(x,z)
let selection=0,paints=fleet.map(f=>f.color)
try{
 const saved=JSON.parse(localStorage.getItem('lp_fleet1'))
 if(fleet[saved?.selection]&&saved.paints.length===5&&saved.paints.every(v=>/^#[0-9a-f]{6}$/i.test(v)))({selection,paints}=saved)
}catch{}
let car=cars[selection],f=car.f,dyn=fresh(),cockpit=false,signal=0,blink=0,light=0,turned=false
const cabinView=cabin(renderer,scene)
function restorePaint(){cars.forEach((c,i)=>c.gold.color.set(paints[i]))}
restorePaint()
const garage=showroom(renderer,cars,scene,(index,colors)=>{
 scene.remove(car.root);selection=index;paints=colors;restorePaint()
 car=cars[index];f=car.f;scene.add(car.root)
 try{localStorage.setItem('lp_fleet1',JSON.stringify({selection,paints}))}catch{}
 if(fromHome)home();else reset(false)
},closeGarage)
let fromHome=false
function closeGarage(){restorePaint();if(fromHome)home();else mode('drive')}
function openGarage(kind){
 fromHome=state==='menu'
 const paint=kind==='paint'
 $('show').dataset.kind=fromHome?kind:'drive'
 $('garageTitle').textContent=paint?'CUSTOMIZATION':'GARAGE'
 $('drive').textContent=fromHome?(paint?'Apply paint':'Select vehicle'):'Drive →'
 $('note').textContent=fromHome?(paint?'Save this finish for your vehicle':'Use this vehicle in all levels'):'Restart this level with your selection'
 mode('garage');garage.open(selection,paints);$('cancel').focus()}
const sun=new T.DirectionalLight(),hemi=new T.HemisphereLight(0xe0efff,0xdbc8bf,1.55)
scene.add(sun,sun.target,hemi,car.root)
sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:.1,far:210});sun.shadow.normalBias=.033;sun.shadow.bias=-.00022
const sky=new T.Mesh(new T.SphereGeometry(350,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{sunDir:{value:new V()},glow:{value:new T.Color()},low:{value:new T.Color()},high:{value:new T.Color()}},vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 p;uniform vec3 low,high,sunDir,glow;
void main(){
 vec3 v=normalize(p);
 float a=max(0.,dot(v,sunDir));
 vec3 veil=glow*(.35*pow(a,9.)+.7*pow(a,180.)+smoothstep(.9998,.99995,a));
 gl_FragColor=vec4(mix(low,high,smoothstep(0.,.72,v.y))+veil,1.);
#include <colorspace_fragment>
}`}))
scene.add(sky)
const probe=new T.WebGLCubeRenderTarget(128,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),cubeCam=new T.CubeCamera(.3,390,probe)
let rainGeo=new T.BufferGeometry(),drops=[]
for(let i=0;i<3350;i++){let x=Math.random()*32-16,y=Math.random()*17,z=Math.random()*32-16;drops.push(x,y,z,x+.098,y+.375,z)}
rainGeo.setAttribute('position',new T.Float32BufferAttribute(drops,3))
const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xcadfff,transparent:true,opacity:.39,depthWrite:false}));scene.add(rain)

const pools=[0,1].map(()=>{const light=new T.PointLight(0xffdfa6,0,14,1.7);scene.add(light);return light})
const lamps=new T.Group(),beams=[]
for(let side of [-1,1]){
 let head=new T.SpotLight(0xfff4dd,54,31,.51,.67,1.54)
 head.position.set(side*.65,.62,-2.1);head.target.position.set(side*.96,-.13,-11)
 lamps.add(head,head.target);beams.push(head)
}
let rearLamp=new T.PointLight(0xff1911,0,4)
lamps.add(rearLamp);scene.add(lamps)
let bay=new T.Group(),edge=new T.MeshBasicMaterial({color:0x39ffd0}),patch=new T.MeshBasicMaterial({color:0x00ffba,transparent:true,opacity:.24,depthWrite:false})
scene.add(bay)
function mark(x,z,w,d,m){
 const mesh=new T.Mesh(new T.BoxGeometry(w,.018,d),m)
 mesh.position.set(x,0,z);bay.add(mesh);return mesh
}
mark(0,0,BAY.width,BAY.length,patch)
const borders=[]
for(let s of [-1,1])borders.push(mark(s*BAY.width/2,0,BAY.stripe,BAY.length+BAY.stripe,edge.clone()))
for(let s of [-1,1])borders.push(mark(0,s*BAY.length/2,BAY.width,BAY.stripe,edge.clone()))
const arrows=new T.MeshBasicMaterial({color:0xedfff9})
for(let z of [-2.64,-.31,.38])for(let s of [-1,1]){
 const arm=mark(s*.363,z,.173,.899,arrows)
 arm.rotation.y=s*.993;arm.position.y=.021
}
const effects=reflections(renderer,scene,[world.asphalt,sites.pavement],cubeCam,rain,bay)
let parking=null
let state='loading',level=0,weather=0,carX,carZ,yaw,speed,steer,orbit,viewAngle,hold,top=false,drag=null,warning='',warnTime=0,braking=false,keys={},quality=2
const touch=controls(()=>state==='drive')
let remaining=0,damage=0,started=false,contact=false
let previous='drive'
const picker=levelPicker(i=>{level=i;reset()},()=>mode(previous))
function chooseLevel(){
 if(!['drive','paused','menu'].includes(state))return
 previous=state;mode('levels');picker.open(previous==='menu'?nextLevel():level)
}
$('mission').onclick=chooseLevel
$('selectLevel').onclick=chooseLevel
const mix=mixer(),cue=mix.cue
let mute=false,unlocked=false,throttle=false,brakeDelay=0
function audio(){mix.sync(state,f.sound,weather===3,mute)}
function unlock(e){
 if(e.composedPath().some(t=>t.dataset?.mableDebug!==undefined))return false
 if(!e.repeat){mix.unlock();if(!unlocked){unlocked=true;audio()}}return true
}
addEventListener('pointerdown',unlock)
function resize(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.65)*[1,1,.65,.30][$('clarity').selectedIndex]);renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?72:55;cam.updateProjectionMatrix()
}
const threads=navigator.hardwareConcurrency||4,ram=navigator.deviceMemory||8
const initial=threads<=2||ram<=2?1:threads>=8&&ram>=8&&renderer.capabilities.maxTextureSize>=8192&&!matchMedia('(pointer:coarse)').matches?3:2
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
let sample=0,count=0,fast=0,ceiling=4
function detail(q){
 effects.reset()
 sample=count=fast=0
 document.body.dataset.quality=['','Low','Medium','High','Ultra'][q]
 $('detail').options[0].textContent='Auto · '+document.body.dataset.quality
 const aniso=Math.min(renderer.capabilities.getMaxAnisotropy(),[0,2,4,8,16][q])
 for(const mat of [world.asphalt,world.facade,world.shops,sites.pavement]){
  if(mat.map.anisotropy!==aniso){mat.map.anisotropy=aniso;mat.map.needsUpdate=true}
 }
 sun.shadow.radius=[0,1,1.35,1.7,2][q]
 const span=[0,23,29,34,38][q]
 Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span})
 sun.shadow.camera.updateProjectionMatrix()
 quality=q;let n=[0,768,1280,2048,3072][q];sun.shadow.mapSize.set(n,n);sun.shadow.map?.dispose();sun.shadow.map=null
 rainGeo.setDrawRange(0,[0,940,2200,4000,6700][q])
 cam.far=[0,185,270,360,420][q];cam.updateProjectionMatrix()
}
for(let k of ['clarity','detail']){
 let field=$(k)
 try{field.selectedIndex=clamp(+localStorage.getItem('lp3_'+k)||0,0,field.options.length-1)}catch{}
 field.onchange=()=>{try{localStorage.setItem('lp3_'+k,field.selectedIndex)}catch{} resize();detail($('detail').selectedIndex||initial)}
}
resize();detail($('detail').selectedIndex||initial);addEventListener('resize',resize)
function lighting(){
 let first=null
 for(const light of pools){
  light.intensity=0
  if(current||weather===0||weather===1)continue
  let near=null,min=19**2
  for(const p of world.fixtures){
   const d=(p.x-carX)**2+(p.z-carZ)**2
   if(p!==first&&d<min){min=d;near=p}
  }
  if(near){first=near;light.position.set(near.x,5.72,near.z);light.intensity=(weather===2?74:26)*Math.min(1,(361-min)/165)}
 }
 sun.target.position.set(carX,0,carZ);sun.position.set(carX-37,weather===1?26:78,carZ+34)
 sky.position.set(carX,0,carZ);sky.scale.setScalar(cam.far/370)
}
function atmosphere(i){
 effects.reset();weather=i;sites.weather(i)
 let [name,low,high,light,power,ambient,density]=[
 ['Day',0xe1f2ff,0x418be3,0xfff1d7,2.32,1.74,.0049],
 ['Sunset',0xffb671,0x835392,0xff954b,3,1.18,.006],
 ['Night',0x283465,0x050b21,0x91aeff,.62,.53,.007],
 ['Rain',0x98aaba,0x495968,0xdceaff,.53,1.35,.011]][i]
 $('skyName').textContent=name;scene.fog=new T.FogExp2(low,density)
 sky.material.uniforms.sunDir.value.set(-37,i===1?26:78,34).normalize()
 sky.material.uniforms.glow.value.set(light).multiplyScalar([.85,1.2,.055,.04][i])
 sky.material.uniforms.low.value.set(low);sky.material.uniforms.high.value.set(high)
 hemi.intensity=ambient;sun.color.set(light);sun.intensity=power;rain.visible=i===3
 world.asphalt.roughness=i===3?.245:.78;world.asphalt.metalness=i===3?.28:.035
 for(let m of [world.shops,world.facade]){m.emissiveMap=m.map;m.emissive.setScalar(i===2?(m===world.shops?.88:.33):.105);m.needsUpdate=true}
 lighting();car.root.visible=bay.visible=false
 const falling=rain.visible,lit=lamps.visible
 rain.visible=lamps.visible=false
 renderer.shadowMap.autoUpdate=false
 cubeCam.position.set(carX,ground(carX,carZ)+1.6,carZ);cubeCam.update(renderer,scene);scene.environment=probe.texture
 renderer.shadowMap.autoUpdate=true;rain.visible=falling;lamps.visible=lit
 car.root.visible=bay.visible=true
}
function clear(){keys={};drag=null;touch.clear()}
function condition(){
 let seconds=Math.max(0,Math.ceil(remaining))
 $('remaining').textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
 $('remaining').classList.toggle('danger',seconds<=15)
 $('damage').textContent=damage+'%'
 $('damage').classList.toggle('danger',damage>=70)
}
function notify(text){warnTime=1.15;warning=text}
function toggleHand(){
 touch.hand=!touch.hand;touch.update()
 notify(touch.hand?'Handbrake on':'Handbrake released')
}
$('hand').onclick=toggleHand
$('reverse').onclick=()=>{
 if(Math.abs(speed)>.12||touch.gas){notify('Stop and release gas to shift');return}
 speed=0;touch.reverse=!touch.reverse;touch.update()
 dyn.gear=1;dyn.shift=0;cue('shift',.53,.85)
 notify(touch.reverse?'Reverse selected':'Drive selected')
}
$('restart').onclick=()=>reset(false)

function displayResult(won){
 const used=limit[level]-remaining
 const score=rating(parking?.accuracy??0,remaining,limit[level],damage)
 const count=won?score.stars:0
 if(won)record(level,count)
 document.body.dataset.stars=count
 $('stars').ariaLabel=count+' of 3 stars'
 Array.from($('stars').children).forEach((star,i)=>star.classList.toggle('earned',i<count))
 $('heading').textContent=won?'PARKING SUCCESS':'PARKING FAILED'
 $('resultReason').textContent=won
  ? (level===routes.length-1?'Final level  ·  ':'')+Math.round(parking.nearest*100)+' cm minimum clearance  ·  '+parking.angle.toFixed(1)+'° off'
  : damage>=DAMAGE_LIMIT?'Damage limit reached':contact?'Obstacle hit  ·  Avoid all contact':'Time expired'
 $('precision').textContent=won?parking.accuracy+'%':'—'
 $('elapsed').textContent=used.toFixed(1)+' s'
 $('impact').textContent=damage+'%'
 $('targetTime').textContent='Target ≤ '+limit[level]/2+' s'
 ;[score.precision,score.quick,score.clean].forEach((earned,i)=>$('stats').children[i].classList.toggle('earned',won&&earned))
 $('resume').textContent=won?(level===routes.length-1?'Play again':'Next level  →'):'Retry level'
}
$('retryBonus').onclick=()=>reset(false)
function mode(s){
 clear();state=s;document.body.dataset.screen=s;$('show').hidden=s!=='garage';$('overlay').hidden=s==='drive'||s==='garage';$('options').hidden=s!=='paused'
 $('levels').hidden=s!=='levels'
 $('home').hidden=s!=='menu'
 $('intro').hidden=s!=='intro'
 if(s==='levels'||s==='menu'||s==='intro')$('overlay').hidden=true
 $('caption').textContent=s==='paused'?'DRIVING SETTINGS':'LEVEL '+number(level)+'  /  '+routes.length
 if(s==='failed'||s==='won')displayResult(s==='won')
 else{$('heading').textContent='Paused';$('resume').textContent='Resume'}
 if(['paused','won','failed'].includes(s))$('resume').focus({preventScroll:true});else document.activeElement?.blur()
 $('panel').scrollTop=0
 audio()
}
function reset(change=true){
 car.root.traverse(obj=>{if(obj.isGroup)obj.renderOrder=0})
 const next=courses[level-6]||null
 if(next!==current){
  current=next
  downtown.visible=!current
  if(current){
   const map=sites.make(current)
   world.solid=map.solid;trail=map.trail
  }else{sites.remove();world.solid=cityWalls;trail=null}
 }
 sites.reset()
 remaining=limit[level];damage=0;started=contact=false;parking=null;touch.reset();condition()
 $('tip').textContent='';$('tip').dataset.guide='false';delete document.body.dataset.stars
 for(const stripe of borders)stripe.material.color.copy(edge.color)
 patch.opacity=.24
 let [name,x,z,a,gx,gz,b,w]=routes[level]
 carX=x;carZ=z;viewAngle=yaw=a;speed=steer=hold=warnTime=0;orbit=level?0:.28;top=false;braking=false;cockpit=false;dyn=fresh();signal=0;blink=0
 document.body.dataset.vehicle=f.id;document.body.dataset.view='chase';document.body.dataset.paint=paints[selection]
 car.root.visible=true;car.chassis.rotation.set(0,0,0);car.chassis.position.y=0
 lamps.visible=false
 $('camera').classList.remove('active');$('num').textContent=number(level);$('task').textContent=(current?.style==='back'?'REVERSE':'PARK')+'  •  '+(level+1)+'/'+routes.length;$('place').textContent=name
 bay.position.set(gx,ground(gx,gz)+.054,gz);bay.rotation.y=b
 document.body.dataset.moved='no';document.body.dataset.level=level+1
 if(change)atmosphere(w)
 mode('drive');throttle=false;brakeDelay=0;cue('ignition',.53,f.tone)
}
$('resume').onclick=()=>{if(state==='failed')reset(false);else if(state==='won'){level=(level+1)%routes.length;reset()}else mode('drive')}
$('reset').onclick=()=>reset(false)
$('pause').onclick=()=>mode('paused')
$('garage').onclick=openGarage
function cameraMode(next){
 top=next==='overhead';cockpit=next==='cockpit';orbit=0;drag=null
 $('camera').classList.toggle('active',top||cockpit);document.body.dataset.view=next
}
$('camera').onclick=()=>cameraMode(top?'cockpit':cockpit?'chase':'overhead')
function indicate(n){signal=signal===n?0:n;blink=0;turned=false}
$('left').onclick=()=>indicate(-1);$('right').onclick=()=>indicate(1)
$('lights').onclick=()=>{light=(light+1)%3;$('lights').textContent=['Auto','On','Off'][light]}
for(let b of document.querySelectorAll('#signals button'))b.addEventListener('click',()=>b.blur())
$('weather').onclick=()=>{atmosphere((weather+1)%4);audio()}
$('sound').onclick=()=>{mute=!mute;$('sound').classList.toggle('active',mute);$('sound').ariaLabel=mute?'Enable sound':'Mute sound';$('waves').setAttribute('d',mute?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8M19 5q7 7 0 14');audio()}
addEventListener('keydown',e=>{
 if(!unlock(e)||state==='loading')return
 if(state==='intro'){
  if(['Escape','Enter','Space'].includes(e.code)){e.preventDefault();finishIntro()}
  return
 }
 if(state==='menu'){if(!$('sheet').open&&e.code==='KeyM')chooseLevel();return}
 if(state==='levels'){
 if(e.code==='Escape'||e.code==='KeyM')$('exitLevels').click()
 else if(e.code==='ArrowRight'||e.code==='ArrowLeft'){e.preventDefault();picker.move(e.code==='ArrowLeft'?-1:1)}
 return
 }
 if(state==='garage'){
 if(e.target.type==='color')return
 if(!e.repeat&&(e.code==='Escape'||e.code==='KeyG'))closeGarage()
 else if($('show').dataset.kind!=='paint')garage.key(e.code)
 return
 }
 if(e.code==='Escape'&&!e.repeat&&['paused','drive'].includes(state)){mode(state==='drive'?'paused':'drive');return}
 if(state!=='drive'||e.target.tagName==='INPUT'||e.target.tagName==='SELECT'||e.target.tagName==='BUTTON'&&['Space','Enter'].includes(e.code))return
 if(['KeyW','KeyS','KeyA','KeyD','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();keys[e.code]=true
 if(['KeyW','KeyS','ArrowDown','ArrowUp'].includes(e.code)){touch.reverse=false;touch.update()}}
 if(!e.repeat){
 if(e.code==='KeyG')openGarage()
 if(e.code==='KeyM')chooseLevel()
 if(e.code==='KeyH')toggleHand()
 if(e.code==='KeyV')cameraMode(cockpit?'chase':'cockpit')
 if(e.code==='KeyL')$('lights').click()
 if(e.code==='KeyQ')indicate(-1)
 if(e.code==='KeyE')indicate(1)
 }
 if(!e.repeat&&e.code==='KeyC')$('camera').click()
 if(!e.repeat&&e.code==='KeyR')reset(false)
})
addEventListener('keyup',e=>keys[e.code]=false)
addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{
 clear()
 if(document.hidden&&state==='drive'&&started)mode('paused')
 audio()
})
for(let b of document.querySelectorAll('#bar button'))b.addEventListener('click',()=>b.blur())
canvas.onpointerdown=e=>{if(e.isPrimary&&state==='drive'&&!top&&!cockpit){drag=e.clientX;canvas.setPointerCapture(e.pointerId)}}
canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)&&drag!==null){orbit+=(drag-e.clientX)*.009;drag=e.clientX}}
canvas.onlostpointercapture=()=>drag=null
function suspensionPose(x,z,a){
 let h=0,tilt=0,bank=0
 for(let w of car.wheels){
 let u=w.pivot.position.x,v=w.z
 let y=ground(x+u*cos(a)+v*sin(a),z-u*sin(a)+v*cos(a))
 h+=y/4;tilt-=y*Math.sign(v)/(2*f.base);bank+=y/(4*u)
 }
 return [h,Math.atan(tilt),Math.atan(bank)]
}
function collides(x,z,a){
 let c=cos(a),s=sin(a),h=ground(x,z),{w,l}=car.footprint,reach=Math.hypot(w,l)
 for(let b of world.solid){
 let u=x-b.x,v=z-b.z
 if(abs(u)>b.w+reach||abs(v)>b.d+reach||h>b.y+b.h||h+f.height<b.y)continue
 if(abs(u)<=b.w+abs(c)*w+abs(s)*l&&abs(v)<=b.d+abs(s)*w+abs(c)*l&&abs(u*c-v*s)<=w+b.w*abs(c)+b.d*abs(s)&&abs(u*s+v*c)<=l+b.w*abs(s)+b.d*abs(c))return true
 }
 return abs(x)>203||abs(z)>203
}
function step(dt){
 if(current)sites.update(carX,carZ,dt)
 if(contact||damage>=DAMAGE_LIMIT){mode('failed');return}
 const keyboard=+(!!(keys.KeyW||keys.ArrowUp))-+(!!(keys.KeyS||keys.ArrowDown))
 const pedal=touch.gas?(touch.reverse?-1:1):keyboard
 const turn=touch.steering?touch.turn:+(!!(keys.KeyA||keys.ArrowLeft))-+(!!(keys.KeyD||keys.ArrowRight))
 const wasBraking=braking
 brakeDelay-=dt
 braking=touch.hand||touch.brake||!!keys.Space||speed*pedal<0
 if(!wasBraking&&braking&&abs(speed)>.8&&brakeDelay<=0){
  cue('brakes',Math.min(1.55,.65+abs(speed)*.085),.91+Math.min(.23,abs(speed)*.014));brakeDelay=.5
 }
 throttle=!!pedal&&!braking
 if(throttle)started=true
 if(touch.hand&&pedal&&warnTime<=0)notify('Release the handbrake')
 steer+=(turn-steer)*(1-Math.exp(-dt*(f.i===2?5:6.65)))
 blink=(blink+dt)%.72
 if(signal&&steer*signal<-.58)turned=true
 if(turned&&abs(steer)<.16&&abs(speed)>.4){signal=0;turned=false}
 let slope=suspensionPose(carX,carZ,yaw)[1]
 const oldGear=dyn.gear,oldSpeed=speed
 speed=advance(dyn,f,speed,pedal,steer,braking,weather===3,params,dt,slope,touch.hand)
 if(dyn.gear!==oldGear||speed*oldSpeed<0)cue('shift',.7,dyn.gear>oldGear?1.08:.91)
 if(abs(speed)>.025){
 let a=yaw+dyn.spin*dt,x=carX+(-sin(yaw)*speed+cos(yaw)*dyn.side)*dt,z=carZ+(-cos(yaw)*speed-sin(yaw)*dyn.side)*dt
 if(collides(x,z,a)){
  contact=true
  damage=Math.min(DAMAGE_LIMIT,damage+Math.max(1,Math.round(1.8*abs(speed)+.13*speed**2)))
  condition();cue('bump',Math.min(.86,.28+abs(speed)*.04),1.08-Math.min(.29,abs(speed)*.015))
  speed=dyn.side=dyn.spin=hold=0
  mode('failed')
  return
 }else{
 let delta=suspensionPose(x,z,a)[1]-slope
 dyn.dHeave-=delta*speed*.21
 yaw=a;carX=x;carZ=z
 for(let w of car.wheels)w.spin.rotation.x-=(speed+dyn.spin*w.pivot.position.x)*dt/f.radius
 }
 if(Math.hypot(carX-routes[level][1],carZ-routes[level][2])>1)document.body.dataset.moved='yes'
 }
 warnTime=Math.max(0,warnTime-dt)
 if(drag===null&&abs(speed)>.1)orbit*=Math.exp(-dt*3)
 viewAngle+=(yaw-viewAngle)*(1-Math.exp(-dt*9))
 parking=measureParking(carX,carZ,yaw,car.footprint,bay.position,bay.rotation.y)
 hold=progress(parking,hold,dt,speed,dyn.side,dyn.spin,contact,damage)
 if(hold>=BAY.seconds){cue('park');mode('won')}
}
function parkingHud(){
 if(!parking||state!=='drive')return
 const near=parking.distance<6
 const guide=near&&!warnTime
 const tip=$('tip')
 const message=warnTime?warning:guide?guidance(parking,hold):level>=3&&bay.position.y<0&&carZ>bay.position.z+50?'Take the B1 ramp':''
 if(tip.textContent!==message)tip.textContent=message
 tip.dataset.guide=String(guide)
 tip.style.setProperty('--hold',(100*hold/BAY.seconds)+'%')
 patch.opacity=.24+hold*.34
 for(let i=0;i<4;i++){
  const gap=parking.gaps[i]
  borders[i].material.color.setHex(near&&gap<0?0xffac38:near&&gap<.15?0xffed88:0x39ffd0)
 }
}
function render(dt){
 parkingHud()
 const [y,pitch,bank]=suspensionPose(carX,carZ,yaw),underground=y<-.05
 car.root.position.set(carX,y+.005,carZ)
 car.root.rotation.set(pitch,yaw,bank,'YXZ')
 car.chassis.rotation.set(dyn.dive,0,dyn.roll)
 car.chassis.position.y=clamp(dyn.heave,-.038,.038)
 for(let w of car.wheels){
 let u=w.pivot.position.x,v=w.z
 w.pivot.position.y=f.radius+ground(carX+u*cos(yaw)+v*sin(yaw),carZ-u*sin(yaw)+v*cos(yaw))-y+v*sin(pitch)-u*sin(bank)
 if(w.z<0)w.pivot.rotation.y=Math.atan(Math.tan(dyn.angle)/(1+u*Math.tan(dyn.angle)/f.base))
 }
 let low=weather>0||underground,on=light===1||light===0&&low,lit=blink<.37,reverse=speed<-.05||touch.reverse&&speed<=.05
 car.red.color.set(braking?0xff6255:0xba0617)
 car.white.color.set(on?0xf7ffff:0x667583)
 car.reverse.color.set(reverse?0xffffff:0x393e42)
 car.left.color.set(signal===-1&&lit?0xffa600:0x231814);car.right.color.set(signal===1&&lit?0xffa600:0x231814)
 lamps.visible=true;lamps.position.copy(car.root.position);lamps.rotation.copy(car.root.rotation)
 for(let head of beams){head.intensity=on?(weather===2||underground?106:77):0;head.position.z=-f.length/2-.03;head.position.y=f.height*.49}
 rearLamp.position.set(0,.47,f.length/2+.12);rearLamp.color.set(reverse?0xeeffff:0xff1711)
 rearLamp.intensity=reverse?7:braking?6:.11
 $('lights').classList.toggle('on',on)
 for(let [id,n] of [['left',-1],['right',1]])$(id).classList.toggle('blink',signal===n&&lit)
 document.body.dataset.indicator=signal;document.body.dataset.lamps=on?'on':'off'
 document.body.dataset.skid=dyn.slip>.15?'yes':'no'
 document.body.dataset.steering=steer>.05?'left':steer<-.05?'right':'center'
 car.root.visible=!cockpit
 lighting()
 const a=viewAngle+orbit,dx=sin(a),dz=cos(a)
 let dist=params.distance,height=params.height,roof=y<-4.8
 if(underground){dist=Math.min(5.6,dist);height=2.55}
 for(let b of world.solid){
 if(y+1.25<b.y||b.h<1.8||abs(carX-b.x)>b.w+dist||abs(carZ-b.z)>b.d+dist)continue
 for(let r=dist;r>1;r-=.18)if(abs(carX+dx*r-b.x)<b.w+.2&&abs(carZ+dz*r-b.z)<b.d+.2)dist=r-.2
 }
 let overhead=!cockpit&&(top||dist<3.1)
 for(let m of downtown.children)if(m.userData.awning)m.visible=!overhead
 if(cockpit){
 car.root.updateMatrixWorld(true)
 cam.position.set(-.314,f.height*.835,.097).applyMatrix4(car.root.matrixWorld)
 cam.up.set(0,1,0);cam.rotation.set(pitch-.091+dyn.dive*.42,yaw,bank+dyn.roll*.38,'YXZ');cam.zoom=.85
 }else if(overhead){
 cam.position.set(carX+sin(yaw)*.03,y+(roof?3.92:underground?3.4:11),carZ+cos(yaw)*.03)
 cam.up.set(-sin(yaw),0,-cos(yaw));cam.lookAt(car.root.position);cam.zoom=underground?.34:1
 }else{
 cam.up.set(0,1,0);cam.zoom=1-(reducedMotion.matches?0:Math.min(.077,Math.max(0,abs(speed)-5)*.006))
 cam.position.set(carX+dx*dist,y+height-sin(pitch)*dist,carZ+dz*dist)
 if(!current&&(abs(cam.position.z+12)<1.6||abs(cam.position.z+108)<1.6))cam.position.y=Math.min(cam.position.y,2.7)
 if(underground)cam.position.y=Math.min(cam.position.y,ground(cam.position.x,cam.position.z)+2.85)
 cam.lookAt(carX-dx*2,y+1.02+sin(pitch)*2,carZ-dz*2)
 }
 // Reserve the bottom corners for the wheel and pedals on short portrait screens.
 const portrait=innerWidth<=630&&innerHeight>=innerWidth&&document.body.classList.contains('mobile')
 if(portrait&&!cockpit){
  const occupied=innerHeight-$('steering').getBoundingClientRect().top
  const shift=clamp(occupied-innerHeight*(overhead?.32:.245)+8,0,.158*innerHeight)
  cam.setViewOffset(innerWidth,innerHeight,0,shift,innerWidth,innerHeight)
 }else if(cam.view?.enabled)cam.clearViewOffset()
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
 let diff=bay.position.clone().sub(car.root.position),distance=diff.length()
 let target=bay.position.clone()
 if(bay.position.y<0&&carZ>bay.position.z+66)target.set(level===3?-48:48,0,bay.position.z+65)
 let along=false,routeLeft=distance
 if(trail&&distance>10){
  let nearest=0,best=Infinity
  for(let i=0;i<trail.length;i++){
   const [x,z]=trail[i],ds=(x-carX)**2+(z-carZ)**2
   if(ds<best){best=ds;nearest=i}
  }
  if(nearest<trail.length-16){
   along=true
   const [x,z]=trail[nearest+15];target.set(x,0,z)
   routeLeft=trail.length-1-nearest+(current.style==='straight'?0:6)
  }
 }
 $('pin').textContent=along?'➜':'P'
 $('pin').style.background=along?'var(--gold)':'var(--green)'
 if(along){
  const d=target.clone().sub(car.root.position)
  $('pin').style.transform='rotate('+(Math.atan2(d.x,-d.z)+yaw-PI/2)+'rad)'
 }else $('pin').style.transform=''
 let p=target.clone();p.y+=.49;p.project(cam)
 let behind=target.clone().applyMatrix4(cam.matrixWorldInverse).z>0
 let off=behind||abs(p.x)>.86||p.y<-.9||p.y>.93
 $('marker').hidden=along&&overhead||distance<6||!!$('tip').textContent&&distance<10
 $('range').textContent=Math.round(routeLeft)+' m'
 $('marker').style.left=clamp(behind?(p.x>0?0:100):50+p.x*50,7,93)+'%'
 const pinY=clamp(off?53:50-p.y*50,innerHeight<490?44:28,74)
 $('marker').style.top=(overhead&&off&&Math.abs(p.x)<.15?Math.max(90,innerHeight*.25)+'px':pinY+'%')
 $('arrow').textContent=off?((behind?p.x<0:p.x>0)?'▶':'◀'):'▼'
 let kmh=Math.round(abs(speed)*3.6),gear=reverse?'R':speed>.05?'D'+dyn.gear:touch.hand?'P':document.body.classList.contains('mobile')?'D':'P'
 $('speed').textContent=kmh;$('gear').textContent=gear;$('fill').style.width=dyn.rpm/f.rpmLimit*100+'%'
 mix.drive(f,dyn,abs(speed),roof,cockpit,throttle)
 rain.visible=weather===3&&!roof
 if(rain.visible){rain.position.set(carX,0,carZ);let att=rainGeo.attributes.position
 for(let i=1;i<rainGeo.drawRange.count*3;i+=6){let h=att.array[i]-dt*17;att.array[i]=h<0?17:h;att.array[i+3]=att.array[i]+.375}att.needsUpdate=true}
 effects.update(dt,cam,car.root,quality,rain.visible&&!underground&&!overhead)
 renderer.render(scene,cam);if(cockpit)cabinView.render(car,dyn,gear,kmh,dyn.angle,low,dt);window.mableTuningFrame?.()
}
const lobby=menu({play:()=>{level=nextLevel();reset()},levels:chooseLevel,garage:openGarage,muted:()=>mute})
function showcase(dt,progress=1){
 lighting()
 renderer.shadowMap.autoUpdate=!dt||!sun.shadow.map
 lobby.draw(dt,renderer,scene,f,carX,carZ,cam.far,progress)
 renderer.shadowMap.autoUpdate=true;window.mableTuningFrame?.()
}
function home(opening=false){
 if(current){sites.remove();current=trail=null;world.solid=cityWalls}
 downtown.visible=true
 for(const m of downtown.children)if(m.userData.awning)m.visible=true
 carX=0;carZ=0;lamps.visible=false
 car.root.position.set(carX,ground(carX,carZ)+.005,carZ);car.root.rotation.set(0,0,0)
 car.chassis.rotation.set(0,0,0);car.chassis.position.y=0
 for(const w of car.wheels){w.pivot.position.y=f.radius;w.pivot.rotation.y=0}
 car.white.color.set(0xffffff);car.left.color.set(0x231814);car.right.color.set(0x231814)
 car.red.color.set(0xba0617);car.reverse.color.set(0x393e42)
 atmosphere(1);bay.visible=false;hemi.intensity=1.8;sun.color.set(0xffce8b)
 world.asphalt.roughness=.37;world.asphalt.metalness=.25
 document.body.dataset.vehicle=f.id;document.body.dataset.paint=paints[selection]
 // Keep the showcase meshes together, after the instanced street geometry.
 car.root.traverse(obj=>{if(obj.isGroup)obj.renderOrder=1})
 lobby.update(f)
 mode(opening?'intro':'menu');showcase(0,opening?0:1)
}
const introDuration=3600
let introStart
function finishIntro(){
 if(state!=='intro')return
 mode('menu');showcase(0)
 document.body.dataset.gameReady='true'
 window.mableTuningReady?.()
}
$('goHome').onclick=()=>home()
$('skipIntro').onclick=finishIntro
$('introModel').textContent=f.name
$('introEngine').textContent=f.engine+'   /   '+f.gears+'-SPEED AUTO'
home(true)
await lobby.ready(renderer,scene)
await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
$('loading').hidden=true
introStart=performance.now()
if(reducedMotion.matches)finishIntro()
let last=performance.now(),acc=0
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();state='lost';audio();fail('Rendering interrupted')})
function frame(t){
 let elapsed=Math.max(0,(t-last)/1000),dt=Math.min(elapsed,.1);last=t
 if(state==='drive'){
 if(started){
  remaining=Math.max(0,remaining-Math.min(.5,elapsed));condition()
  if(!remaining)mode('failed')
 }
 acc+=dt;while(acc>=1/100&&state==='drive'){step(.01);acc-=.01}
 if(!$('detail').selectedIndex&&!document.hidden&&elapsed>0&&elapsed<.35){
 sample+=elapsed;count++
 if(sample>4){
  const fps=count/sample
  fast=fps>56?fast+1:0
  if(fps<32&&quality>1){ceiling=quality-1;detail(ceiling)}
  else if(fast>=2&&quality<ceiling)detail(quality+1)
  sample=count=0
 }
 }
 render(dt)
 }
 if(state==='intro'){
  const p=clamp((t-introStart)/introDuration,0,1)
  if(p>=1||reducedMotion.matches)finishIntro()
  else{
   $('introLine').style.transform='scaleX('+p+')'
   $('intro').style.opacity=1-T.MathUtils.smoothstep(p,.76,1)
   showcase(dt,p)
  }
 }else if(state==='menu')showcase(dt)
 if(state==='garage'){garage.render(dt);window.mableTuningFrame?.()}
 if(state!=='lost')requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
}
