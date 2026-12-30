import * as T from 'three'
import {districts,routes} from './routes.js'
import {number,stars,districtOf,nextLevel} from './levels.js'
const $=id=>document.getElementById(id)
const icons=[
'M6 3L21 12 6 21Z',
'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
'M2 21V8l10-5 10 5v13M6 21V10h12v11M6 14h12M6 18h12',
'M3 17L17 3l4 4-14 14H3zM14 6l4 4M4 16l4 4M13 21h9',
'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h5m4 0h9M7 4h4v4H7zM13 10h4v4h-4zM8 16h4v4H8z',
'M3 20V13h4v7zM10 20V8h4v12zM17 20V3h4v17z',
'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6M12 7v.5']
export function menu({play,levels,garage,muted}){
 const dialog=$('sheet'),nav=$('navigation'),camera=new T.PerspectiveCamera(35,1,.08,420)
 const labels=['Play','Level select','Garage','Vehicle customization','Settings','Game progress','About']
 const actions=[play,levels,()=>garage('select'),()=>garage('paint'),()=>panel(4),()=>panel(5),()=>panel(6)]
 labels.forEach((name,i)=>{
  const b=document.createElement('button')
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[i]+'"/></svg>'+name+(i?'':'<span id="continue"></span>')
  b.id=['play','browse','collection','paint','settings','progress','about'][i]
  b.onclick=actions[i];nav.append(b)
 })
 function panel(i){
  $('sheetTitle').textContent=labels[i]
  $('preferences').hidden=i!==4;$('summary').hidden=i!==5;$('info').hidden=i!==6
  if(i===5){
   $('summary').innerHTML='<h3>'+stars.filter(Boolean).length+' / 50 completed &nbsp; · &nbsp; ★ '+stars.reduce((a,b)=>a+b,0)+' / 150</h3>'+districts.map((name,d)=>{
    const values=stars.filter((s,j)=>districtOf(j)===d),n=values.filter(Boolean).length
    return '<div>'+name+'<progress max="'+values.length+'" value="'+n+'"></progress>'+n+' / '+values.length+'</div>'
   }).join('')
  }
  if(i===4){
   $('music').textContent=muted()?'Off':'On'
   for(const id of ['detail','clarity','sensitivity']){
    const field=$(id),copy=field.cloneNode(true);copy.id='pref-'+id;copy.value=field.value
    $('slot-'+id).replaceChildren(copy)
    copy.oninput=()=>{field.value=copy.value;field.oninput?.();$('gain').textContent=$('sensitivity').value+'%'}
    copy.onchange=()=>{copy.oninput();field.onchange()}
    $('gain').textContent=$('sensitivity').value+'%'
   }
  }
  dialog.showModal();dialog.scrollTop=0
 }
 $('music').onclick=()=>{$('sound').click();$('music').textContent=muted()?'Off':'On'}
 $('dismiss').onclick=()=>dialog.close()
 let time=0
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 return {
 ready(renderer,scene){return renderer.compileAsync(scene,camera)},
 update(f){
  $('continue').textContent='LVL '+number(nextLevel())
  $('heroModel').textContent=f.name
  $('engine').textContent=f.engine+'   /   '+f.gears+'-SPEED AUTO'
 },
 draw(dt,renderer,scene,f,x,z,far,intro=1){
  if(!reduce.matches&&intro===1)time+=dt*.16
  const w=innerWidth,h=innerHeight,r=w/h,portrait=r<=1.05
  // End the opening shot exactly at the first position of the menu orbit.
  const {smoothstep,lerp}=T.MathUtils
  const sweep=smoothstep(intro,0,1),compose=smoothstep(intro,.58,1)
  const a=lerp(-.13,.93+.24*Math.sin(time),sweep)
  const d=lerp(5.75,7.35*(1+.035*Math.sin(time*.72)),sweep)*(f.length/4.52)
  camera.far=far
  camera.fov=2*Math.atan((portrait?.419:lerp(.575,.64,compose))/r)*180/Math.PI
  camera.setViewOffset(w,h,portrait?0:-.17*w*compose,h*lerp(-.026,portrait?.128:-.036,compose),w,h)
  camera.position.set(x-d*Math.sin(a),lerp(f.height*.65,1.45+.25*Math.cos(time),sweep),z-d*Math.cos(a))
  camera.lookAt(x,f.height*.55,z)
  renderer.render(scene,camera)
 }}
}
