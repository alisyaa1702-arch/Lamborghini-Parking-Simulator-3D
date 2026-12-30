import * as T from 'three'
import {fleet} from './fleet.js'
const $=id=>document.getElementById(id)
export function showroom(renderer,cars,world,apply,cancel){
 let index=0,car,angle=-2.35,drag,paint,turn=false
 const stage=new T.Scene(),cam=new T.PerspectiveCamera(37,1,.05,85)
 stage.background=new T.Color(0x162132)
 stage.fog=new T.Fog(0x162132,13,28)
 let fill=new T.HemisphereLight(0xcde6ff,0xabbdce,1.6)
 stage.add(fill)
 for(let [x,y,z,c] of [[4,7,-3,0xfff3d9],[-3,4,3,0xc5e8ff]]){
 let l=new T.DirectionalLight(c,2.25);l.position.set(x,y,z);l.castShadow=true;l.shadow.mapSize.set(1024,1024);l.shadow.normalBias=.015;stage.add(l,l.target)
 }
 function disc(g,y,m){let a=new T.Mesh(g,m);a.rotation.x=-Math.PI/2;a.position.y=y;a.receiveShadow=true;stage.add(a)}
 disc(new T.CircleGeometry(32,100),-.115,new T.MeshStandardMaterial({color:0x1b283e,roughness:.4,metalness:.25}))
 disc(new T.CircleGeometry(3.35,100),0,new T.MeshStandardMaterial({color:0x313d50,roughness:.48,metalness:.33}))
 for(let r of [3.32,3.16,5,9])disc(new T.RingGeometry(r,r+.016,128),r<4?.003:-.11,new T.MeshBasicMaterial({color:r===3.32?0xffcc39:0x7593ae}))
 for(let i=0;i<48;i++){
 let a=i*Math.PI/24,b=new T.Mesh(new T.BoxGeometry(.05,6,.04),new T.MeshBasicMaterial({color:i%4?0x365775:0xd5eeff}))
 b.position.set(12*Math.sin(a),3,12*Math.cos(a));stage.add(b)
 }
 let previews=cars.map(c=>{
 let obj=c.root.clone();obj.children[0].rotation.set(0,0,0);return obj
 })
 let colors
 function choose(i){
 index=(i+5)%5
 if(car)stage.remove(car)
 car=previews[index];stage.add(car)
 let f=fleet[index]
 $('model').textContent=f.name;$('variant').textContent='0'+(index+1)+'   /   05     •     '+f.engine+'   /   '+f.gears+'-SPEED AUTO'
 $('size').textContent=[f.length,f.width,f.height].map(x=>x.toFixed(2)).join(' × ')+' m'
 $('figures').innerHTML=[['Acceleration',f.accel/11],['Braking',f.brake/13],['Grip',f.grip/1.22]].map(([a,n])=>'<div>'+a+'<i><b style="width:'+Math.round(n*100)+'%"></b></i></div>').join('')
 recolor(colors[index])
 document.querySelectorAll('#roster button').forEach((b,k)=>b.classList.toggle('active',k===index))
 }
 function recolor(c){
 colors[index]=c;cars[index].gold.color.set(c);$('custom').value=c
 for(let b of $('swatches').querySelectorAll('button'))b.classList.toggle('chosen',b.dataset.hex===c)
 }
 for(let [i,f] of fleet.entries()){
 let b=document.createElement('button');b.textContent=f.name;b.onclick=()=>choose(i);$('roster').append(b)
 }
 for(let [hex,name] of [['#ffb900','Yellow'],['#ff510c','Orange'],['#e61328','Red'],['#a3ed00','Lime'],['#1876fb','Blue'],['#8f3adb','Purple'],['#e3e6ef','Pearl'],['#171923','Black']]){
 let b=document.createElement('button');b.style.background=hex;b.title=name;b.ariaLabel=name;b.dataset.hex=hex;b.onclick=()=>recolor(hex);$('swatches').append(b)
 }
 $('custom').oninput=e=>recolor(e.target.value)
 $('drive').onclick=()=>apply(index,colors)
 $('cancel').onclick=cancel
 let zone=$('rotate')
 zone.onpointerdown=e=>{zone.setPointerCapture(e.pointerId);drag=e.clientX;turn=true}
 zone.onpointermove=e=>{if(drag!=null){angle-=(e.clientX-drag)*.012;drag=e.clientX}}
 zone.onlostpointercapture=()=>drag=null
 return {open(i,paints){colors=[...paints];angle=-2.35;turn=false;stage.environment=world.environment;choose(i)},
 key(code){if(code==='ArrowLeft'||code==='ArrowRight')choose(index+(code==='ArrowLeft'?-1:1))},
 render(dt){
 if(!turn)angle+=dt*.115
 let ratio=innerWidth/innerHeight,compact=ratio<1.08
 cam.aspect=ratio;cam.updateProjectionMatrix()
 const dist=Math.max(7.55,compact?10.4/ratio:15.7/ratio)*(fleet[index].length/4.9)**.62
 stage.fog.near=dist+3;stage.fog.far=dist+17;cam.position.set(Math.sin(angle)*dist,2.38,Math.cos(angle)*dist);cam.lookAt(0,.72,0)
 cam.setViewOffset(innerWidth,innerHeight,compact?0:innerWidth*.18,compact?innerHeight*.107:0,innerWidth,innerHeight)
 renderer.render(stage,cam)
 }}
}
