// Simulation dimensions in metres, performance values are tuned for this map.
export const fleet=[
 ['Huracán','veloce','V10',4.52,1.93,1.17,2.62,8.7,11.3,36,1.11,7,.82,.23,1.17,1.89,'#ffb900'],
 ['Aventador','aventador','V12',4.78,2.03,1.14,2.70,9.4,11.7,33,1.13,7,.88,.17,1.31,1.98,'#ff510c'],
 ['Urus','urus','V8',5.11,2.02,1.64,3,7.3,9.7,35, .94,8,1.29,.49,1.22,2.22,'#1876fb'],
 ['Revuelto','revuelto','V12',4.95,2.04,1.16,2.78,10.4,12.1,34,1.18,8,.72,.32,1.23,1.63,'#a3ed00'],
 ['Gallardo','gallardo','V10',4.34,1.9,1.16,2.56,7.7,10.5,37,1.02,6,.99,.29,1.31,1.86,'#e3e6ef']
].map(([name,id,engine,length,width,height,base,accel,brake,lock,grip,gears,back,front,wind,rear,color],i)=>({
 name,id,engine,length,width,height,base,accel,brake,lock,grip,gears,back,front,wind,rear,color,i,
 sound:engine==='V10'?'motor':engine.toLowerCase(),radius:i===2?.403:.345*height/1.208,
 rpmLimit:[8500,8500,6600,9500,8200][i],tone:[1,1,.92,1.08,.94][i]
}))
export function fresh(){return {gear:1,shift:0,rpm:900,side:0,spin:0,slip:0,roll:0,dRoll:0,dive:0,dDive:0,angle:0,heave:0,dHeave:0}}
export function advance(d,f,speed,pedal,steer,braking,wet,params,dt,slope,hand=false){
 let v=Math.abs(speed),grip=f.grip*(wet?.65:1),limit=9.81*grip
 let ratios=f.gears===8?[1,.73,.56,.46,.37,.3,.245,.2]:f.gears===7?[1,.71,.54,.425,.34,.27,.22]:[1,.68,.49,.373,.29,.23]
 d.shift=Math.max(0,d.shift-dt)
 let rev=v*ratios[d.gear-1]/(f.i===2?13:15)
 if(speed<=0)d.gear=1
 else if(!d.shift&&((rev>.92&&d.gear<f.gears)||(rev<.49&&d.gear>1))){
 d.gear+=rev>.92?1:-1;d.shift=f.i===4?.25:.13
 }
 let rpm=900+rev*(f.rpmLimit-900)+(!braking&&pedal?520:0)
 d.rpm+=(Math.min(f.rpmLimit,rpm)-d.rpm)*(1-Math.exp(-dt*11))
 d.angle=steer*params.lock/36*f.lock*Math.PI/180/(1+.004*v*v)
 const beta=Math.atan(.5*Math.tan(d.angle)),curvature=2*Math.sin(beta)/f.base
 let coast=1.1+.006*v*v
 let traction=pedal*f.accel*(params.accel/5)*(pedal<0?.46:1)*(.68+.32*ratios[d.gear-1])*(d.shift?.17:1)
 let demand=braking?-Math.sign(speed)*f.brake*params.brake/10:pedal?traction:-Math.sign(speed)*coast
 let force=Tclamp(demand,-limit*1.08,limit*1.08)
 let lateral=v*v*curvature,cap=Math.sqrt(Math.max(limit**2*.12,limit**2-.62*force**2))
 if(hand&&v>3)cap*=.54
 let actual=Tclamp(lateral,-cap,cap)
 let slip=Math.max(0,Math.abs(lateral)-cap,hand?v*.47:0)
 d.slip+=(Math.min(1,slip*.13)*(v>4?1:0)-d.slip)*(1-Math.exp(-dt*8))
 let dv=force-9.81*Math.sin(slope)*(pedal&&!braking?1:.36)
 let next=braking||!pedal?Math.sign(speed)*Math.max(0,v+Math.sign(speed)*dv*dt):speed+dv*dt
 next=Tclamp(next,-7,params.speed)
 if(hand&&Math.abs(next)<.12)next=0
 let yawRate=next*curvature*(Math.abs(lateral)>.01?actual/lateral:1)
 d.spin+=(yawRate-d.spin)*(1-Math.exp(-dt*(wet?8:14)))
 d.side+=(-next*Math.sin(beta)*Math.min(1,cap/(Math.abs(lateral)||1))+Math.sign(lateral)*d.slip*v*.18-d.side)*(1-Math.exp(-dt*(wet?6:12)))
 if(Math.abs(next)<.04)d.side=d.spin=0
 let softness=f.i===2?1.7:1
 for(let [k,vel,target] of [['roll','dRoll',-actual*.0042*softness],['dive','dDive',force*.0029*softness],['heave','dHeave',0]]){
 d[vel]+=((target-d[k])*135/softness-d[vel]*15)*dt;d[k]+=d[vel]*dt
 }
 return next
}
function Tclamp(v,a,b){return Math.min(b,Math.max(a,v))}
