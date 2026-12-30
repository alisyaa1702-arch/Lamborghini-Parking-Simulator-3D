const $=id=>document.getElementById(id)
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export function controls(isDriving){
 const wheel=$('wheel'),range=$('sensitivity'),pointers=new Map()
 let grip=null,turn=0,last=0,center=false,downX=0,radius=0,cx=0,cy=0
 const ui={reverse:false,hand:false,gas:false,brake:false,turn:0,steering:false}
 const query=matchMedia('(any-pointer:coarse), (max-width:980px), (max-height:540px)')
 let detected=false
 function layout(){
  const active=detected||query.matches||navigator.maxTouchPoints>0
  document.body.classList.toggle('mobile',active)
  if(active)$('switches').append($('camera'))
  else $('bar').insertBefore($('camera'),$('sound'))
 }
 layout()
 query.addEventListener('change',layout)
 addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!detected){detected=true;layout()}},true)
 try{let n=+localStorage.getItem('lp_sensitivity');if(n>=50&&n<=200)range.value=n}catch{}
 function showRange(){
  $('amount').textContent=range.value+'%'
  range.style.setProperty('--pct',(range.value-50)/1.5+'%')
 }
 range.oninput=showRange;showRange()
 range.onchange=()=>{try{localStorage.setItem('lp_sensitivity',range.value)}catch{}}
 function paint(){
  ui.turn=-clamp(turn/115*(range.value/100),-1,1)
  $('rim').style.transform='rotate('+turn+'deg)'
 }
 range.addEventListener('input',paint)
 function end(e){
  if(!pointers.has(e.pointerId))return
  let action=pointers.get(e.pointerId)
  pointers.delete(e.pointerId)
  if(action==='wheel'){
   grip=null;turn=0;ui.steering=false;paint()
  }else ui[action]=false
  $(action).classList.remove('down')
 }
 for(let id of ['wheel','gas','brake']){
  const el=$(id)
  el.onpointerdown=e=>{
   if(!isDriving()||e.button!==0||[...pointers.values()].includes(id))return
   e.preventDefault();el.setPointerCapture(e.pointerId);pointers.set(e.pointerId,id)
   el.classList.add('down')
   if(id==='wheel'){
    grip=e.pointerId;ui.steering=true
    let r=el.getBoundingClientRect();radius=r.width/2;cx=r.left+radius;cy=r.top+r.height/2
    downX=e.clientX;center=Math.hypot(downX-cx,e.clientY-cy)<radius*.42
    last=Math.atan2(e.clientY-cy,downX-cx)
   }else ui[id]=true
  }
  el.onpointerup=el.onpointercancel=el.onlostpointercapture=end
  el.oncontextmenu=e=>e.preventDefault()
 }
 wheel.onpointermove=e=>{
  if(grip!==e.pointerId)return
  let x=e.clientX-cx,y=e.clientY-cy
  if(center)turn=(e.clientX-downX)*115/radius
  else{
   if(Math.hypot(x,y)<radius*.17)return
   let now=Math.atan2(y,x),delta=now-last
   turn+=Math.atan2(Math.sin(delta),Math.cos(delta))*180/Math.PI;last=now
  }
  turn=clamp(turn,-230,230);paint()
 }
 // Android may emit a compatibility click only for the first finger.
 // Handle a completed touch once, including taps made while a pedal is held.
 const taps=new Map()
 for(let b of document.querySelectorAll('#bar button,#signals button,#switches button')){
  b.addEventListener('pointerdown',e=>{
   if(e.pointerType!=='touch'||!isDriving())return
   e.preventDefault();b.setPointerCapture(e.pointerId);taps.set(e.pointerId,b)
  })
  b.addEventListener('pointerup',e=>{
   if(taps.get(e.pointerId)!==b)return
   taps.delete(e.pointerId)
   const r=b.getBoundingClientRect()
   if(isDriving()&&e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)b.click()
  })
  b.addEventListener('lostpointercapture',e=>taps.delete(e.pointerId))
  b.addEventListener('pointercancel',e=>taps.delete(e.pointerId))
  b.addEventListener('click',e=>{
   if(e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents&&e.isTrusted){e.preventDefault();e.stopImmediatePropagation()}
  },true)
 }
 ui.clear=()=>{
  for(let [pointerId,id] of pointers){
   end({pointerId});if($(id).hasPointerCapture(pointerId))$(id).releasePointerCapture(pointerId)
  }
  taps.clear()
 }
 ui.update=()=>{
  $('reverse').setAttribute('aria-pressed',ui.reverse)
  $('hand').setAttribute('aria-pressed',ui.hand)
  $('hand').classList.toggle('locked',ui.hand)
  $('reverse').classList.toggle('selected',ui.reverse)
 }
 ui.reset=()=>{ui.reverse=ui.hand=false;ui.clear();ui.update()}
 addEventListener('resize',ui.clear)
 return ui
}
