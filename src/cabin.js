import * as T from 'three'
import {label} from './car.js'
const V=T.Vector3
export function cabin(renderer,world){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(65,1,.01,4),wheel=new T.Group()
 const mat=(color,metalness=.1,roughness=.53)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const leather=mat(0x161a21),trim=mat(0x383f48,.52),alloy=mat(0x858e95,.72,.29),accent=mat(0xffff00),dark=mat(0x07090b)
 let ambient=new T.HemisphereLight(0xfffafe,0x647391,1.72),sun=new T.DirectionalLight(0xeaf4ff,2.1)
 sun.position.set(1,3,1);scene.add(ambient,sun,wheel)
 function mesh(parent,g,m,x,y,z){let p=new T.Mesh(g,m);p.position.set(x,y,z);parent.add(p);return p}
 function box(m,x,y,z,w,h,d,p=scene){return mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z)}
 function line(m,a,b,r,p=scene){
 let u=new V(...a),v=new V(...b)
 let part=mesh(p,new T.CylinderGeometry(r,r,u.distanceTo(v),10),m,...u.clone().lerp(v,.5).toArray())
 part.quaternion.setFromUnitVectors(new V(0,1,0),v.sub(u).normalize())
 }
 function ring(m,r,th,z,p=wheel){return mesh(p,new T.TorusGeometry(r,th,12,64),m,0,0,z)}
 // Sculpted dash, binnacle and console
 box(leather,0,-.521,-.935,3,.635,.49).rotation.x=.055
 box(trim,0,-.304,-.679,2.7,.064,.024)
 box(accent,0,-.262,-.676,2.7,.006,.026)
 box(dark,0,-.239,-.714,.474,.189,.172)
 box(leather,0,-.145,-.72,.405,.033,.192).rotation.x=.092
 let display=document.createElement('canvas');display.width=768;display.height=320
 let ctx=display.getContext('2d'),map=new T.CanvasTexture(display);map.colorSpace=T.SRGBColorSpace
 mesh(scene,new T.PlaneGeometry(.43,.168),new T.MeshBasicMaterial({map}),0,-.237,-.623)
 for(let s of [-1,1]){
 line(leather,[s*.191,-.147,-.633],[s*.258,-.214,-.666],.025)
 line(trim,[s*.458,-.261,-.795],[s*.737,.54,-.67],.039)
 line(leather,[s*.506,-.262,-.795],[s*.79,.54,-.67],.045)
 box(leather,s*.786,-.358,-.713,.367,.373,.67).rotation.y=-s*.34
 line(accent,[s*.492,-.234,-.593],[s*.844,-.21,-.422],.005)
 for(let pos of s===1?[.326,.465]:[-.333]){
 let vent=box(alloy,pos,-.256,-.665,.124,.087,.034);vent.rotation.z=s*.08
 box(dark,pos,-.256,-.643,.11,.072,.018)
 for(let k=-2;k<=2;k++)box(trim,pos,-.256+k*.012,-.631,.098,.004,.012)
 }
 }
 box(dark,.384,-.428,-.654,.296,.225,.082).rotation.x=-.14
 let badge=box(label('STRADA','#ffe074','#10131a',5),.384,-.367,-.606,.235,.05,.012)
 for(let j=0;j<7;j++)box(j===3?mat(0xc72b12):alloy,.276+j*.036,-.431,-.603,.024,.033,.018)
 // Wrapped rim, stitching, column paddles and switches
 wheel.position.set(0,-.262,-.563);wheel.scale.setScalar(.835)
 ring(leather,.178,.021,0);ring(trim,.172,.0027,.019);ring(dark,.187,.002,.019)
 box(accent,0,.178,.002,.014,.045,.043,wheel)
 for(let s of [-1,1]){
 line(trim,[s*.04,-.024,0],[s*.168,.008,0],.025,wheel)
 line(alloy,[s*.038,-.047,0],[s*.153,-.013,0],.004,wheel)
 box(dark,s*.104,-.011,.019,.056,.043,.016,wheel)
 for(let t of [-1,0,1])box(t===0?alloy:trim,s*(.102+.014*t),-.011,.029,.009,.024,.009,wheel)
 box(alloy,s*.139,-.23,-.593,.026,.145,.01).rotation.z=-s*.16
 box(label(s<0?'−':'+','#fff','#333941',1),s*.139,-.19,-.584,.024,.024,.006)
 line(trim,[s*.025,-.038,0],[s*.042,-.17,0],.016,wheel)
 }
 mesh(wheel,new T.CylinderGeometry(.068,.072,.05,8),leather,0,0,.006).rotation.x=Math.PI/2
 mesh(wheel,new T.CylinderGeometry(.033,.033,.004,5),mat(0xe2b64a),0,0,.034).rotation.x=Math.PI/2
 box(label('L','#ffcc32','#121317',1,'italic bold'),0,.002,.038,.04,.042,.003,wheel)
 let mirrors=[]
 for(let side of [0,-1,1]){
 let w=side?.198:.347,h=side?.113:.112,x=side?side*.948:.157,y=side?-.126:.33,z=side?-1:-.84
 let rt=new T.WebGLRenderTarget(side?256:384,128)
 rt.texture.repeat.x=-1;rt.texture.offset.x=1
 let glass=new T.MeshBasicMaterial({map:rt.texture})
 let surface=mesh(scene,new T.PlaneGeometry(w,h),glass,x,y,z)
 let housing=box(dark,x,y,z-.018,w+.031,h+.026,.032)
 if(side){line(dark,[side*.549,-.221,-.864],[x,y,z-.02],.017)}
 else box(leather,x,.511,-.862,.044,.291,.036)
 mirrors.push({side,rt,surface,housing,lens:new T.PerspectiveCamera(side?53:31,w/h,.09,425)})
 }
 let tick=0,previous='',lastCar
 function render(car,d,gear,speed,angle,low,dt){
 let f=car.f
 accent.color.copy(car.gold.color)
 wheel.rotation.z=angle*6.6
 ambient.intensity=low?1:1.9
 scene.environment=world.environment
 const aspect=renderer.domElement.width/renderer.domElement.height
 cam.aspect=aspect;cam.zoom=Math.min(1,aspect/1.74);cam.updateProjectionMatrix()
 const id=[f.name,gear,speed,Math.floor(d.rpm/100),car.gold.color.getHex()].join()
 if(id!==previous){
 previous=id;ctx.fillStyle='#060910';ctx.fillRect(0,0,768,320)
 let color='#'+car.gold.color.getHexString()
 ctx.textAlign='center';ctx.fillStyle='#ddd';ctx.font='italic bold 30px Arial';ctx.fillText(f.name.toUpperCase(),139,158)
 ctx.fillStyle=color;ctx.fillRect(56,182,165,4)
 for(let j=0;j<=48;j++){
 ctx.beginPath();ctx.arc(384,181,133,2.78+j*.083,2.843+j*.083)
 ctx.strokeStyle=j/48>d.rpm/f.rpmLimit?'#363d47':j>39?'#ff462b':color;ctx.lineWidth=17;ctx.stroke()
 }
 ctx.fillStyle='white';ctx.font='bold italic 89px Arial';ctx.fillText(speed,384,184)
 ctx.font='25px Arial';ctx.fillText('KM/H',384,219)
 ctx.fillStyle='#ffcb28';ctx.font='bold 73px Arial';ctx.fillText(gear,624,163)
 ctx.fillStyle='#b6c7d6';ctx.font='24px Arial';ctx.fillText(Math.round(d.rpm/100)*100+' RPM',622,208);map.needsUpdate=true
 }
 let old=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false
 for(let [index,{side,rt,lens}] of mirrors.entries()){
 if(lastCar===car&&tick>0&&tick%3!==index)continue
 lens.position.set(side*f.width*.54,f.height*(side?.7:.84),side?-.6:0).applyMatrix4(car.root.matrixWorld)
 lens.lookAt(new V(side*3.8,.42,9).applyMatrix4(car.root.matrixWorld))
 renderer.setRenderTarget(rt);renderer.render(world,lens)
 }
 tick++;lastCar=car;renderer.setRenderTarget(null);renderer.shadowMap.autoUpdate=old
 renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,cam);renderer.autoClear=true
 }
 return {render}
}
