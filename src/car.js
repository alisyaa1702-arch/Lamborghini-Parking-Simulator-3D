import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js'
import './vendor/mable-draco.js'
import {assetUrl} from './mable-assets.js'
import media from './media.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export function label(text,fg='#fff',bg='#111922',ratio=6,font='bold'){
 let c=document.createElement('canvas');c.width=128*ratio;c.height=128
 let g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,c.width,128);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font=font+' 86px Arial';g.fillText(text,c.width/2,69,c.width*.93)
 let map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return new T.MeshBasicMaterial({map})
}
import {fleet} from './fleet.js'
export async function buildFleet(){
 const draco=MableDraco.createLoader({DRACOLoader,LoadingManager:T.LoadingManager})
 const loader=new GLTFLoader().setDRACOLoader(draco)
 const load=async id=>(await loader.loadAsync(assetUrl(media[id]))).scene
 try{
  const [cars,parked]=await Promise.all([
   Promise.all(fleet.map(async f=>assemble(f,await load(f.id)))),
   Promise.all(['toyota_fortuner','nissan_gtr'].map(load))
  ])
  return {cars,parked}
 }finally{draco.dispose()}
}
function assemble(f,body){
 const root=new T.Group(),chassis=new T.Group(),shell=new T.Group()
 let {i,back,front,wind,rear}=f,suv=i===2
 root.add(chassis);chassis.add(shell);shell.add(body)
 shell.scale.set(f.width/2.055,f.height/1.208,f.length/4.7)
 let gold=new T.MeshPhysicalMaterial({color:f.color,metalness:.43,roughness:.19,clearcoat:1,clearcoatRoughness:.085,envMapIntensity:1.14,side:T.DoubleSide})
 body.traverse(m=>{if(!m.isMesh)return;m.castShadow=true
 if(!m.name.includes('Glass'))m.material=gold
 else m.material=new T.MeshPhysicalMaterial({color:0x132434,side:T.DoubleSide,metalness:.18,roughness:.065,ior:1.52,clearcoat:1,clearcoatRoughness:.045,envMapIntensity:1.38})})
 let left=new T.MeshBasicMaterial(),right=left.clone(),reverse=left.clone()
 const mat=(color,metalness=.4,roughness=.32)=>new T.MeshStandardMaterial({color,metalness,roughness}),dark=mat(0x111419),black=mat(0x060709,.1,.6),chrome=mat(0x939ba4,.75),red=new T.MeshBasicMaterial({color:0xff1625}),white=new T.MeshBasicMaterial({color:0xeaffff})
 let batches=new Map()
 function add(geo,m,x,y,z,rx=0,ry=0,rz=0){
 geo.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z)
 if(!batches.has(m))batches.set(m,[])
 batches.get(m).push(geo.index?geo.toNonIndexed():geo)
 }
 function box(m,x,y,z,w,h,d,...r){add(new T.BoxGeometry(w,h,d),m,x,y,z,...r)}
 function line(m,a,b,w,h=w){
 let p=new T.Vector3(...a),q=new T.Vector3(...b),mid=p.clone().lerp(q,.5),g=new T.BoxGeometry(w,h,p.distanceTo(q))
 g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),q.sub(p).normalize()));add(g,m,...mid.toArray())
 }
 box(dark,0,.137,0,1.87,.066,4.46)
 box(black,0,.592,2.301,1.75,.26,.045)
 box(dark,0,.275,2.31,1.74,.265,.055)
 box(dark,0,.16,2.33,1.85,.064,.12)
 for(let j=-6;j<=6;j++)box(black,j*.128,.198,2.364,.019,.135,.11,-.35)
 const tail=suv?.9:i===1?1.015:.864
 if(!suv){
 let n=[7,5,0,4,10][i]
 for(let j=0;j<n;j++){
 let t=(j+.5)/n
 box(dark,0,.855+t*.306,rear-t*(rear-back),1.31,.048,(rear-back)/n*.96,.21)
 }
 }else{
 box(dark,0,1.132,1.34,1.55,.05,.28,.12)
 box(red,0,1.115,1.48,.7,.023,.01)
 box(dark,0,.81,2.313,1.73,.066,.066)
 }
 box(dark,0,tail,2.14,1.886,.042,.197,.06)
 for(let s of [-1,1]){
 let amber=s<0?left:right
 line(dark,[s*.69,.801,2.13],[s*(i===1?.57:.69),tail,2.13],.067,.14)
 line(gold,[s*.744,1.123,back],[s*.851,suv?.89:.835,rear],suv?.15:.113,.071)
 line(gold,[s*.755,1.125,-front],[s*.829,suv?.739:.674,-wind],.06,.053)
 line(dark,[s*.795,.809,back],[s*.833,1.098,back-.22],.048,.042)
 if(suv){
 line(dark,[s*.838,.776,.22],[s*.807,1.16,.22],.08,.085)
 line(chrome,[s*.62,1.173,-.47],[s*.62,1.146,1.09],.032,.057)
 line(black,[s*.961,.205,.22],[s*.968,.815,.22],.012)
 box(dark,s*.967,.723,.797,.027,.029,.191)
 }
 line(dark,[s*.814,.762,-.64],[s*1.086,.826,-.64],.042)
 box(gold,s*1.088,.841,-.655,.217,.096,.137,0,s*.25)
 box(dark,s*1.088,.841,-.581,.181,.074,.018,0,s*.25)
 box(amber,s*1.09,.84,-.731,.162,.019,.022)
 line(dark,[s*.941,.181,-1],[s*.986,.19,1],.106,.114)
 line(black,[s*.942,.235,-.86],[s*.962,.677,-.821],.009)
 box(dark,s*.954,suv?.721:.628,.107,.024,.026,.164)
 if(!suv){
 let lip=i===1||i===3
 line(black,[s*.959,.248,lip?.087:.57],[s*1.011,.641,.886],.049,lip?.244:.156)
 if(lip)line(gold,[s*.956,.247,.112],[s*1.028,.762,.832],.054,.045)
 }
 box(black,s*.56,.656,2.325,.625,.151,.026,0,0,s*.05)
 box(amber,s*.591,.579,2.351,.519,.03,.018)
 box(reverse,s*.274,.489,2.347,.148,.042,.022)
 if(i===3||suv){
 line(red,[s*.243,.677,2.346],[s*.64,.673,2.346],.029)
 for(let q of [-1,1])line(red,[s*.64,.673,2.346],[s*.865,.674+q*.064,2.346],.033)
 }else if(i===4){
 for(let k=0;k<2;k++)box(red,s*.585,.643+k*.051,2.346,.49,.029,.021)
 }else for(let j=0;j<3;j++){
 let x=.326+j*.178
 line(red,[s*x,.674,2.345],[s*(x+.087),.621,2.345],.023)
 line(red,[s*(x+.087),.621,2.345],[s*(x+.16),.684,2.345],.023)
 if(i===1)line(red,[s*(x+.08),.626,2.347],[s*(x+.08),.71,2.347],.018)
 }
 if(i===0)line(red,[s*.26,.698,2.346],[s*.85,.717,2.346],.017)
 for(let j=0;j<(i===1||i===3?1:2);j++){
 let x=s*(i===1?.107:i===3?.119:.55+j*.173),y=i===3?.483:.312,r=i===1||i===3?.108:.081
 add(new T.CylinderGeometry(r,r,.14,i===3?6:24),chrome,x,y,2.353,Math.PI/2)
 add(new T.CylinderGeometry(r-.015,r-.015,.146,i===3?6:24),black,x,y,2.354,Math.PI/2)
 }
 for(let j=0;j<13;j++)box(dark,s*(.32+j*.042),.514,2.33,.013,.087,.02,0,0,-.35)
 // Front fascia, air ducts and directional LED blades
 box(black,s*.622,suv?.366:.284,-2.267,.492,suv?.317:.218,.132,0,-s*.214)
 for(let k=0;k<4;k++)box(dark,s*.644,(suv?.272:.215)+k*.044,-2.34,.394,.017,.033,0,-s*.214)
 let y=suv?.627:i===1?.442:.478,end=suv?.688:.637
 let a=[s*.458,y,-2.298],b=[s*.808,end,-1.976]
 line(black,[a[0],y-.05,a[2]+.022],[b[0],end-.06,b[2]+.022],.149,.151)
 line(dark,a,b,.169,.055)
 line(white,[a[0],y+.028,-2.308],[b[0],end+.031,-1.991],.024)
 line(amber,[s*.656,y+(end-y)*.51,-2.193],[s*.833,end+.004,-2.039],.02)
 if(i!==4)line(white,[s*.621,(y+end)/2+.029,-2.159],[s*.714,(y+end)/2+.026,-2.171],.022)
 if(i===3)line(white,[s*.729,.472,-2.264],[s*.856,.243,-2.237],.027)
 line(dark,[0,.134,-2.372],[s*.926,.147,-2.23],.102,.066)
 }
 box(black,0,suv?.363:.238,-2.347,.804,suv?.386:.142,.043)
 for(let k=-6;k<=6;k++)box(dark,k*.059,suv?.361:.233,-2.375,.014,suv?.352:.102,.018)
 box(label('Lamborghini','#eee','#0a0b0e',6,'italic bold'),0,.647,2.339,.449,.081,.01)
 box(label(f.name.toUpperCase(),'#191b21','#f0ede4',4),0,i===1?.447:.36,2.369,.422,.11,.018)
 box(red,0,tail,2.245,.59,.015,.013)
 for(let [material,arr] of batches){
 let mesh=new T.Mesh(mergeGeometries(arr),material);mesh.castShadow=true;shell.add(mesh)
 }
 const wheels=[]
 for(let s of [-1,1])for(let z of [-f.base/2,f.base/2]){
 let pivot=new T.Group(),spin=new T.Group();root.add(pivot);pivot.position.set(s*(f.width/2-.145),f.radius,z);pivot.add(spin)
 spin.scale.set(.97,f.radius/.345,f.radius/.345)
 function part(g,m,offset){let a=new T.Mesh(g,m);a.rotation.z=Math.PI/2;a.position.x=s*offset;spin.add(a);return a}
 part(new T.CylinderGeometry(.345,.345,.302,48),black,0).castShadow=true
 part(new T.CylinderGeometry(.269,.269,.016,48),chrome,.153)
 part(new T.CylinderGeometry(.255,.255,.018,48),dark,.155)
 part(new T.CylinderGeometry(.209,.209,.012,32),mat(0x545559),.163)
 part(new T.CylinderGeometry(.051,.051,.031,12),gold,.18)
 let n=[5,7,6,5,8][i]
 for(let j=0;j<n;j++)for(let k of [-1,1]){
 let a=part(new T.BoxGeometry(.027,.246,.019),k===1?chrome:dark,.187)
 let t=j*2*Math.PI/n+k*.135
 a.rotation.z=0;a.rotation.x=t+k*.109;a.position.y=.136*Math.cos(t);a.position.z=.136*Math.sin(t)
 }
 wheels.push({pivot,spin,z,s})
 }
 // Include mirrors and exhaust, exclude the decorative contact shadow.
 const bounds=new T.Box3().setFromObject(root,true)
 const footprint={w:Math.max(f.width/2,bounds.max.x,-bounds.min.x),l:Math.max(f.length/2,bounds.max.z,-bounds.min.z)}
 let shadow=new T.Mesh(new T.PlaneGeometry(f.width*1.28,f.length*1.14),new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;void main(){vec2 a=abs(v);float d=length(max(a-vec2(.56,.73),0.)*vec2(2.35,3.75));gl_FragColor=vec4(.008,.006,.01,.78*(1.-smoothstep(.08,1.,d)));}'
 }))
 shadow.rotation.x=-Math.PI/2;shadow.position.y=.026;root.add(shadow)
 return {root,footprint,chassis,red,wheels,gold,left,right,reverse,white,f}
}
