import {routes,districts,courses,at} from './routes.js'
const $=id=>document.getElementById(id)
export const number=i=>String(i+1).padStart(2,'0')
export const stars=Array(routes.length).fill(0)
try{
 let values=JSON.parse(localStorage.getItem('lp_ratings_50'))
 if(Array.isArray(values))values.slice(0,50).forEach((v,i)=>{if(Number.isInteger(v)&&v>=0&&v<=3)stars[i]=v})
}catch{}
export function record(index,value){
 stars[index]=Math.max(value,stars[index])
 try{localStorage.setItem('lp_ratings_50',JSON.stringify(stars))}catch{}
}
const frontier=()=>Math.min(routes.length-1,stars.findLastIndex(Boolean)+1)
export const nextLevel=()=>stars.indexOf(0)<0?0:stars.indexOf(0)
export const districtOf=i=>courses[i-6]?.district||0
function map(i){
 const [,x,z,,gx,gz]=routes[i],course=courses[i-6]
 let path=course?[...course.legs.map(l=>[l.x,l.z]),at(course.legs.at(-1),course.legs.at(-1).len)]:[[x,z],...([1,4].includes(i)?[[x,gz]]:i===2||i===5?[[i===5?48:gx,z],[i===5?48:gx,gz]]:[])]
 path.push([gx,gz])
 const xs=path.map(p=>p[0]),zs=path.map(p=>p[1])
 const w=Math.max(...xs)-Math.min(...xs),h=Math.max(...zs)-Math.min(...zs)
 const scale=Math.min(116/(w||1),49/(h||1))
 path=path.map(([a,b])=>[70+(a-Math.min(...xs)-w/2)*scale,34+(b-Math.min(...zs)-h/2)*scale])
 const circle=(pt,c)=>'<circle fill="'+c+'" cx="'+pt[0]+'" cy="'+pt[1]+'" r="5"/>'
 return '<svg viewBox="0 0 140 68" aria-hidden="true"><polyline stroke="#534c41" stroke-width="12" points="'+path.join(' ')+'"/><polyline stroke="#ffce3b" stroke-width="2.6" points="'+path.join(' ')+'"/>'+circle(path[0],'white')+circle(path.at(-1),'#57f2bd')+'</svg>'
}
export function levelPicker(start,close){
 let chosen=0,active=0
 const tabs=$('areas'),list=$('choices')
 function show(d){
  chosen=d
  for(let [i,b] of [...tabs.children].entries())b.setAttribute('aria-pressed',i===d)
  list.replaceChildren()
  routes.forEach(([name],i)=>{
   if(districtOf(i)!==d)return
   let button=document.createElement('button'),c=courses[i-6]
   button.dataset.course=i+1;button.classList.toggle('now',active===i)
   const kind=!c?'City':c.style==='back'?'Reverse':c.style==='side'?'Side bay':'Straight'
   button.innerHTML='<div><b>'+number(i)+'</b><span>'+'★'.repeat(stars[i])+'<em>'+'★'.repeat(3-stars[i])+'</em></span></div>'+map(i)+'<strong>'+name+'</strong><small>'+kind+(c?'  ·  '+c.metres+' m':'')+'</small>'
   const difficulty=['Easy','Normal','Hard','Expert','Master'][Math.floor(i/10)]
   button.disabled=i>frontier()
   const access=stars[i]?'Unlocked · Completed':button.disabled?'Locked · Incomplete':'Unlocked · Incomplete'
   button.querySelector('small').prepend(difficulty+' · ')
   button.querySelector('span').ariaLabel=stars[i]+' of 3 stars'
   button.insertAdjacentHTML('beforeend','<small class="access '+(stars[i]?'done':'')+'">'+access+'</small>')
   button.onclick=()=>{if(!button.disabled)start(i)}
   list.append(button)
  })
  $('choices').scrollTop=0
 }
 districts.forEach((name,i)=>{
  let b=document.createElement('button')
  b.innerHTML='<span>'+number(i*6)+'–'+number(i===7?49:i*6+5)+'</span>'+name
  b.onclick=()=>show(i);tabs.append(b)
 })
 $('exitLevels').onclick=close
 return {open(index){
  active=index
  $('earned').textContent='★  '+stars.reduce((a,b)=>a+b,0)+' / 150'
  show(districtOf(index))
  $('exitLevels').focus({preventScroll:true})
  tabs.children[chosen].scrollIntoView({block:'nearest',inline:'nearest'})
 },move(dir){show((chosen+dir+8)%8);tabs.children[chosen].scrollIntoView({block:'nearest',inline:'nearest'})}}
}
