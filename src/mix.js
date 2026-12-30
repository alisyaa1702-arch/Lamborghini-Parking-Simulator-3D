import {assetUrl} from './mable-assets.js'
import media from './media.js'

// Short overlap at each loop boundary keeps engine and weather beds continuous.
function join(buffer){
 const overlap=Math.floor(buffer.sampleRate*.06)
 for(let c=0;c<buffer.numberOfChannels;c++){
  const a=buffer.getChannelData(c)
  for(let i=0;i<overlap;i++){
   const t=i/overlap,j=a.length-overlap+i
   a[j]=a[j]*(1-t)+a[i]*t
  }
 }
 return overlap/buffer.sampleRate
}
export function mixer(){
 const beds=['avenue','motor','v8','v12','idle','skid','roll','rainbed','boulevard']
 const clips={},voices={},pending={}
 let ctx,out,filter,active=false,screen='',motor='',rain=false,muted=false,epoch=0
 try{ctx=new AudioContext();out=ctx.createGain();out.gain.value=0;out.connect(ctx.destination)
 filter=ctx.createBiquadFilter();filter.frequency.value=20000;filter.Q.value=-3;filter.connect(out)
 }catch{return {unlock(){},sync(){},cue(){},drive(){}}}
 const fade=(p,v,t=.07)=>p.setTargetAtTime(v,ctx.currentTime,t)
 function play(k,volume,rate=1){
  const {buffer,start}=clips[k],source=ctx.createBufferSource(),level=ctx.createGain()
  const loop=beds.includes(k)
  source.buffer=buffer;source.loop=loop;source.loopStart=start;source.playbackRate.value=rate
  level.gain.value=volume
  source.connect(level).connect(['avenue','park','bump'].includes(k)?out:filter)
  const v=voices[k]={source,gain:level.gain}
  source.onended=()=>{if(voices[k]===v)delete voices[k]}
  source.start()
 }
 function stop(k){
  const v=voices[k];if(!v)return
  fade(v.gain,0,.012);v.source.stop(ctx.currentTime+.06);delete voices[k]
 }
 function cue(k,volume=.6,rate=1){
  if(!active||muted||document.hidden)return
  if(!clips[k]){pending[k]=[performance.now(),volume,rate];return}
  stop(k);play(k,volume,rate)
 }
 function sync(s=screen,m=motor,wet=rain,off=muted){
  screen=s;motor=m;rain=wet;muted=off
  const live=active&&!off&&!document.hidden&&!['paused','lost','loading'].includes(s)
  fade(out.gain,live?.84:0,.018)
  const drive=s==='drive'
  for(const k of beds){
   const want=live&&(k==='avenue'||drive&&([m,'idle','roll','skid','boulevard'].includes(k)||wet&&k==='rainbed'))
   if(want&&clips[k]&&!voices[k])play(k,0)
   if(!want)stop(k)
  }
  if(!drive)fade(filter.frequency,20000)
  if(voices.avenue)fade(voices.avenue.gain,drive?.065:.17,.22)
  for(const k of ['ignition','brakes','shift'])if(!drive||!live){stop(k);delete pending[k]}
 }
 for(const k of [...beds,'brakes','ignition','shift','bump','park']){
  fetch(assetUrl(media[k])).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()})
  .then(bytes=>ctx.decodeAudioData(bytes)).then(buffer=>{
   clips[k]={buffer,start:beds.includes(k)&&k!=='avenue'?join(buffer):0}
   sync()
   const p=pending[k]
   if(p&&performance.now()-p[0]<(k==='ignition'?1500:320))cue(k,p[1],p[2])
   delete pending[k]
  }).catch(()=>console.warn('Unavailable sound',k))
 }
 function layer(k,g,r){
  const v=voices[k];if(!v)return
  fade(v.gain,g);if(r)fade(v.source.playbackRate,r,.038)
 }
 return {sync,unlock(){active=true;if(ctx.state!=='running')ctx.resume().catch(()=>{})},
 cue(k,...args){if(k==='ignition'){epoch=ctx.currentTime;stop('park');stop('bump');stop('brakes');stop('shift')}cue(k,...args)},
 drive(f,d,v,roof,cockpit,throttle){
  if(screen!=='drive'||muted)return
  const rpm=d.rpm/f.rpmLimit,run=Math.min(1,Math.max(0,(d.rpm-950)/1350+v*.13))
  const start=Math.min(1,(ctx.currentTime-epoch)*.83)
  fade(filter.frequency,cockpit?3600:19000)
  layer('idle',.39*(1-run)*start,f.tone*(1+run*.18))
  layer(motor,(.16+rpm*.31+(throttle?.08:0))*(.16+.84*run)*(d.shift?.51:1)*Math.max(run,start),f.tone*(.65+rpm*1.66))
  layer('roll',Math.min(.9,v*.069)*(rain?1.28:1),.77+Math.min(.7,v*.027))
  layer('skid',Math.min(1.55,d.slip*1.55),.93+Math.min(.22,v*.01))
  layer('rainbed',roof?.14:1.12)
  layer('boulevard',roof?.035:rain?.115:.19)
 }}
}
