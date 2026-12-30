// Dimensions are measured to the stripe centers. The painted stripes don't count as free space.
export const BAY={width:3.5,length:6.6,stripe:.115,angle:7,seconds:.8}
export const DAMAGE_LIMIT=100
const W=(BAY.width-BAY.stripe)/2, L=(BAY.length-BAY.stripe)/2
const {cos,sin,abs}=Math
export function measureParking(x,z,yaw,box,center,heading){
 const dx=x-center.x,dz=z-center.z
 const lateral=dx*cos(heading)-dz*sin(heading),depth=dx*sin(heading)+dz*cos(heading)
 const s=sin(yaw-heading),c=cos(yaw-heading)
 const angle=abs(Math.atan2(s,c))*180/Math.PI
 // Project all corners of the oriented vehicle footprint into the bay frame.
 const extentX=abs(c)*box.w+abs(s)*box.l,extentZ=abs(s)*box.w+abs(c)*box.l
 const gaps=[W+lateral-extentX,W-lateral-extentX,L+depth-extentZ,L-depth-extentZ]
 const nearest=Math.min(...gaps)
 const inside=nearest>=-1e-8,forward=c>0,aligned=forward&&angle<=BAY.angle+1e-8
 const accuracy=Math.round(100*Math.max(0,1-.38*abs(lateral)/(W-box.w)-.34*abs(depth)/(L-box.l)-.28*angle/BAY.angle))
 return {lateral,depth,angle,gaps,nearest,inside,forward,aligned,accuracy,distance:Math.hypot(dx,dz)}
}
export function progress(p,hold,dt,speed,side,yawRate,collision,damage){
 const stopped=speed===0&&side===0&&yawRate===0
 if(!p.inside||!p.aligned||!stopped||collision||damage>=DAMAGE_LIMIT)return 0
 return Math.min(BAY.seconds,hold+dt)
}
export function rating(accuracy,remaining,limit,damage){
 const precision=accuracy>=80,quick=remaining>=limit*.5,clean=damage===0
 return {precision,quick,clean,stars:Number(clean)+Number(precision)+Number(quick)}
}
export function guidance(p,hold){
 if(!p.forward)return 'Face the bay arrows'
 if(!p.aligned)return 'Straighten  ·  '+Math.ceil(p.angle)+'° off'
 if(!p.inside){
  const edge=p.gaps.indexOf(p.nearest)
  const cm=Math.ceil(-100*p.nearest)
  return ['Move right','Move left','Back up','Pull forward'][edge]+'  ·  '+(cm>=100?(cm/100).toFixed(1)+' m':cm+' cm')
 }
 return (hold>0?'Hold still':'Brake to stop')+'  ·  '+Math.max(0,Math.floor(p.nearest*100))+' cm clear'
}
