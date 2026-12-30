import * as T from 'three'
import {label} from './car.js'

const finishes=[
 [0xe2e7eb,0x28496c,0x63272a,0x96a2af,0xf4efdf,0x28416b,0x787977,0xc0c7d3,0xf9f6ec],
 [0x1662ba,0xb01725,0x465262,0x2570b8,0xb91b29,0xcb1421,0xf4f5fb,0x303335,0xc51728]
]
function badge(toyota){
 const canvas=document.createElement('canvas')
 canvas.width=256;canvas.height=192
 const g=canvas.getContext('2d')
 g.fillStyle='#0b131e';g.strokeStyle='#edf3fc';g.lineWidth=13
 function oval(x,y,w,h,filled=false){
  g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2)
  if(filled)g.fill()
  g.stroke()
 }
 if(toyota){
  oval(128,96,117,79,true);oval(128,98,29,76);oval(128,57,89,36)
 }else{
  oval(128,96,87,86,true);g.fillRect(8,64,240,64)
  g.fillStyle='white';g.font='bold 51px Arial';g.textAlign='center';g.fillText('NISSAN',128,115,223)
 }
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return new T.MeshBasicMaterial({map,alphaTest:.4})
}
function finishBody(root,type){
 const toyota=type===0
 root.traverse(obj=>{
  if(!obj.isMesh)return
  const mat=obj.material
  mat.side=T.DoubleSide
  if(mat.name.startsWith('Paint')){
   mat.color.set(0xffffff);obj.userData.paint=true
  }
  if(mat.name.startsWith('Light'))mat.emissive.set(0x687584)
  if(mat.name.startsWith('Red'))mat.emissive.set(0x7c0308)
 })
 const logo=badge(toyota)
 const plate=label(toyota?'TOYOTA':'NISSAN','#111b28','#f4f5f3',4)
 const model=label(toyota?'F O R T U N E R':'GT-R','#f1f3f6','#0b111b',toyota?9:3,'italic bold')
 const panel=(m,w,h,y,z)=>{
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),m)
  mesh.position.set(0,y,z)
  if(z<0)mesh.rotation.y=Math.PI
  root.add(mesh)
 }
 const back=toyota?2.37:2.295,front=toyota?-2.34:-2.284
 panel(plate,.56,.15,toyota?.741:.591,back+.012)
 panel(plate,.56,.15,toyota?.496:.302,front-.074)
 panel(logo,.194,.148,toyota?1.079:.861,back+(toyota?.074:.011))
 panel(logo,.204,.158,toyota?.811:.563,front-.084)
 panel(model,toyota?.725:.218,.081,toyota?.94:.719,back+.011)
 root.updateMatrixWorld(true)
 const bounds=new T.Box3().setFromObject(root,true),parts=[]
 root.traverse(o=>{if(o.isMesh)parts.push(o)})
 return {bounds,parts}
}
const finished=new WeakMap()
export function parkedFleet(models,scene,wall){
 if(!finished.has(models))finished.set(models,models.map(finishBody))
 const variants=finished.get(models),batches=new Map()
 const shade=variants.shade??=new T.Mesh(new T.PlaneGeometry(1.89,4.61),new T.MeshBasicMaterial({color:0x080b13,transparent:true,opacity:.59,depthWrite:false}))
 shade.rotation.x=-Math.PI/2;shade.position.y=.032;shade.updateMatrixWorld()
 const white=new T.Color(0xffffff)
 function place(type,x,y,z,angle,index){
  const {bounds,parts}=variants[type]
  const pose=new T.Matrix4().makeRotationY(angle).setPosition(x,y-bounds.min.y,z)
  const box=bounds.clone().applyMatrix4(pose),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3())
  wall(center.x,center.z,size.x,size.z,box.min.y,size.y)
  const color=new T.Color(finishes[type][index])
  for(const part of [...parts,shade]){
   if(!batches.has(part))batches.set(part,[])
   batches.get(part).push([pose.clone().multiply(part.matrixWorld),part.userData.paint?color:white])
  }
 }
 function finish(){
  for(const [part,instances] of batches){
   const mesh=new T.InstancedMesh(part.geometry,part.material,instances.length)
   mesh.name='Parked_'+part.name
   mesh.castShadow=mesh.receiveShadow=part.material.isMeshStandardMaterial===true
   instances.forEach(([matrix,color],idx)=>{
    mesh.setMatrixAt(idx,matrix)
    if(part.userData.paint)mesh.setColorAt(idx,color)
   })
   scene.add(mesh)
  }
 }
 return {place,finish}
}
